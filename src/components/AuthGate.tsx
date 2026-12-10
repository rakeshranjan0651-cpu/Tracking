import { CalendarCheck2, FileSpreadsheet, Layers, LogIn } from 'lucide-react';

interface AuthGateProps {
  onSignIn: () => void;
  signingIn: boolean;
  authError: string | null;
}

export function AuthGate({ onSignIn, signingIn, authError }: AuthGateProps) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <header className="border-b border-slate-200 bg-white px-8 py-4 flex items-center justify-between gap-8">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          SevaTrack 2025–26
        </span>
        <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
          Daily Excel Service Tracker
        </span>
        <button
          type="button"
          onClick={onSignIn}
          disabled={signingIn}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
        >
          <LogIn className="w-3.5 h-3.5" />
          {signingIn ? 'Signing in...' : 'Sign in with Google'}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="max-w-3xl w-full grid md:grid-cols-12 gap-8 items-stretch">
          <div className="md:col-span-7 bg-white border border-slate-200 rounded-xl p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <span>Service Cycle 2025–26</span>
                <span aria-hidden="true">·</span>
                <span>Automated Excel Reconciliation</span>
              </div>
              <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 text-balance">
                Daily service tracking across 2025 (2-service) and 2026 (1-service) schedules.
              </h1>
              <p className="text-sm leading-relaxed text-slate-600">
                Upload your daily Excel sheet once a day. SevaTrack automatically updates
                who completed which service, on what date, how many services remain out of
                2 in 2025, and exactly whose 2026 service is done or pending.
              </p>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-100">
              {authError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {authError}
                </div>
              )}
              <button
                type="button"
                onClick={onSignIn}
                disabled={signingIn}
                className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors"
              >
                <LogIn className="w-4 h-4" />
                {signingIn ? 'Connecting Google Workspace...' : 'Continue with Google to Open Dashboard'}
              </button>
              <p className="text-xs text-slate-500">
                Your 2025–26 customer records and daily Excel upload logs stay synced across sessions.
              </p>
            </div>
          </div>

          <div className="md:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                What auto-updates daily
              </div>

              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      2025 Dual-Service Split
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Tracks 1st and 2nd service separately per customer (0/2, 1/2, or 2/2 done) with completion dates.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
                    <CalendarCheck2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      2026 Single-Service Ledger
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Instantly lists who is pending vs who completed and on which exact date.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      Daily Excel Merge & Export
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Accepts .xlsx, .xls, or .csv daily feeds, merges new completions, and exports updated reports.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 text-xs text-slate-500">
              Supports both Master sheets and Daily Log Excel sheets.
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
