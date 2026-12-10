import React, { useState } from 'react';
import { Check, ClipboardList, Loader2, Plus } from 'lucide-react';
import { useResq } from '../context/ResqContext';
import type { ReliefRequestPriority, ReliefRequestStatus, SupplyCategory } from '../types';
import { SeverityIndicator } from '../components/StatusText';

const SUPPLY_CATEGORIES: SupplyCategory[] = [
  'Food Packets',
  'Drinking Water',
  'First-Aid Kits',
  'Medicines',
  'Blankets',
  'Emergency Equipment',
];

const PRIORITIES: ReliefRequestPriority[] = ['Critical', 'High', 'Medium', 'Low'];
const STATUSES: ReliefRequestStatus[] = [
  'Pending',
  'Approved',
  'Assigned',
  'In Transit',
  'Delivered',
  'Delayed',
];

export function ReliefRequestsPage() {
  const {
    emergencies,
    suppliers,
    vehicles,
    reliefRequests,
    addReliefRequest,
    approveAndAdvanceRequest,
    assignReliefRequestResources,
    isCloudSynced,
  } = useResq();

  const [filterStatus, setFilterStatus] = useState<'All' | ReliefRequestStatus>('All');
  const [title, setTitle] = useState('');
  const [emergencyId, setEmergencyId] = useState(emergencies[0]?.id || 'emg-delta-flood');
  const [supplyCategory, setSupplyCategory] = useState<SupplyCategory>('Drinking Water');
  const [quantity, setQuantity] = useState(500);
  const [unit, setUnit] = useState('units');
  const [priority, setPriority] = useState<ReliefRequestPriority>('High');
  const [submitting, setSubmitting] = useState(false);

  const [assignSupplier, setAssignSupplier] = useState<Record<string, string>>({});
  const [assignVehicle, setAssignVehicle] = useState<Record<string, string>>({});

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2) return;
    const em = emergencies.find((item) => item.id === emergencyId) || emergencies[0];
    setSubmitting(true);
    try {
      await addReliefRequest({
        title,
        emergencyId: em?.id || 'emg-manual',
        emergencyTitle: em?.title || 'Field Emergency',
        destinationName: em?.locationName || 'Regional Relief Camp',
        region: em?.region || 'Coastal Delta',
        lat: em?.lat ?? 13.08,
        lng: em?.lng ?? 80.27,
        supplyCategory,
        quantity,
        unit,
        priority,
        status: 'Pending',
        supplierId: '',
        supplierName: '',
        vehicleId: '',
        vehicleCallSign: '',
        routeSummary: 'Awaiting coordinator route verification',
        routeVerifiedByHuman: false,
        humanApprovedBy: '',
        estimatedMinutes: 45,
        isSimulated: !isCloudSynced,
      });
      setTitle('');
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = reliefRequests.filter(
    (req) => filterStatus === 'All' || req.status === filterStatus
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <form
          onSubmit={handleCreate}
          className="bg-[#0F172A] border border-slate-800 rounded-xl p-5 space-y-4 h-fit"
        >
          <div className="flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-orange-400" />
            <h2 className="text-sm font-semibold text-slate-100">Create Relief Request</h2>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Request Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Drinking Water Convoy Wave 2"
                className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Destination Emergency</label>
              <select
                value={emergencyId}
                onChange={(e) => setEmergencyId(e.target.value)}
                className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm text-slate-100"
              >
                {emergencies.map((em) => (
                  <option key={em.id} value={em.id}>
                    {em.locationName} ({em.region})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Supply Type</label>
                <select
                  value={supplyCategory}
                  onChange={(e) => setSupplyCategory(e.target.value as SupplyCategory)}
                  className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm text-slate-100"
                >
                  {SUPPLY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as ReliefRequestPriority)}
                  className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm text-slate-100"
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Quantity</label>
                <input
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm font-mono text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Unit</label>
                <input
                  type="text"
                  required
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm text-slate-100"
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
            Submit Relief Request
          </button>
        </form>

        <div className="xl:col-span-2 space-y-4">
          <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-3 flex flex-wrap gap-1.5">
            {(['All', ...STATUSES] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  filterStatus === st ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filtered.map((req) => {
              const selSupId = assignSupplier[req.id] ?? req.supplierId;
              const selVehId = assignVehicle[req.id] ?? req.vehicleId;
              const isDelivered = req.status === 'Delivered';
              return (
                <div key={req.id} className="bg-[#0F172A] border border-slate-800 rounded-xl p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <SeverityIndicator severity={req.priority} />
                        <span aria-hidden="true">·</span>
                        <SeverityIndicator severity={req.status} />
                        <span aria-hidden="true">·</span>
                        <span>{req.region}</span>
                      </div>
                      <h3 className="text-sm font-semibold text-slate-100 mt-1">{req.title}</h3>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Destination: {req.destinationName} · Cargo:{' '}
                        <span className="font-mono tabular-nums text-slate-200">
                          {req.quantity} {req.unit}
                        </span>{' '}
                        ({req.supplyCategory})
                      </div>
                    </div>

                    <div className="text-right text-xs text-slate-400">
                      <div>Supplier: <span className="text-slate-200">{req.supplierName || 'Unassigned'}</span></div>
                      <div>Vehicle: <span className="font-mono text-slate-200">{req.vehicleCallSign || 'Unassigned'}</span></div>
                    </div>
                  </div>

                  <div className="text-xs text-slate-400">
                    Route: <span className="text-slate-300">{req.routeSummary}</span>
                    {req.humanApprovedBy && (
                      <>
                        {' · '}Approved by <span className="text-emerald-300">{req.humanApprovedBy}</span>
                      </>
                    )}
                  </div>

                  {!isDelivered && (
                    <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={selSupId}
                          onChange={(e) =>
                            setAssignSupplier((prev) => ({ ...prev, [req.id]: e.target.value }))
                          }
                          className="rounded-lg bg-[#080D1A] border border-slate-700 px-2.5 py-1.5 text-xs text-slate-200"
                        >
                          <option value="">Select Supplier</option>
                          {suppliers.map((s) => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                          ))}
                        </select>
                        <select
                          value={selVehId}
                          onChange={(e) =>
                            setAssignVehicle((prev) => ({ ...prev, [req.id]: e.target.value }))
                          }
                          className="rounded-lg bg-[#080D1A] border border-slate-700 px-2.5 py-1.5 text-xs text-slate-200"
                        >
                          <option value="">Select Vehicle</option>
                          {vehicles.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.callSign} ({v.status})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            assignReliefRequestResources(
                              req.id,
                              suppliers.find((s) => s.id === selSupId) || null,
                              vehicles.find((v) => v.id === selVehId) || null
                            )
                          }
                          className="px-3 py-1.5 text-xs font-medium rounded-md border border-blue-500/40 text-blue-300 hover:bg-blue-600/20 cursor-pointer"
                        >
                          Assign Resources
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        {req.status === 'Pending' && (
                          <button
                            type="button"
                            onClick={() => approveAndAdvanceRequest(req.id, 'Approved')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Human Approve
                          </button>
                        )}
                        <select
                          value={req.status}
                          onChange={(e) =>
                            approveAndAdvanceRequest(req.id, e.target.value as ReliefRequestStatus)
                          }
                          className="rounded-lg bg-[#080D1A] border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100"
                        >
                          {STATUSES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
