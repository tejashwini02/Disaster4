import React, { useMemo, useState } from 'react';
import { BarChart3, Download, FileText, Loader2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useResq } from '../context/ResqContext';
import type { ExecutiveReportResult } from '../types';

const PIE_COLORS = ['#EF4444', '#F97316', '#3B82F6', '#10B981', '#A855F7', '#94A3B8'];

export function ReportsAnalyticsPage() {
  const { emergencies, supplies, reliefRequests, generateReport } = useResq();

  const [report, setReport] = useState<ExecutiveReportResult | null>(null);
  const [generating, setGenerating] = useState(false);

  const supplyChartData = useMemo(
    () =>
      supplies.map((s) => ({
        name: s.category.replace('Emergency ', ''),
        Available: s.availableQty,
        Required: s.requiredQty,
      })),
    [supplies]
  );

  const requestStatusData = useMemo(() => {
    const counts = new Map<string, number>();
    reliefRequests.forEach((r) => {
      counts.set(r.status, (counts.get(r.status) || 0) + 1);
    });
    return Array.from(counts.entries()).map(([name, value]) => ({ name, value }));
  }, [reliefRequests]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await generateReport();
      if (res) setReport(res);
    } finally {
      setGenerating(false);
    }
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      emergencies,
      supplies,
      reliefRequests,
      executiveReport: report,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `resq-operational-report-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-slate-300">
            Operational supply gap analytics, delivery throughput, and Gemini-assisted situation briefings.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export JSON
          </button>
          <button
            type="button"
            disabled={generating}
            onClick={handleGenerate}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
            Generate AI Situation Report
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-blue-400" />
            <h2 className="text-sm font-semibold text-slate-100">
              Available vs Required Supply Inventory
            </h2>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={supplyChartData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                <YAxis stroke="#94A3B8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1222',
                    borderColor: '#334155',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                />
                <Bar dataKey="Available" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Required" fill="#F97316" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-100">
            Relief Request Status Breakdown
          </h2>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={requestStatusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {requestStatusData.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1222',
                    borderColor: '#334155',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {report && (
        <div className="bg-[#0F172A] border border-blue-500/35 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-100">{report.reportTitle}</h2>
              <p className="text-xs text-amber-300 mt-0.5">{report.dataDisclaimer}</p>
            </div>
            <span className="text-xs font-mono text-slate-400">
              {new Date(report.generatedAt).toLocaleString()}
            </span>
          </div>

          <p className="text-sm text-slate-200 leading-relaxed">{report.situationOverview}</p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="bg-[#0B1222] border border-slate-800 rounded-lg p-4 space-y-2">
              <h3 className="text-xs font-semibold text-red-400">Critical Shortages</h3>
              <ul className="text-xs text-slate-300 list-disc pl-4 space-y-1">
                {report.criticalShortages.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="bg-[#0B1222] border border-slate-800 rounded-lg p-4 space-y-2">
              <h3 className="text-xs font-semibold text-orange-400">Logistics & Route Notes</h3>
              <ul className="text-xs text-slate-300 list-disc pl-4 space-y-1">
                {report.logisticsAndRouteNotes.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="bg-[#0B1222] border border-slate-800 rounded-lg p-4 space-y-2">
              <h3 className="text-xs font-semibold text-blue-400">Immediate Priorities</h3>
              <ul className="text-xs text-slate-300 list-disc pl-4 space-y-1">
                {report.immediatePriorities.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
