import React, { useState } from 'react';
import { CheckCircle2, Loader2, Route, ShieldAlert } from 'lucide-react';
import { useResq } from '../context/ResqContext';
import type { RouteHazardStatus, RoutePlan } from '../types';
import { ResqMap } from '../components/ResqMap';
import { SeverityIndicator } from '../components/StatusText';

const HAZARD_OPTIONS: RouteHazardStatus[] = [
  'Clear (Unverified)',
  'Flood Risk',
  'Bridge Damage',
  'Blocked',
  'Human Verified',
];

export function RoutePlanningPage() {
  const {
    emergencies,
    supplies,
    suppliers,
    vehicles,
    routes,
    reliefRequests,
    verifyRouteByHuman,
    swarmRunning,
    runSwarm,
  } = useResq();

  const [selectedRoute, setSelectedRoute] = useState<RoutePlan | null>(routes[0] || null);
  const [advisoryDraft, setAdvisoryDraft] = useState<Record<string, string>>({});
  const [statusDraft, setStatusDraft] = useState<Record<string, RouteHazardStatus>>({});

  return (
    <div className="space-y-6">
      <div className="bg-[#0F172A] border border-amber-500/35 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <h2 className="text-sm font-semibold text-amber-200">
              Human Verification Required for Route Safety
            </h2>
            <p className="text-xs text-slate-300">
              RESQ never certifies a delivery corridor as safe based solely on simulated telemetry. Field verification by a coordinator is required before marking any route Human Verified.
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={swarmRunning}
          onClick={() => runSwarm('Route Planning & Corridor Hazard Assessment')}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {swarmRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Route className="w-4 h-4" />}
          Run Route Agent Analysis
        </button>
      </div>

      <ResqMap
        emergencies={emergencies}
        supplies={supplies}
        suppliers={suppliers}
        vehicles={vehicles}
        routes={routes}
        reliefRequests={reliefRequests}
        heightClass="h-[380px]"
        selectedRouteId={selectedRoute?.id || null}
        onSelectRoute={(rt) => setSelectedRoute(rt)}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {routes.map((rt) => {
          const nextHazard = statusDraft[rt.id] ?? rt.hazardStatus;
          const nextNote = advisoryDraft[rt.id] ?? rt.advisoryNote;
          return (
            <div
              key={rt.id}
              onClick={() => setSelectedRoute(rt)}
              className={`bg-[#0F172A] border rounded-xl p-5 space-y-3 transition-colors cursor-pointer ${
                selectedRoute?.id === rt.id ? 'border-blue-500/60' : 'border-slate-800'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-100">{rt.name}</h3>
                  <p className="text-xs text-slate-400">
                    {rt.originName} &rarr; {rt.destName}
                  </p>
                </div>
                <SeverityIndicator severity={rt.hazardStatus} />
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
                <span>
                  Distance: <strong className="font-mono tabular-nums">{rt.distanceKm} km</strong>
                </span>
                <span>
                  Est. Transit: <strong className="font-mono tabular-nums">{rt.estimatedMinutes} min</strong>
                </span>
                <span>
                  Risk: <strong className="text-slate-100">{rt.riskLevel}</strong>
                </span>
                <span className={rt.humanVerified ? 'text-emerald-400' : 'text-amber-300'}>
                  {rt.humanVerified ? `Verified (${rt.verifiedBy || 'Coordinator'})` : 'Unverified Simulated Estimate'}
                </span>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-800" onClick={(e) => e.stopPropagation()}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={nextHazard}
                    onChange={(e) =>
                      setStatusDraft((prev) => ({
                        ...prev,
                        [rt.id]: e.target.value as RouteHazardStatus,
                      }))
                    }
                    className="rounded-lg bg-[#080D1A] border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100"
                  >
                    {HAZARD_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={nextNote}
                    onChange={(e) =>
                      setAdvisoryDraft((prev) => ({
                        ...prev,
                        [rt.id]: e.target.value,
                      }))
                    }
                    placeholder="Field verification advisory note..."
                    className="rounded-lg bg-[#080D1A] border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100"
                  />
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => verifyRouteByHuman(rt.id, false, nextHazard === 'Human Verified' ? 'Clear (Unverified)' : nextHazard, nextNote)}
                    className="px-3 py-1.5 text-xs rounded-md border border-slate-700 text-slate-300 hover:bg-slate-800 cursor-pointer"
                  >
                    Flag / Update Hazard
                  </button>
                  <button
                    type="button"
                    onClick={() => verifyRouteByHuman(rt.id, true, 'Human Verified', nextNote)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Mark Human Verified
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
