import React from 'react';
import { Database, LogIn, LogOut, RotateCcw, ShieldCheck } from 'lucide-react';
import { useResq } from '../context/ResqContext';

export function SettingsPage() {
  const {
    user,
    isCloudSynced,
    cloudSeeded,
    geminiConfigured,
    signInWithGoogle,
    signOutUser,
    seedCloudWorkspace,
    resetDemoSession,
  } = useResq();

  return (
    <div className="max-w-3xl space-y-6">
      <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-100">
          Coordinator Account & Cloud Firestore Persistence
        </h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          RESQ uses Firebase Authentication (Google Sign-In) and Cloud Firestore to persist emergency incidents, supply inventory, suppliers, fleet vehicles, relief requests, route evaluations, and agent approval logs.
        </p>

        <div className="bg-[#0B1222] border border-slate-800 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-sm font-medium text-slate-100">
              {user ? `Signed in as ${user.displayName || user.email}` : 'Not signed in (Simulated Demo Session)'}
            </div>
            <div className="text-xs text-slate-400">
              {isCloudSynced
                ? `Cloud Firestore synced · ${cloudSeeded ? 'Workspace seeded' : 'Ready for seeding or direct entry'}`
                : 'Changes are stored only in local browser memory until you sign in.'}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={seedCloudWorkspace}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-500 cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5" />
                  Load Demo Dataset
                </button>
                <button
                  type="button"
                  onClick={signOutUser}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={resetDemoSession}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Demo Data
                </button>
                <button
                  type="button"
                  onClick={signInWithGoogle}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-500 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sign In with Google
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="bg-[#0F172A] border border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <h2 className="text-base font-semibold text-slate-100">
            AI Coordination & Operational Safety Guardrails
          </h2>
        </div>

        <div className="divide-y divide-slate-800 text-xs">
          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <div className="font-medium text-slate-100">Server-Side Gemini AI Multi-Agent Engine</div>
              <div className="text-slate-400">
                Managed securely on the backend via Secrets configuration.
              </div>
            </div>
            <span className={geminiConfigured ? 'text-emerald-400 font-medium' : 'text-amber-300 font-medium'}>
              {geminiConfigured ? 'Configured' : 'Check Settings > Secrets'}
            </span>
          </div>

          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <div className="font-medium text-slate-100">Human Verification Gate for Routes</div>
              <div className="text-slate-400">
                Simulated routes cannot be marked safe without coordinator verification.
              </div>
            </div>
            <span className="text-emerald-400 font-medium">Enforced</span>
          </div>

          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <div className="font-medium text-slate-100">Human Dispatch Approval</div>
              <div className="text-slate-400">
                Coordination Agent recommendations require explicit coordinator approval before dispatch.
              </div>
            </div>
            <span className="text-emerald-400 font-medium">Enforced</span>
          </div>
        </div>
      </div>
    </div>
  );
}
