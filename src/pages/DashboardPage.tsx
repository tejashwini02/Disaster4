import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Check,
  Loader2,
  Play,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useResq } from '../context/ResqContext';
import type { PageId } from '../types';
import { ResqMap } from '../components/ResqMap';
import { DataOriginTag, SeverityIndicator } from '../components/StatusText';

export function DashboardPage({ onNavigate }: { onNavigate: (page: PageId) => void }) {
  const {
    emergencies,
    supplies,
    suppliers,
    vehicles,
    reliefRequests,
    routes,
    agentLogs,
    swarmResult,
    swarmRunning,
    runSwarm,
    resolveAgentApproval,
    isCloudSynced,
  } = useResq();

  const activeEmergencies = emergencies.filter((e) => e.status !== 'Resolved');
  const affectedRegions = new Set(activeEmergencies.map((e) => e.region)).size;
  const totalSupplyUnits = supplies.reduce((acc, s) => acc + s.availableQty, 0);
  const activeVehicles = vehicles.filter((v) => v.status === 'En Route' || v.status === 'Loading' || v.status === 'Available').length;
  const pendingRequests = reliefRequests.filter((r) => r.status === 'Pending' || r.status === 'Approved').length;
  const completedDeliveries = reliefRequests.filter((r) => r.status === 'Delivered').length;
  const criticalAlerts =
    emergencies.filter((e) => e.severity === 'Critical' && e.status !== 'Resolved').length +
    supplies.filter((s) => s.stockStatus === 'Critical Shortage').length +
    reliefRequests.filter((r) => r.status === 'Delayed').length;

  const pendingHumanApprovals = agentLogs.filter((l) => l.approvalStatus === 'Pending Approval');

  const kpis = [
    { label: 'Active Emergencies', value: activeEmergencies.length, sub: `${emergencies.filter((e) => e.severity === 'Critical').length} critical`, tone: 'text-red-400' },
    { label: 'Affected Regions', value: affectedRegions, sub: `${activeEmergencies.reduce((a, b) => a + b.affectedPeople, 0).toLocaleString()} people`, tone: 'text-orange-400' },
    { label: 'Available Supplies', value: totalSupplyUnits.toLocaleString(), sub: `${supplies.filter((s) => s.stockStatus === 'Critical Shortage').length} shortages`, tone: 'text-blue-400' },
    { label: 'Active Vehicles', value: activeVehicles, sub: `${vehicles.filter((v) => v.status === 'Delayed').length} delayed`, tone: 'text-sky-400' },
    { label: 'Pending Requests', value: pendingRequests, sub: `${reliefRequests.filter((r) => r.status === 'In Transit').length} in transit`, tone: 'text-amber-400' },
    { label: 'Completed Deliveries', value: completedDeliveries, sub: 'Verified receipts', tone: 'text-emerald-400' },
    { label: 'Critical Alerts', value: criticalAlerts, sub: 'Needs attention', tone: 'text-red-400' },
  ];

  return (
    <div className="space-y-6">
      {/* Header Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-slate-300">
            Intelligent Emergency Response & Resource Coordination
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <DataOriginTag isSimulated={!isCloudSynced} />
            <span aria-hidden="true">·</span>
            <span>6 specialised AI agents connected</span>
            <span aria-hidden="true">·</span>
            <span>Human-in-the-loop dispatch guardrails active</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={swarmRunning}
            onClick={() => runSwarm()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {swarmRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            {swarmRunning ? 'Coordinating 6 Agents...' : 'Run 6-Agent Coordination'}
          </button>
        </div>
      </div>

      {/* 7 Operational KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="bg-[#0F172A] border border-slate-800 rounded-xl p-4 space-y-1.5"
          >
            <div className="text-xs text-slate-400 truncate">{kpi.label}</div>
            <div className={`text-2xl font-bold font-mono tabular-nums ${kpi.tone}`}>
              {kpi.value}
            </div>
            <div className="text-[11px] text-slate-400 truncate">{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* Human Approval Required Alert Banner (if any) */}
      {pendingHumanApprovals.length > 0 && (
        <div className="bg-[#0F172A] border border-orange-500/40 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-orange-300">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <h2 className="text-sm font-semibold">
                Coordinator Approval Queue ({pendingHumanApprovals.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('command')}
              className="text-xs text-blue-400 hover:text-blue-300 inline-flex items-center gap-1 cursor-pointer"
            >
              Open AI Command Centre
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-800">
            {pendingHumanApprovals.slice(0, 3).map((item) => (
              <div key={item.id} className="py-2.5 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="text-xs font-medium text-slate-100">
                    {item.agentName} · {item.actionSummary}
                  </div>
                  <div className="text-xs text-slate-400 truncate">{item.payloadSummary}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => resolveAgentApproval(item.id, 'Approved')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md bg-emerald-600 text-white hover:bg-emerald-500 transition-colors cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => resolveAgentApproval(item.id, 'Rejected')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Latest Gemini 6-Agent Unified Plan Summary */}
      {swarmResult && (
        <div className="bg-[#0F172A] border border-blue-500/35 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Bot className="w-5 h-5 text-blue-400" />
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  {swarmResult.unifiedPlanTitle}
                </h2>
                <p className="text-xs text-slate-400">
                  Synthesized across all 6 agents · {new Date(swarmResult.generatedAt).toLocaleTimeString()}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('command')}
              className="text-xs font-medium text-blue-400 hover:text-blue-300 cursor-pointer"
            >
              Inspect Full Agent Matrix
            </button>
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">{swarmResult.executiveSummary}</p>
          {swarmResult.conflictsDetected.length > 0 && (
            <div className="bg-[#0B1222] border border-slate-800 rounded-lg p-3 space-y-2">
              <div className="text-xs font-semibold text-orange-300">
                Inter-Agent Conflicts Resolved ({swarmResult.conflictsDetected.length})
              </div>
              {swarmResult.conflictsDetected.map((c, idx) => (
                <div key={idx} className="text-xs text-slate-300">
                  <span className="font-medium text-slate-100">{c.conflict}</span> — {c.resolutionStrategy}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Split: Interactive Map + Live Activity Feed */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <ResqMap
            emergencies={emergencies}
            supplies={supplies}
            suppliers={suppliers}
            vehicles={vehicles}
            routes={routes}
            reliefRequests={reliefRequests}
            heightClass="h-[430px]"
          />
        </div>

        {/* Live Emergency & Agent Activity Feed */}
        <div className="bg-[#0F172A] border border-slate-800 rounded-xl flex flex-col">
          <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-100">
              Emergency & Agent Activity Feed
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('monitoring')}
              className="text-xs text-blue-400 hover:text-blue-300 cursor-pointer"
            >
              Live Feed
            </button>
          </div>
          <div className="flex-1 divide-y divide-slate-800/80 overflow-y-auto max-h-[485px]">
            {agentLogs.slice(0, 8).map((log) => (
              <div key={log.id} className="p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-blue-300">{log.agentName}</span>
                  <SeverityIndicator severity={log.severity} />
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{log.actionSummary}</p>
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>{log.isSimulated ? 'Simulated data' : 'Firestore record'}</span>
                  <span className="font-mono tabular-nums">
                    {log.createdAt ? new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Now'}
                  </span>
                </div>
              </div>
            ))}
            {agentLogs.length === 0 && (
              <div className="p-6 text-center text-xs text-slate-400">
                No agent logs recorded yet. Run 6-Agent Coordination to generate an analysis.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Split: Resource Availability Overview + Delivery Status Monitoring */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Resource Availability Overview */}
        <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Resource Availability Overview
              </h2>
              <p className="text-xs text-slate-400">
                Available vs required relief inventory across regional depots
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="text-xs text-blue-400 hover:text-blue-300 cursor-pointer"
            >
              Manage Stock
            </button>
          </div>

          <div className="space-y-3.5">
            {supplies.map((item) => {
              const pct = item.requiredQty > 0 ? Math.min(100, Math.round((item.availableQty / item.requiredQty) * 100)) : 100;
              const barColor =
                item.stockStatus === 'Critical Shortage'
                  ? 'bg-red-500'
                  : item.stockStatus === 'Low Stock'
                  ? 'bg-orange-500'
                  : 'bg-emerald-500';
              return (
                <div key={item.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-200 truncate">
                      {item.category} · {item.warehouseName}
                    </span>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono tabular-nums text-slate-300">
                        {item.availableQty.toLocaleString()} / {item.requiredQty.toLocaleString()} {item.unit}
                      </span>
                      <SeverityIndicator severity={item.stockStatus} />
                    </div>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div className={`h-full ${barColor}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Delivery Status Monitoring */}
        <div className="bg-[#0F172A] border border-slate-800 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Delivery Status Monitoring
              </h2>
              <p className="text-xs text-slate-400">
                Active relief requests, assigned fleet, and route verification
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('requests')}
              className="text-xs text-blue-400 hover:text-blue-300 cursor-pointer"
            >
              All Requests
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0B1222] text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Destination & Cargo</th>
                  <th className="px-4 py-2.5 font-medium">Vehicle</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium text-right">ETA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {reliefRequests.slice(0, 6).map((req) => (
                  <tr key={req.id} className="hover:bg-slate-800/30">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-100">{req.destinationName}</div>
                      <div className="text-slate-400">
                        {req.supplyCategory} · <span className="font-mono tabular-nums">{req.quantity}</span> {req.unit}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-300 font-mono">
                      {req.vehicleCallSign || 'Unassigned'}
                    </td>
                    <td className="px-4 py-3">
                      <SeverityIndicator severity={req.status} />
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-300">
                      {req.status === 'Delivered' ? 'Done' : `${req.estimatedMinutes}m`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Emergency Severity Overview Strip */}
      <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100">
            Active Emergency Incidents by Severity
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('emergencies')}
            className="text-xs text-blue-400 hover:text-blue-300 cursor-pointer"
          >
            Manage Emergencies
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {emergencies.map((em) => (
            <div key={em.id} className="bg-[#0B1222] border border-slate-800 rounded-lg p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <SeverityIndicator severity={em.severity} />
                <span className="text-[11px] text-slate-400">{em.disasterType}</span>
              </div>
              <div className="text-sm font-medium text-slate-100 line-clamp-1">{em.title}</div>
              <div className="text-xs text-slate-400">
                {em.region} · <span className="font-mono tabular-nums">{em.affectedPeople.toLocaleString()}</span> affected
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                Needs: {em.requiredSupplies.join(', ')}
              </div>
            </div>
          ))}
        </div>
      </div>

      {criticalAlerts > 0 && (
        <div className="text-xs text-slate-400 flex items-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-orange-400 shrink-0" />
          <span>
            {criticalAlerts} operational alerts require coordinator attention across emergencies, shortages, or delayed convoys.
          </span>
        </div>
      )}
    </div>
  );
}
