import React from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  ShieldCheck,
} from 'lucide-react';

export function SeverityIndicator({ severity }: { severity: string }) {
  const s = severity.toLowerCase();
  if (s === 'critical' || s === 'high' || s === 'critical shortage' || s === 'blocked' || s === 'bridge damage') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-400 whitespace-nowrap">
        <AlertOctagon className="w-3.5 h-3.5 shrink-0" />
        {severity}
      </span>
    );
  }
  if (s === 'warning' || s === 'moderate' || s === 'low stock' || s === 'delayed' || s === 'flood risk' || s === 'approval required' || s === 'pending approval' || s === 'capacity limited') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-orange-400 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        {severity}
      </span>
    );
  }
  if (s === 'adequate' || s === 'verified' || s === 'delivered' || s === 'human verified' || s === 'approved' || s === 'resolved' || s === 'available') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        {severity}
      </span>
    );
  }
  if (s === 'en route' || s === 'in transit' || s === 'active' || s === 'assigned' || s === 'loading') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        {severity}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 whitespace-nowrap">
      <Info className="w-3.5 h-3.5 shrink-0" />
      {severity}
    </span>
  );
}

export function DataOriginTag({ isSimulated }: { isSimulated: boolean }) {
  return isSimulated ? (
    <span className="text-xs text-amber-300/90 whitespace-nowrap">Simulated Demo</span>
  ) : (
    <span className="inline-flex items-center gap-1 text-xs text-blue-300 whitespace-nowrap">
      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
      Operational Record
    </span>
  );
}
