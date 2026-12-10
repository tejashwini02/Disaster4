import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  AgentName,
  CommandCenterResponse,
  ExecutiveReportResult,
  OperationalSnapshot,
  SwarmAgentOutput,
  SwarmCoordinationResult,
} from '../src/types.ts';

const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim() === '') {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Please add a valid Gemini API key in Settings > Secrets.'
    ) as Error & { statusCode?: number };
    err.statusCode = 400;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('429') ||
        msg.includes('503') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('UNAVAILABLE');
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
    }
  }
  throw lastError;
}

function compactSnapshotSummary(snapshot: OperationalSnapshot): string {
  return JSON.stringify({
    dataSourceMode: snapshot.dataSourceMode,
    emergencies: snapshot.emergencies.slice(0, 20).map((e) => ({
      id: e.id,
      title: e.title,
      type: e.disasterType,
      region: e.region,
      location: e.locationName,
      affectedPeople: e.affectedPeople,
      severity: e.severity,
      status: e.status,
      requiredSupplies: e.requiredSupplies,
      isSimulated: e.isSimulated,
    })),
    supplies: snapshot.supplies.slice(0, 25).map((s) => ({
      id: s.id,
      name: s.name,
      category: s.category,
      availableQty: s.availableQty,
      requiredQty: s.requiredQty,
      unit: s.unit,
      warehouse: s.warehouseName,
      region: s.region,
      supplierId: s.supplierId,
      supplierName: s.supplierName,
      stockStatus: s.stockStatus,
    })),
    suppliers: snapshot.suppliers.slice(0, 20).map((sup) => ({
      id: sup.id,
      name: sup.name,
      region: sup.region,
      specialties: sup.specialties,
      reliabilityScore: sup.reliabilityScore,
      leadTimeHours: sup.leadTimeHours,
      status: sup.status,
    })),
    vehicles: snapshot.vehicles.slice(0, 20).map((v) => ({
      id: v.id,
      callSign: v.callSign,
      type: v.vehicleType,
      region: v.region,
      location: v.currentLocation,
      capacityKg: v.capacityKg,
      status: v.status,
      assignedRequestId: v.assignedRequestId,
      etaMinutes: v.etaMinutes,
      fuelPercent: v.fuelPercent,
    })),
    reliefRequests: snapshot.reliefRequests.slice(0, 25).map((r) => ({
      id: r.id,
      title: r.title,
      emergencyId: r.emergencyId,
      destination: r.destinationName,
      region: r.region,
      category: r.supplyCategory,
      quantity: r.quantity,
      unit: r.unit,
      priority: r.priority,
      status: r.status,
      supplierName: r.supplierName,
      vehicleCallSign: r.vehicleCallSign,
      routeSummary: r.routeSummary,
      routeVerifiedByHuman: r.routeVerifiedByHuman,
      estimatedMinutes: r.estimatedMinutes,
    })),
    routes: snapshot.routes.slice(0, 20).map((rt) => ({
      id: rt.id,
      name: rt.name,
      origin: rt.originName,
      dest: rt.destName,
      distanceKm: rt.distanceKm,
      estimatedMinutes: rt.estimatedMinutes,
      hazardStatus: rt.hazardStatus,
      riskLevel: rt.riskLevel,
      humanVerified: rt.humanVerified,
      advisoryNote: rt.advisoryNote,
      isSimulated: rt.isSimulated,
    })),
  });
}

const SINGLE_AGENT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    statusSummary: { type: Type.STRING },
    severity: { type: Type.STRING, enum: ['Info', 'Warning', 'Critical', 'Approval Required'] },
    keyFindings: { type: Type.ARRAY, items: { type: Type.STRING } },
    recommendations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          detail: { type: Type.STRING },
          targetId: { type: Type.STRING },
          requiresHumanApproval: { type: Type.BOOLEAN },
        },
        required: ['title', 'detail', 'targetId', 'requiresHumanApproval'],
      },
    },
  },
  required: ['statusSummary', 'severity', 'keyFindings', 'recommendations'],
};

