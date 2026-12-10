import React, { useState } from 'react';
import { Flame, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { useResq } from '../context/ResqContext';
import type { DisasterType, Emergency, EmergencySeverity, EmergencyStatus, SupplyCategory } from '../types';
import { DataOriginTag, SeverityIndicator } from '../components/StatusText';

const DISASTER_TYPES: DisasterType[] = [
  'Flood',
  'Cyclone',
  'Earthquake',
  'Landslide',
  'Wildfire',
  'Supply Disruption',
];

const SEVERITIES: EmergencySeverity[] = ['Critical', 'High', 'Moderate', 'Low'];
const STATUSES: EmergencyStatus[] = ['Active', 'Contained', 'Monitoring', 'Resolved'];
const SUPPLY_CATEGORIES: SupplyCategory[] = [
  'Food Packets',
  'Drinking Water',
  'First-Aid Kits',
  'Medicines',
  'Blankets',
  'Emergency Equipment',
];

const REGION_PRESETS: Record<string, { lat: number; lng: number }> = {
  'Coastal Delta': { lat: 13.0827, lng: 80.2707 },
  'Southern Harbor': { lat: 12.9141, lng: 80.1512 },
  'Highland Corridor': { lat: 13.2104, lng: 79.9082 },
  'Northern Basin': { lat: 13.3412, lng: 80.1856 },
  'Central Logistics Ring': { lat: 13.055, lng: 80.195 },
};

export function EmergencyManagementPage() {
  const { emergencies, addEmergency, updateEmergencyStatus, deleteEmergency, isCloudSynced } = useResq();

  const [filterStatus, setFilterStatus] = useState<'All' | EmergencyStatus>('All');
  const [search, setSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [title, setTitle] = useState('');
  const [disasterType, setDisasterType] = useState<DisasterType>('Flood');
  const [region, setRegion] = useState('Coastal Delta');
  const [locationName, setLocationName] = useState('');
  const [lat, setLat] = useState(13.0827);
  const [lng, setLng] = useState(80.2707);
  const [affectedPeople, setAffectedPeople] = useState(1500);
  const [severity, setSeverity] = useState<EmergencySeverity>('High');
  const [requiredSupplies, setRequiredSupplies] = useState<SupplyCategory[]>(['Drinking Water', 'Food Packets']);
  const [notes, setNotes] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState<EmergencyStatus>('Active');
  const [editSeverity, setEditSeverity] = useState<EmergencySeverity>('High');
  const [editAffected, setEditAffected] = useState(0);
  const [editNotes, setEditNotes] = useState('');

  const handleRegionChange = (nextRegion: string) => {
    setRegion(nextRegion);
    const coords = REGION_PRESETS[nextRegion];
    if (coords) {
      setLat(coords.lat);
      setLng(coords.lng);
    }
  };

  const toggleSupply = (cat: SupplyCategory) => {
    setRequiredSupplies((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (title.trim().length < 3) {
      setFormError('Emergency title must be at least 3 characters.');
      return;
    }
    if (locationName.trim().length < 2) {
      setFormError('Please specify the affected location name.');
      return;
    }
    if (Number.isNaN(lat) || lat < -90 || lat > 90 || Number.isNaN(lng) || lng < -180 || lng > 180) {
      setFormError('Latitude must be between -90 and 90, and longitude between -180 and 180.');
      return;
    }
    if (requiredSupplies.length === 0) {
      setFormError('Select at least one required supply category.');
      return;
    }

    setSubmitting(true);
    try {
      await addEmergency({
        title,
        disasterType,
        region,
        locationName,
        lat,
        lng,
        affectedPeople: Math.max(0, affectedPeople),
        severity,
        status: 'Active',
        requiredSupplies,
        notes,
        isSimulated: !isCloudSynced,
      });
      setTitle('');
      setLocationName('');
      setNotes('');
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (em: Emergency) => {
    setEditingId(em.id);
    setEditStatus(em.status);
    setEditSeverity(em.severity);
    setEditAffected(em.affectedPeople);
    setEditNotes(em.notes);
  };

  const saveEdit = async (em: Emergency) => {
    await updateEmergencyStatus(em.id, {
      status: editStatus,
      severity: editSeverity,
      affectedPeople: editAffected,
      requiredSupplies: em.requiredSupplies,
      notes: editNotes,
    });
    setEditingId(null);
  };

  const filtered = emergencies.filter((em) => {
    const matchesStatus = filterStatus === 'All' || em.status === filterStatus;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      em.title.toLowerCase().includes(q) ||
      em.region.toLowerCase().includes(q) ||
      em.locationName.toLowerCase().includes(q) ||
      em.disasterType.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Register New Emergency Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-[#0F172A] border border-slate-800 rounded-xl p-5 space-y-4 h-fit"
        >
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-red-400" />
            <h2 className="text-sm font-semibold text-slate-100">Register New Emergency</h2>
          </div>

          {formError && (
            <div className="rounded-lg bg-red-950/60 border border-red-500/40 px-3 py-2 text-xs text-red-200">
              {formError}
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Incident Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., East Estuary River Breach"
                className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Disaster Type</label>
                <select
                  value={disasterType}
                  onChange={(e) => setDisasterType(e.target.value as DisasterType)}
                  className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                >
                  {DISASTER_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Severity</label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as EmergencySeverity)}
                  className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                >
                  {SEVERITIES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Region</label>
                <select
                  value={region}
                  onChange={(e) => handleRegionChange(e.target.value)}
                  className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                >
                  {Object.keys(REGION_PRESETS).map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Affected People</label>
                <input
                  type="number"
                  min={0}
                  value={affectedPeople}
                  onChange={(e) => setAffectedPeople(Number(e.target.value))}
                  className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm font-mono text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Affected Location / Camp</label>
              <input
                type="text"
                required
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="e.g., Ward 7 Relief Shelter"
                className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Latitude</label>
                <input
                  type="number"
                  step="0.0001"
                  value={lat}
                  onChange={(e) => setLat(Number(e.target.value))}
                  className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-xs font-mono text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Longitude</label>
                <input
                  type="number"
                  step="0.0001"
                  value={lng}
                  onChange={(e) => setLng(Number(e.target.value))}
                  className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-xs font-mono text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Required Supplies</label>
              <div className="flex flex-wrap gap-1.5">
                {SUPPLY_CATEGORIES.map((cat) => {
                  const selected = requiredSupplies.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleSupply(cat)}
                      className={`px-2.5 py-1 text-xs rounded-md border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-blue-600/20 border-blue-500/50 text-blue-200'
                          : 'bg-[#080D1A] border-slate-700 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Field Notes</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Access constraints, shelter status, medical urgency..."
                className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-red-600 text-white hover:bg-red-500 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Register Emergency
          </button>
        </form>

        {/* Active Emergencies List */}
        <div className="xl:col-span-2 space-y-4">
          <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search emergencies by title, region, or disaster type..."
              className="flex-1 min-w-[220px] rounded-lg bg-[#080D1A] border border-slate-700 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />
            <div className="flex items-center gap-1 p-1 bg-[#080D1A] rounded-lg border border-slate-800 overflow-x-auto">
              {(['All', ...STATUSES] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilterStatus(st)}
                  className={`px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                    filterStatus === st
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filtered.map((em) => (
              <div
                key={em.id}
                className="bg-[#0F172A] border border-slate-800 rounded-xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <SeverityIndicator severity={em.severity} />
                      <span aria-hidden="true">·</span>
                      <span>{em.disasterType}</span>
                      <span aria-hidden="true">·</span>
                      <SeverityIndicator severity={em.status} />
                      <span aria-hidden="true">·</span>
                      <DataOriginTag isSimulated={em.isSimulated} />
                    </div>
                    <h3 className="text-base font-semibold text-slate-100">{em.title}</h3>
                    <div className="text-xs text-slate-400">
                      {em.locationName} ({em.region}) · Coords{' '}
                      <span className="font-mono tabular-nums">
                        {em.lat.toFixed(4)}, {em.lng.toFixed(4)}
                      </span>{' '}
                      · Affected:{' '}
                      <span className="font-mono tabular-nums text-slate-200">
                        {em.affectedPeople.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => (editingId === em.id ? setEditingId(null) : startEdit(em))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-300 hover:bg-slate-800 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Update
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteEmergency(em.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-red-500/30 text-red-400 hover:bg-red-950/50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{em.notes || 'No field notes recorded.'}</p>

                <div className="text-xs text-slate-400">
                  Required supplies: <span className="text-slate-200">{em.requiredSupplies.join(' · ')}</span>
                </div>

                {editingId === em.id && (
                  <div className="pt-3 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Status</label>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as EmergencyStatus)}
                        className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Severity</label>
                      <select
                        value={editSeverity}
                        onChange={(e) => setEditSeverity(e.target.value as EmergencySeverity)}
                        className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100"
                      >
                        {SEVERITIES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Affected People</label>
                      <input
                        type="number"
                        min={0}
                        value={editAffected}
                        onChange={(e) => setEditAffected(Number(e.target.value))}
                        className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-2.5 py-1.5 text-xs font-mono text-slate-100"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] text-slate-400 mb-1">Update Notes</label>
                      <input
                        type="text"
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        className="w-full rounded-lg bg-[#080D1A] border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100"
                      />
                    </div>
                    <div className="sm:col-span-3 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1.5 text-xs rounded-md border border-slate-700 text-slate-300 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEdit(em)}
                        className="px-3 py-1.5 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-500 cursor-pointer"
                      >
                        Save Changes
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {filtered.length === 0 && (
              <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-8 text-center text-sm text-slate-400">
                No emergencies match your current filter.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
