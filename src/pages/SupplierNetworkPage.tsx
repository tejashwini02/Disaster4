import React, { useState } from 'react';
import { Building2, Loader2, Plus } from 'lucide-react';
import { useResq } from '../context/ResqContext';
import type { SupplierStatus, SupplyCategory } from '../types';
import { SeverityIndicator } from '../components/StatusText';

const CATEGORIES: SupplyCategory[] = [
  'Food Packets',
  'Drinking Water',
  'First-Aid Kits',
  'Medicines',
  'Blankets',
  'Emergency Equipment',
];

const SUPPLIER_STATUSES: SupplierStatus[] = ['Verified', 'Active', 'Capacity Limited', 'Offline'];

export function SupplierNetworkPage() {
  const { suppliers, addSupplier, updateSupplierStatus, isCloudSynced } = useResq();

  const [filterCat, setFilterCat] = useState<'All' | SupplyCategory>('All');
  const [name, setName] = useState('');
  const [region, setRegion] = useState('Southern Harbor');
  const [dispatchHubCode, setDispatchHubCode] = useState('HUB-RS-05');
  const [leadTimeHours, setLeadTimeHours] = useState(4);
  const [reliabilityScore, setReliabilityScore] = useState(92);
  const [specialties, setSpecialties] = useState<SupplyCategory[]>(['Drinking Water']);
  const [submitting, setSubmitting] = useState(false);

  const toggleSpecialty = (cat: SupplyCategory) => {
    setSpecialties((prev) => (prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]));
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || specialties.length === 0) return;
    setSubmitting(true);
    try {
      await addSupplier({
        name,
        region,
        lat: 13.02,
        lng: 80.16,
        specialties,
        reliabilityScore,
        leadTimeHours,
        status: 'Verified',
        dispatchHubCode,
        isSimulated: !isCloudSynced,
      });
      setName('');
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = suppliers.filter(
    (sup) => filterCat === 'All' || sup.specialties.includes(filterCat)
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <form
          onSubmit={handleAdd}
          className="bg-[#0F172A] border border-slate-800 rounded-xl p-5 space-y-4 h-fit"
        >
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-slate-100">Onboard Regional Supplier</h2>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Organization Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., BayWater Relief Bottling"
                className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm text-slate-100"
              />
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
                <label className="block text-xs font-medium text-slate-300 mb-1">Dispatch Hub Code</label>
                <input
                  type="text"
                  required
                  value={dispatchHubCode}
                  onChange={(e) => setDispatchHubCode(e.target.value)}
                  className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm font-mono text-slate-100"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Lead Time (Hours)</label>
                <input
                  type="number"
                  min={1}
                  max={720}
                  value={leadTimeHours}
                  onChange={(e) => setLeadTimeHours(Number(e.target.value))}
                  className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm font-mono text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Reliability (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={reliabilityScore}
                  onChange={(e) => setReliabilityScore(Number(e.target.value))}
                  className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm font-mono text-slate-100"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Supply Specialties</label>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleSpecialty(cat)}
                    className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                      specialties.includes(cat)
                        ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-200'
                        : 'bg-[#080D1A] border-slate-700 text-slate-400'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-500 transition-colors cursor-pointer"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Register Supplier
          </button>
        </form>

        <div className="xl:col-span-2 space-y-4">
          <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-3 flex flex-wrap gap-1.5">
            {(['All', ...CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  filterCat === cat ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((sup) => (
              <div key={sup.id} className="bg-[#0F172A] border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-mono text-slate-400">{sup.dispatchHubCode} · {sup.region}</div>
                    <h3 className="text-sm font-semibold text-slate-100 mt-0.5">{sup.name}</h3>
                  </div>
                  <SeverityIndicator severity={sup.status} />
                </div>

                <div className="text-xs text-slate-300">
                  Specialties: <span className="text-slate-100">{sup.specialties.join(' · ')}</span>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                  <span>
                    Lead Time: <strong className="font-mono text-slate-200">{sup.leadTimeHours}h</strong>
                  </span>
                  <span>
                    Reliability: <strong className="font-mono text-slate-200">{sup.reliabilityScore}%</strong>
                  </span>
                </div>

                <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400">Status override:</span>
                  <select
                    value={sup.status}
                    onChange={(e) =>
                      updateSupplierStatus(sup.id, {
                        status: e.target.value as SupplierStatus,
                        reliabilityScore: sup.reliabilityScore,
                        leadTimeHours: sup.leadTimeHours,
                        specialties: sup.specialties,
                      })
                    }
                    className="rounded bg-[#080D1A] border border-slate-700 px-2.5 py-1 text-xs text-slate-100"
                  >
                    {SUPPLIER_STATUSES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
