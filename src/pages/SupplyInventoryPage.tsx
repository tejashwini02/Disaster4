import React, { useState } from 'react';
import { Box, Loader2, Plus, Trash2 } from 'lucide-react';
import { useResq } from '../context/ResqContext';
import type { SupplyCategory } from '../types';
import { SeverityIndicator } from '../components/StatusText';

const CATEGORIES: SupplyCategory[] = [
  'Food Packets',
  'Drinking Water',
  'First-Aid Kits',
  'Medicines',
  'Blankets',
  'Emergency Equipment',
];

export function SupplyInventoryPage() {
  const { supplies, suppliers, addSupply, updateSupplyQty, deleteSupply, isCloudSynced } = useResq();

  const [categoryFilter, setCategoryFilter] = useState<'All' | SupplyCategory>('All');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<SupplyCategory>('Drinking Water');
  const [unit, setUnit] = useState('units');
  const [availableQty, setAvailableQty] = useState(500);
  const [requiredQty, setRequiredQty] = useState(1000);
  const [warehouseName, setWarehouseName] = useState('Central Depot Alpha');
  const [region, setRegion] = useState('Central Logistics Ring');
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id || 'sup-aqua-south');
  const [submitting, setSubmitting] = useState(false);

  const [draftQty, setDraftQty] = useState<Record<string, { avail: number; req: number }>>({});

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return;
    setSubmitting(true);
    try {
      const sup = suppliers.find((s) => s.id === supplierId);
      await addSupply({
        name,
        category,
        unit,
        availableQty,
        requiredQty,
        warehouseName,
        region,
        lat: sup?.lat ?? 13.055,
        lng: sup?.lng ?? 80.195,
        supplierId: sup?.id || 'sup-manual',
        supplierName: sup?.name || 'Regional Depot Reserve',
        stockStatus: 'Adequate',
        isSimulated: !isCloudSynced,
      });
      setName('');
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = supplies.filter((s) => categoryFilter === 'All' || s.category === categoryFilter);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <form
          onSubmit={handleAdd}
          className="bg-[#0F172A] border border-slate-800 rounded-xl p-5 space-y-4 h-fit"
        >
          <div className="flex items-center gap-2">
            <Box className="w-4 h-4 text-blue-400" />
            <h2 className="text-sm font-semibold text-slate-100">Add Inventory Stock</h2>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Item Description</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Oral Rehydration Sachets"
                className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm text-slate-100"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SupplyCategory)}
                  className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm text-slate-100"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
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
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Available Qty</label>
                <input
                  type="number"
                  min={0}
                  value={availableQty}
                  onChange={(e) => setAvailableQty(Number(e.target.value))}
                  className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm font-mono text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Required Qty</label>
                <input
                  type="number"
                  min={0}
                  value={requiredQty}
                  onChange={(e) => setRequiredQty(Number(e.target.value))}
                  className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm font-mono text-slate-100"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Warehouse Location</label>
              <input
                type="text"
                required
                value={warehouseName}
                onChange={(e) => setWarehouseName(e.target.value)}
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
                <label className="block text-xs font-medium text-slate-300 mb-1">Primary Supplier</label>
                <select
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm text-slate-100"
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Add Inventory Record
          </button>
        </form>

        <div className="xl:col-span-2 space-y-4">
          <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-3 flex flex-wrap gap-1.5">
            {(['All', ...CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="bg-[#0F172A] border border-slate-800 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0B1222] text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3 font-medium">Supply & Warehouse</th>
                  <th className="px-4 py-3 font-medium">Supplier</th>
                  <th className="px-4 py-3 font-medium">Available</th>
                  <th className="px-4 py-3 font-medium">Required</th>
                  <th className="px-4 py-3 font-medium">Stock Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filtered.map((item) => {
                  const d = draftQty[item.id] ?? { avail: item.availableQty, req: item.requiredQty };
                  const changed = d.avail !== item.availableQty || d.req !== item.requiredQty;
                  return (
                    <tr key={item.id} className="hover:bg-slate-800/30">
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-100">{item.name}</div>
                        <div className="text-slate-400">{item.category} · {item.warehouseName}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-300">{item.supplierName}</td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min={0}
                          value={d.avail}
                          onChange={(e) =>
                            setDraftQty((prev) => ({
                              ...prev,
                              [item.id]: { ...d, avail: Number(e.target.value) },
                            }))
                          }
                          className="w-24 rounded bg-[#080D1A] border border-slate-700 px-2 py-1 font-mono tabular-nums text-slate-100"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min={0}
                          value={d.req}
                          onChange={(e) =>
                            setDraftQty((prev) => ({
                              ...prev,
                              [item.id]: { ...d, req: Number(e.target.value) },
                            }))
                          }
                          className="w-24 rounded bg-[#080D1A] border border-slate-700 px-2 py-1 font-mono tabular-nums text-slate-100"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <SeverityIndicator severity={item.stockStatus} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {changed && (
                            <button
                              type="button"
                              onClick={() => updateSupplyQty(item.id, d.avail, d.req)}
                              className="px-2.5 py-1 text-xs font-medium rounded bg-blue-600 text-white hover:bg-blue-500 cursor-pointer"
                            >
                              Save
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteSupply(item.id)}
                            className="p-1.5 rounded text-red-400 hover:bg-red-950/50 cursor-pointer"
                            aria-label={`Delete ${item.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
