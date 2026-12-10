import React from 'react';
import { Activity, Loader2, RefreshCw } from 'lucide-react';
import { useResq } from '../context/ResqContext';
import { ResqMap } from '../components/ResqMap';
import { DataOriginTag, SeverityIndicator } from '../components/StatusText';

export function LiveMonitoringPage() {
  const {
    emergencies,
    supplies,
    suppliers,
    vehicles,
    routes,
    reliefRequests,
    agentLogs,
    swarmRunning,
    runSwarm,
    isCloudSynced,
  } = useResq();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-slate-300">
            Real-time theater monitoring across active disaster zones, fleet positions, and Emergency Monitoring Agent telemetry.
          </p>
          <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
            <DataOriginTag isSimulated={!isCloudSynced} />
            <span aria-hidden="true">·</span>
            <span>{emergencies.filter((e) => e.status === 'Active').length} active incidents</span>
            <span aria-hidden="true">·</span>
            <span>{vehicles.filter((v) => v.status === 'En Route' || v.status === 'Delayed').length} vehicles deployed</span>
          </div>
        </div>

        <button
          type="button"
          disabled={swarmRunning}
          onClick={() => runSwarm('Emergency Monitoring & Live Hazard Sweep')}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-60 transition-colors cursor-pointer"
        >
          {swarmRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          Run Monitoring Sweep
        </button>
      </div>

      <ResqMap
        emergencies={emergencies}
        supplies={supplies}
        suppliers={suppliers}
        vehicles={vehicles}
        routes={routes}
        reliefRequests={reliefRequests}
        heightClass="h-[460px]"
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#0F172A] border border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-800 flex items-center gap-2">
            <Activity className="w-4 h-4 text-red-400" />
            <h2 className="text-sm font-semibold text-slate-100">Active Sector Incidents</h2>
          </div>
          <div className="divide-y divide-slate-800">
            {emergencies.map((em) => (
              <div key={em.id} className="p-4 flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="text-sm font-medium text-slate-100">{em.title}</div>
                  <div className="text-xs text-slate-400">
                    {em.region} · {em.locationName} ·{' '}
                    <span className="font-mono tabular-nums">{em.affectedPeople.toLocaleString()}</span> affected
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <SeverityIndicator severity={em.severity} />
                  <span className="text-[11px] text-slate-400">{em.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#0F172A] border border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-100">Agent Watchdog Stream</h2>
            <span className="text-xs text-slate-400">{agentLogs.length} events</span>
          </div>
          <div className="divide-y divide-slate-800 max-h-[360px] overflow-y-auto">
            {agentLogs.map((log) => (
              <div key={log.id} className="p-4 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-blue-300">{log.agentName}</span>
                  <SeverityIndicator severity={log.severity} />
                </div>
                <p className="text-xs text-slate-200">{log.actionSummary}</p>
                <p className="text-[11px] text-slate-400">{log.payloadSummary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
