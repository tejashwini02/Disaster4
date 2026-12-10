import React, { useState } from 'react';
import { Loader2, Plus, Truck } from 'lucide-react';
import { useResq } from '../context/ResqContext';
import type { VehicleStatus, VehicleType } from '../types';
import { SeverityIndicator } from '../components/StatusText';

const VEHICLE_TYPES: VehicleType[] = [
  'Heavy Truck',
  'Rescue Boat',
  'Medical Van',
  'Cargo Helicopter',
  'Refrigerated Unit',
];

const VEHICLE_STATUSES: VehicleStatus[] = [
  'Available',
  'Loading',
  'En Route',
  'Delayed',
  'Maintenance',
];

export function VehicleTrackingPage() {
  const { vehicles, reliefRequests, addVehicle, updateVehicleAssignment, isCloudSynced } = useResq();

  const [statusFilter, setStatusFilter] = useState<'All' | VehicleStatus>('All');
  const [callSign, setCallSign] = useState('');
  const [vehicleType, setVehicleType] = useState<VehicleType>('Heavy Truck');
  const [region, setRegion] = useState('Central Logistics Ring');
  const [currentLocation, setCurrentLocation] = useState('Central Depot Gate 2');
  const [capacityKg, setCapacityKg] = useState(6000);
  const [fuelPercent, setFuelPercent] = useState(95);
  const [submitting, setSubmitting] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (callSign.trim().length < 2) return;
    setSubmitting(true);
    try {
      await addVehicle({
        callSign,
        vehicleType,
        region,
        currentLocation,
        lat: 13.06,
        lng: 80.21,
        capacityKg,
        status: 'Available',
        assignedRequestId: '',
        etaMinutes: 0,
        fuelPercent,
        isSimulated: !isCloudSynced,
      });
      setCallSign('');
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = vehicles.filter((v) => statusFilter === 'All' || v.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <form
          onSubmit={handleAdd}
          className="bg-[#0F172A] border border-slate-800 rounded-xl p-5 space-y-4 h-fit"
        >
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-sky-400" />
            <h2 className="text-sm font-semibold text-slate-100">Register Relief Vehicle</h2>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Call Sign</label>
              <input
                type="text"
                required
                value={callSign}
                onChange={(e) => setCallSign(e.target.value)}
                placeholder="e.g., RESQ-TRK-602"
                className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm font-mono text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Vehicle Type</label>
              <select
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value as VehicleType)}
                className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm text-slate-100"
              >
                {VEHICLE_TYPES.map((vt) => (
                  <option key={vt} value={vt}>{vt}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Region</label>
                <input
                  type="text"
                  required
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Capacity (kg)</label>
                <input
                  type="number"
                  min={100}
                  value={capacityKg}
                  onChange={(e) => setCapacityKg(Number(e.target.value))}
                  className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm font-mono text-slate-100"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Staging Location</label>
                <input
                  type="text"
                  required
                  value={currentLocation}
                  onChange={(e) => setCurrentLocation(e.target.value)}
                  className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Fuel (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={fuelPercent}
                  onChange={(e) => setFuelPercent(Number(e.target.value))}
                  className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm font-mono text-slate-100"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-500 transition-colors cursor-pointer"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Add Fleet Unit
          </button>
        </form>

        <div className="xl:col-span-2 space-y-4">
          <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-3 flex flex-wrap gap-1.5">
            {(['All', ...VEHICLE_STATUSES] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === st ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="bg-[#0F172A] border border-slate-800 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0B1222] text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3 font-medium">Vehicle & Location</th>
                  <th className="px-4 py-3 font-medium">Capacity / Fuel</th>
                  <th className="px-4 py-3 font-medium">Assigned Request</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">ETA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filtered.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-800/30">
                    <td className="px-4 py-3">
                      <div className="font-mono font-semibold text-slate-100">{v.callSign}</div>
                      <div className="text-slate-400">{v.vehicleType} · {v.currentLocation}</div>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-300">
                      {v.capacityKg.toLocaleString()} kg · {v.fuelPercent}%
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={v.assignedRequestId}
                        onChange={(e) =>
                          updateVehicleAssignment(v.id, {
                            status: e.target.value ? 'En Route' : 'Available',
                            assignedRequestId: e.target.value,
                            etaMinutes: e.target.value ? 40 : 0,
                          })
                        }
                        className="rounded bg-[#080D1A] border border-slate-700 px-2 py-1 text-xs text-slate-200 max-w-[180px]"
                      >
                        <option value="">Unassigned</option>
                        {reliefRequests.map((r) => (
                          <option key={r.id} value={r.id}>{r.title}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <SeverityIndicator severity={v.status} />
                        <select
                          value={v.status}
                          onChange={(e) =>
                            updateVehicleAssignment(v.id, {
                              status: e.target.value as VehicleStatus,
                              assignedRequestId: v.assignedRequestId,
                              etaMinutes: v.etaMinutes,
                            })
                          }
                          className="rounded bg-[#080D1A] border border-slate-700 px-2 py-1 text-[11px] text-slate-300"
                        >
                          {VEHICLE_STATUSES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-300">
                      {v.etaMinutes > 0 ? `${v.etaMinutes}m` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