async function runSpecialistAgent(
  ai: GoogleGenAI,
  agentName: Exclude<AgentName, 'Coordination Agent'>,
  mandate: string,
  snapshotJson: string,
  focusArea?: string
): Promise<SwarmAgentOutput> {
  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Focus area: ${focusArea || 'Full operational theater'}\n\nOperational Snapshot JSON:\n${snapshotJson}`,
      config: {
        systemInstruction: `You are the ${agentName} inside the RESQ emergency coordination swarm.
Mandate: ${mandate}
Strict grounding rules:
- Use ONLY entities, IDs, quantities, coordinates, and statuses present in the provided Operational Snapshot JSON. Do NOT invent numbers, suppliers, vehicles, or incidents.
- Explicitly note when records are marked isSimulated=true or dataSourceMode=simulated.
- Route safety rule: NEVER claim a route is safe based solely on simulated data; always flag unverified routes as requiring human verification.
- Keep findings crisp, actionable, and operational (2-4 bullet findings, 1-3 concrete recommendations).`,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: SINGLE_AGENT_SCHEMA,
      },
    })
  );

  const parsed = JSON.parse((response.text ?? '{}').trim()) as Omit<SwarmAgentOutput, 'agentName'>;
  return {
    agentName,
    statusSummary: parsed.statusSummary || 'Analysis completed.',
    severity: parsed.severity || 'Info',
    keyFindings: Array.isArray(parsed.keyFindings) ? parsed.keyFindings : [],
    recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
  };
}

export async function runSwarmCoordination(
  snapshot: OperationalSnapshot,
  focusArea?: string
): Promise<SwarmCoordinationResult> {
  const ai = getGeminiClient();
  const snapshotJson = compactSnapshotSummary(snapshot);

  const specialists: Array<{ name: Exclude<AgentName, 'Coordination Agent'>; mandate: string }> = [
    {
      name: 'Emergency Monitoring',
      mandate:
        'Evaluate active emergencies, disaster types, affected populations, and severity classifications. Surface critical alerts and escalating regions.',
    },
    {
      name: 'Supply Chain',
      mandate:
        'Audit regional warehouse inventory, pinpoint critical shortages vs required quantities, and match verified suppliers with lowest lead time to open needs.',
    },
    {
      name: 'Route Planning',
      mandate:
        'Analyze delivery destinations and corridors, identify flood/bridge hazards, compare distance/time estimates, and strictly flag any unverified or simulated routes for human verification.',
    },
    {
      name: 'Vehicle Coordination',
      mandate:
        'Assess fleet availability, payload capacities, fuel levels, and delayed deliveries. Recommend optimal vehicle assignments for approved/pending requests.',
    },
    {
      name: 'Resource Optimisation',
      mandate:
        'Prioritize relief requests by severity and population impact, prevent duplicate allocations across overlapping requests, and propose balanced distribution strategies.',
    },
  ];

  // Execute all 5 specialist agents concurrently through the shared snapshot layer
  const specialistOutputs = await Promise.all(
    specialists.map((spec) => runSpecialistAgent(ai, spec.name, spec.mandate, snapshotJson, focusArea))
  );

  // Agent 6: Coordination Agent synthesizes outputs from Agents 1-5
  const coordinatorResponse = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Focus area: ${focusArea || 'Full operational theater'}

Specialist Agent Outputs JSON:
${JSON.stringify(specialistOutputs)}

Operational Snapshot Summary:
${snapshotJson}`,
      config: {
        systemInstruction: `You are the Coordination Agent (Agent 6) of RESQ.
Your job is to collect outputs from the 5 specialist agents, synthesize a unified emergency response plan, detect inter-agent conflicts (e.g., Resource Optimisation prioritizing a route that Route Planning flagged as Flood Risk/unverified, or Supply Chain shortfall blocking Vehicle Coordination dispatch), and explicitly list critical actions that require human coordinator approval before execution.
Use ONLY data present in the snapshot and specialist outputs. Never declare a simulated route safe without human verification.`,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            unifiedPlanTitle: { type: Type.STRING },
            executiveSummary: { type: Type.STRING },
            coordinatorStatusSummary: { type: Type.STRING },
            coordinatorFindings: { type: Type.ARRAY, items: { type: Type.STRING } },
            conflictsDetected: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  conflict: { type: Type.STRING },
                  agentsInvolved: { type: Type.ARRAY, items: { type: Type.STRING } },
                  resolutionStrategy: { type: Type.STRING },
                },
                required: ['conflict', 'agentsInvolved', 'resolutionStrategy'],
              },
            },
            humanApprovalsRequired: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  actionTitle: { type: Type.STRING },
                  rationale: { type: Type.STRING },
                  linkedEntityId: { type: Type.STRING },
                  riskNote: { type: Type.STRING },
                },
                required: ['actionTitle', 'rationale', 'linkedEntityId', 'riskNote'],
              },
            },
          },
          required: [
            'unifiedPlanTitle',
            'executiveSummary',
            'coordinatorStatusSummary',
            'coordinatorFindings',
            'conflictsDetected',
            'humanApprovalsRequired',
          ],
        },
      },
    })
  );

  const coord = JSON.parse((coordinatorResponse.text ?? '{}').trim()) as {
    unifiedPlanTitle: string;
    executiveSummary: string;
    coordinatorStatusSummary: string;
    coordinatorFindings: string[];
    conflictsDetected: SwarmCoordinationResult['conflictsDetected'];
    humanApprovalsRequired: SwarmCoordinationResult['humanApprovalsRequired'];
  };

  const coordinatorOutput: SwarmAgentOutput = {
    agentName: 'Coordination Agent',
    statusSummary: coord.coordinatorStatusSummary || 'Unified response plan compiled.',
    severity: coord.humanApprovalsRequired?.length ? 'Approval Required' : 'Info',
    keyFindings: Array.isArray(coord.coordinatorFindings) ? coord.coordinatorFindings : [],
    recommendations: (coord.humanApprovalsRequired || []).map((item) => ({
      title: item.actionTitle,
      detail: `${item.rationale} (Risk note: ${item.riskNote})`,
      targetId: item.linkedEntityId,
      requiresHumanApproval: true,
    })),
  };

  return {
    generatedAt: new Date().toISOString(),
    unifiedPlanTitle: coord.unifiedPlanTitle || 'RESQ Unified Coordination Plan',
    executiveSummary: coord.executiveSummary || 'Coordination complete.',
    conflictsDetected: Array.isArray(coord.conflictsDetected) ? coord.conflictsDetected : [],
    humanApprovalsRequired: Array.isArray(coord.humanApprovalsRequired) ? coord.humanApprovalsRequired : [],
    agentOutputs: [...specialistOutputs, coordinatorOutput],
  };
}

