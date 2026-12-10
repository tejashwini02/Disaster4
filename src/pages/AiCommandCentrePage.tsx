import React, { useState } from 'react';
import { Bot, Check, Loader2, Play, Send, ShieldAlert, X } from 'lucide-react';
import { useResq } from '../context/ResqContext';
import type { AgentName, CommandCenterResponse } from '../types';
import { SeverityIndicator } from '../components/StatusText';

interface ChatEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  meta?: CommandCenterResponse;
}

const SUGGESTED_COMMANDS = [
  'Analyse the current emergency situation.',
  'Show regions with critical supply shortages.',
  'Find available water suppliers.',
  'Generate a relief distribution plan.',
  'Identify delayed deliveries.',
  'Recommend resource allocation.',
  'Summarise all active emergencies.',
];

const AGENT_DESCRIPTIONS: Record<AgentName, string> = {
  'Emergency Monitoring': 'Monitors disaster zones, affected populations, and severity classifications.',
  'Supply Chain': 'Tracks warehouse stock, critical shortages, and verified regional suppliers.',
  'Route Planning': 'Evaluates delivery corridors, hazards, and flags routes needing human verification.',
  'Vehicle Coordination': 'Monitors fleet readiness, capacity, fuel, and delayed convoys.',
  'Resource Optimisation': 'Prioritizes requests and prevents duplicate allocations.',
  'Coordination Agent': 'Synthesizes all 5 specialist agents, resolves conflicts, and gates human approvals.',
};

export function AiCommandCentrePage() {
  const {
    swarmResult,
    swarmRunning,
    runSwarm,
    sendCommand,
    agentLogs,
    resolveAgentApproval,
  } = useResq();

  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'RESQ AI Command Centre ready. Ask a question about active emergencies, inventory shortages, suppliers, fleet delays, or run the 6-Agent Coordination Swarm.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const handleSend = async (promptText?: string) => {
    const queryText = (promptText ?? input).trim();
    if (!queryText || sending) return;

    const userMsg: ChatEntry = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: queryText,
    };
    const nextHistory = [...messages, userMsg].map((m) => ({
      role: m.role,
      text: m.text,
    }));

    setMessages((prev) => [...prev, userMsg]);
    if (!promptText) setInput('');
    setSending(true);

    try {
      const response = await sendCommand(queryText, nextHistory);
      if (response) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: response.answer,
            meta: response,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            text: 'Unable to complete command query. Please check Gemini API connectivity in Settings > Secrets.',
          },
        ]);
      }
    } finally {
      setSending(false);
    }
  };

  const pendingApprovals = agentLogs.filter((l) => l.approvalStatus === 'Pending Approval');

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Natural Language Command Chat */}
        <div className="xl:col-span-2 bg-[#0F172A] border border-slate-800 rounded-xl flex flex-col h-[680px]">
          <div className="px-5 py-3.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-blue-400" />
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  RESQ Coordinator Command Interface
                </h2>
                <p className="text-xs text-slate-400">
                  Grounded strictly in live RESQ operational state
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={swarmRunning}
              onClick={() => runSwarm()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
            >
              {swarmRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              Run 6-Agent Swarm
            </button>
          </div>

          {/* Suggested Prompts */}
          <div className="px-4 py-2.5 border-b border-slate-800 bg-[#0B1222] flex flex-wrap gap-1.5">
            {SUGGESTED_COMMANDS.map((cmd) => (
              <button
                key={cmd}
                type="button"
                disabled={sending}
                onClick={() => handleSend(cmd)}
                className="px-2.5 py-1 text-xs rounded-md bg-slate-800/80 border border-slate-700 text-slate-300 hover:text-white hover:border-blue-500/50 transition-colors cursor-pointer"
              >
                {cmd}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-xl p-4 space-y-2.5 text-sm ${
                    m.role === 'user'
                      ? 'bg-blue-600/20 border border-blue-500/40 text-slate-100'
                      : 'bg-[#0B1222] border border-slate-800 text-slate-200'
                  }`}
                >
                  <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>

                  {m.meta && (
                    <div className="pt-2 border-t border-slate-800/90 space-y-2 text-xs">
                      {m.meta.activeAgentsConsulted.length > 0 && (
                        <div className="text-slate-400">
                          Agents consulted:{' '}
                          <span className="text-blue-300">
                            {m.meta.activeAgentsConsulted.join(' · ')}
                          </span>
                        </div>
                      )}
                      {m.meta.citedEntities.length > 0 && (
                        <div className="text-slate-400">
                          Referenced records:{' '}
                          <span className="text-slate-200">
                            {m.meta.citedEntities.map((c) => `${c.label} (${c.type})`).join(' · ')}
                          </span>
                        </div>
                      )}
                      {m.meta.recommendedActions.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          <div className="font-semibold text-orange-300">
                            Recommended Coordinator Actions
                          </div>
                          {m.meta.recommendedActions.map((act, idx) => (
                            <div key={idx} className="bg-[#0F172A] border border-slate-800 rounded-lg p-2.5">
                              <div className="font-medium text-slate-100">
                                {act.title}
                                {act.requiresHumanApproval && (
                                  <span className="ml-2 text-amber-300">(Requires Human Approval)</span>
                                )}
                              </div>
                              <div className="text-slate-400 mt-0.5">{act.summary}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                Consulting specialised agents against live operational data...
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-4 border-t border-slate-800 flex items-center gap-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Issue a command or operational query to RESQ..."
              className="flex-1 rounded-lg bg-[#080D1A] border border-slate-700 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </div>

        {/* Right Panel: Human Approvals & 6-Agent Coordination Output */}
        <div className="space-y-4">
          <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-orange-300">
              <ShieldAlert className="w-4 h-4" />
              <h3 className="text-sm font-semibold">Pending Human Approvals</h3>
            </div>
            {pendingApprovals.length === 0 ? (
              <p className="text-xs text-slate-400">
                No pending dispatch approvals. Run the 6-Agent Swarm to evaluate new operational plans.
              </p>
            ) : (
              <div className="space-y-2.5">
                {pendingApprovals.map((log) => (
                  <div key={log.id} className="bg-[#0B1222] border border-slate-800 rounded-lg p-3 space-y-2">
                    <div className="text-xs font-medium text-slate-100">{log.actionSummary}</div>
                    <div className="text-[11px] text-slate-400">{log.payloadSummary}</div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => resolveAgentApproval(log.id, 'Approved')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => resolveAgentApproval(log.id, 'Rejected')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded border border-slate-700 text-slate-300 hover:bg-slate-800 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-100">
              6 Specialised AI Agents
            </h3>
            <div className="space-y-2.5">
              {(Object.keys(AGENT_DESCRIPTIONS) as AgentName[]).map((name) => {
                const output = swarmResult?.agentOutputs.find((o) => o.agentName === name);
                return (
                  <div key={name} className="bg-[#0B1222] border border-slate-800 rounded-lg p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-blue-300">{name}</span>
                      {output ? (
                        <SeverityIndicator severity={output.severity} />
                      ) : (
                        <span className="text-[11px] text-slate-500">Standby</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300">
                      {output ? output.statusSummary : AGENT_DESCRIPTIONS[name]}
                    </p>
                    {output && output.keyFindings.length > 0 && (
                      <ul className="text-[11px] text-slate-400 list-disc pl-4 space-y-0.5">
                        {output.keyFindings.slice(0, 3).map((f, i) => (
                          <li key={i}>{f}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
