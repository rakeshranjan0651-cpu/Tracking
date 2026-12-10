import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  FileSpreadsheet,
  Layers,
  LogIn,
  Users,
} from 'lucide-react';

interface AuthGateProps {
  onSignIn: () => void;
  signingIn: boolean;
  authError: string | null;
}

export function AuthGate({ onSignIn, signingIn, authError }: AuthGateProps) {
  return (
    <div className="min-h-screen bg-[#F3F5F8] flex flex-col justify-between">
      <header className="border-b border-slate-200 bg-white px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
        <div className="flex items-center gap-2.5 shrink-0">
          <svg
            viewBox="0 0 28 28"
            className="w-7 h-7 shrink-0"
            aria-hidden="true"
          >
            <rect width="28" height="28" rx="7" fill="#0B1220" />
            <path
              d="M8 14.5L12 18.5L20 9.5"
              stroke="#38BDF8"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </svg>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            SevaTrack 2025–26
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-600">
          <span className="whitespace-nowrap shrink-0">2025 Dual Schedule</span>
          <span className="whitespace-nowrap shrink-0">2026 Single Schedule</span>
          <span className="whitespace-nowrap shrink-0">Technician Targets</span>
          <span className="whitespace-nowrap shrink-0">Daily Excel Sync</span>
        </nav>

        <button
          type="button"
          onClick={onSignIn}
          disabled={signingIn}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B1220] rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
        >
          <LogIn className="w-3.5 h-3.5" />
          {signingIn ? 'Signing in...' : 'Sign in with Google'}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-10 lg:py-16">
        <div className="max-w-5xl w-full grid lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Value Prop & Sign In */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-8 lg:p-10 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <span>Service Operations Console</span>
                <span aria-hidden="true">·</span>
                <span>Cycle 2025–2026</span>
              </div>

              <h1 className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 text-balance leading-[1.15]">
                Daily Excel-fed tracking for every 2025 and 2026 service call.
              </h1>

              <p className="text-sm leading-relaxed text-slate-600">
                Upload your daily Excel sheet to auto-update how many services are
                completed today, out of 2 services in 2025, who is pending in 2026 with
                exact dates, and each technician&apos;s daily target progress.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <Layers className="w-4 h-4 text-sky-700" />
                  <div className="text-xs font-semibold text-slate-900">
                    2025 (1st &amp; 2nd)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    0/2, 1/2, or 2/2 progress per client
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <CalendarCheck2 className="w-4 h-4 text-emerald-700" />
                  <div className="text-xs font-semibold text-slate-900">
                    2026 + Dates
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Exact done dates &amp; pending list
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <Users className="w-4 h-4 text-amber-700" />
                  <div className="text-xs font-semibold text-slate-900">
                    Tech Targets
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Calls done today vs remaining
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-slate-100">
              {authError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {authError}
                </div>
              )}
              <button
                type="button"
                onClick={onSignIn}
                disabled={signingIn}
                className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 text-sm font-semibold text-white bg-[#0B1220] rounded-xl hover:bg-slate-800 disabled:opacity-60 transition-colors"
              >
                <LogIn className="w-4 h-4" />
                {signingIn
                  ? 'Connecting Google Account...'
                  : 'Continue with Google to Open Dashboard'}
                <ArrowRight className="w-4 h-4 ml-1" />
              </button>
              <p className="text-xs text-slate-500 text-center">
                Supports .xlsx, .xls, and .csv daily uploads · Full edit &amp; delete control
              </p>
            </div>
          </div>

          {/* Right Live Preview Visual */}
          <div className="lg:col-span-6 bg-[#0B1220] text-slate-100 rounded-2xl p-8 flex flex-col justify-between gap-6 border border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <div className="text-xs font-medium text-sky-400">
                  Daily Operations Snapshot
                </div>
                <div className="font-display text-lg font-semibold text-white mt-0.5">
                  Auto-Updated from Excel Feed
                </div>
              </div>
              <FileSpreadsheet className="w-5 h-5 text-slate-400" />
            </div>

            {/* Simulated Clean Dashboard Preview */}
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Done Today</div>
                  <div className="font-mono-tabular text-xl font-bold text-emerald-400 mt-1">
                    14
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">calls logged</div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="text-[11px] text-slate-400">2025 (2x)</div>
                  <div className="font-mono-tabular text-xl font-bold text-white mt-1">
                    68%
                  </div>
                  <div className="text-[11px] text-amber-400 mt-0.5">1st &amp; 2nd split</div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="text-[11px] text-slate-400">2026 (1x)</div>
                  <div className="font-mono-tabular text-xl font-bold text-sky-400 mt-1">
                    54%
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">with dates</div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-200">
                    Technician Daily Targets
                  </span>
                  <span className="font-mono-tabular text-slate-400">
                    Done / Target
                  </span>
                </div>
                {[
                  { name: 'Suresh Verma', done: 5, target: 6, pct: 83 },
                  { name: 'Anil Sharma', done: 4, target: 5, pct: 80 },
                  { name: 'Manoj Patel', done: 5, target: 5, pct: 100 },
                ].map((row) => (
                  <div key={row.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300">{row.name}</span>
                      <span className="font-mono-tabular text-slate-200">
                        {row.done} / {row.target} · {row.target - row.done} left
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-sky-400 rounded-full"
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2.5 text-xs">
                <div className="flex items-center justify-between text-slate-400">
                  <span>Recent Auto-Merged Rows</span>
                  <span className="font-mono-tabular">Excel Feed</span>
                </div>
                <div className="flex items-center justify-between text-slate-200">
                  <span>Ramesh Auto Works · 2025</span>
                  <span className="inline-flex items-center gap-1 text-emerald-400 font-mono-tabular">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    2/2 Done
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-200">
                  <span>Mahavir Agro · 2025</span>
                  <span className="text-amber-400 font-mono-tabular">
                    1/2 Done · 2nd Pending
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-200">
                  <span>Surya Logistics · 2026</span>
                  <span className="text-sky-400 font-mono-tabular">
                    Done · 10 Dec 2026
                  </span>
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-400 pt-2 border-t border-slate-800 flex items-center justify-between">
              <span>Multi-sheet Excel Export Ready</span>
              <span className="font-mono-tabular text-slate-300">2025–2026</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