export async function runCommandQuery(
  message: string,
  history: Array<{ role: 'user' | 'assistant'; text: string }>,
  snapshot: OperationalSnapshot
): Promise<CommandCenterResponse> {
  const ai = getGeminiClient();
  const snapshotJson = compactSnapshotSummary(snapshot);

  const formattedHistory = history
    .slice(-8)
    .map((h) => `${h.role === 'user' ? 'Coordinator' : 'RESQ'}: ${h.text}`)
    .join('\n');

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Conversation context:\n${formattedHistory || '(New session)'}\n\nCoordinator command:\n${message}\n\nLive RESQ Operational Snapshot:\n${snapshotJson}`,
      config: {
        systemInstruction: `You are the RESQ AI Command Centre orchestrating 6 specialised agents:
Emergency Monitoring, Supply Chain, Route Planning, Vehicle Coordination, Resource Optimisation, and Coordination Agent.
Ground rules:
1. Answer strictly using the Live RESQ Operational Snapshot provided. Never fabricate IDs, vehicle call signs, supplier names, quantities, or incidents.
2. If dataSourceMode is "simulated" or items have isSimulated=true, clearly note that figures come from the simulated operational dataset.
3. Never claim a route is safe based solely on simulated data—state whether humanVerified is true or false and flag unverified corridors.
4. Highlight any recommended actions that require human coordinator approval before dispatch.`,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            answer: { type: Type.STRING },
            activeAgentsConsulted: {
              type: Type.ARRAY,
              items: {
                type: Type.STRING,
                enum: [
                  'Emergency Monitoring',
                  'Supply Chain',
                  'Route Planning',
                  'Vehicle Coordination',
                  'Resource Optimisation',
                  'Coordination Agent',
                ],
              },
            },
            citedEntities: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING },
                  id: { type: Type.STRING },
                  label: { type: Type.STRING },
                },
                required: ['type', 'id', 'label'],
              },
            },
            recommendedActions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  actionType: { type: Type.STRING },
                  targetId: { type: Type.STRING },
                  requiresHumanApproval: { type: Type.BOOLEAN },
                  summary: { type: Type.STRING },
                },
                required: ['title', 'actionType', 'targetId', 'requiresHumanApproval', 'summary'],
              },
            },
          },
          required: ['answer', 'activeAgentsConsulted', 'citedEntities', 'recommendedActions'],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? '{}').trim()) as CommandCenterResponse;
  return {
    answer: parsed.answer || 'No operational analysis returned.',
    activeAgentsConsulted: Array.isArray(parsed.activeAgentsConsulted) ? parsed.activeAgentsConsulted : ['Coordination Agent'],
    citedEntities: Array.isArray(parsed.citedEntities) ? parsed.citedEntities : [],
    recommendedActions: Array.isArray(parsed.recommendedActions) ? parsed.recommendedActions : [],
  };
}

export async function generateExecutiveReport(
  snapshot: OperationalSnapshot
): Promise<ExecutiveReportResult> {
  const ai = getGeminiClient();
  const snapshotJson = compactSnapshotSummary(snapshot);

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Generate an operational briefing report for this RESQ Operational Snapshot:\n${snapshotJson}`,
      config: {
        systemInstruction: `You are the RESQ Situation Reporting engine. Produce a crisp, factual executive emergency coordination briefing strictly from the supplied JSON snapshot. Explicitly state whether the underlying data is simulated or Firestore-persisted, and flag unverified corridors.`,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reportTitle: { type: Type.STRING },
            dataDisclaimer: { type: Type.STRING },
            situationOverview: { type: Type.STRING },
            criticalShortages: { type: Type.ARRAY, items: { type: Type.STRING } },
            logisticsAndRouteNotes: { type: Type.ARRAY, items: { type: Type.STRING } },
            immediatePriorities: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: [
            'reportTitle',
            'dataDisclaimer',
            'situationOverview',
            'criticalShortages',
            'logisticsAndRouteNotes',
            'immediatePriorities',
          ],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? '{}').trim()) as Omit<ExecutiveReportResult, 'generatedAt'>;
  return {
    reportTitle: parsed.reportTitle || 'RESQ Situation Briefing',
    generatedAt: new Date().toISOString(),
    dataDisclaimer:
      parsed.dataDisclaimer ||
      `Data source mode: ${snapshot.dataSourceMode}. Simulated indicators require field verification.`,
    situationOverview: parsed.situationOverview || '',
    criticalShortages: Array.isArray(parsed.criticalShortages) ? parsed.criticalShortages : [],
    logisticsAndRouteNotes: Array.isArray(parsed.logisticsAndRouteNotes) ? parsed.logisticsAndRouteNotes : [],
    immediatePriorities: Array.isArray(parsed.immediatePriorities) ? parsed.immediatePriorities : [],
  };
}
