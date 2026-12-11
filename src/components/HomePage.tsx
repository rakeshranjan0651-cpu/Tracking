import type { User } from 'firebase/auth';
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  FileSpreadsheet,
  Layers,
  LogIn,
  LogOut,
  PencilLine,
  Target,
  Upload,
} from 'lucide-react';

interface HomePageProps {
  user: User | null;
  onSignIn: () => void;
  onSignOut?: () => void;
  onEnterWorkspace?: () => void;
  signingIn: boolean;
  authError: string | null;
}

export function HomePage({
  user,
  onSignIn,
  onSignOut,
  onEnterWorkspace,
  signingIn,
  authError,
}: HomePageProps) {
  const scrollToSignIn = () => {
    const el = document.getElementById('sign-in-access');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F5F8] text-slate-900 flex flex-col">
      {/* Top Navigation Bar — strict 3-zone contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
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
            <span className="font-display text-lg font-bold tracking-tight text-slate-900">
              SevaTrack 2025–26
            </span>
          </a>

          <nav
            aria-label="Home navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#capabilities"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#workflow"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#excel-formats"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Excel Formats
            </a>
            <a
              href="#sign-in-access"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </a>
          </nav>

          <div className="shrink-0">
            {user && onEnterWorkspace ? (
              <button
                type="button"
                onClick={onEnterWorkspace}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B1220] rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                Open Dashboard
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={scrollToSignIn}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B1220] rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Proposition + Embedded Sign-In Element */}
        <section className="max-w-[1200px] mx-auto px-6 pt-12 pb-14 lg:pt-16 lg:pb-20">
          <div className="grid lg:grid-cols-12 gap-10 items-stretch">
            {/* Left Tool Description */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-8">
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                  <span>Daily Service Operations Ledger</span>
                  <span aria-hidden="true">·</span>
                  <span>2025 Two-Service &amp; 2026 One-Service Cycles</span>
                </div>

                <h1
                  className="font-display font-bold tracking-tight text-slate-900 text-balance leading-[1.1]"
                  style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.35rem)' }}
                >
                  Daily Excel-fed tracking for every 2025 and 2026 service call.
                </h1>

                <p className="text-base leading-relaxed text-slate-600 max-w-2xl">
                  SevaTrack turns your daily Excel uploads into an automatic live
                  operations dashboard. Instantly see how many calls were finished
                  today, track 1st and 2nd service completion for 2025 customers,
                  monitor pending 2026 customers with exact completion dates, and
                  measure each technician&apos;s daily target progress.
                </p>
              </div>

              <div className="pt-6 border-t border-slate-200 grid sm:grid-cols-3 gap-6">
                <div>
                  <div className="text-xs font-medium text-slate-500">
                    2025 Schedule
                  </div>
                  <div className="font-display text-lg font-bold text-slate-900 mt-1">
                    2 Services / Client
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Separates 2/2 done, 1/2 partial (2nd due), and 0/2 pending.
                  </p>
                </div>

                <div>
                  <div className="text-xs font-medium text-slate-500">
                    2026 Schedule
                  </div>
                  <div className="font-display text-lg font-bold text-slate-900 mt-1">
                    1 Service + Date
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Pinpoints completed clients with dates and who remains pending.
                  </p>
                </div>

                <div>
                  <div className="text-xs font-medium text-slate-500">
                    Technician Targets
                  </div>
                  <div className="font-display text-lg font-bold text-slate-900 mt-1">
                    Done Today vs. Left
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Tracks daily call quotas by name alongside customer details.
                  </p>
                </div>
              </div>
            </div>

            {/* Right Sign-In Element */}
            <div
              id="sign-in-access"
              className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-8 flex flex-col justify-between gap-6"
            >
              {user && onEnterWorkspace ? (
                <>
                  <div className="space-y-4">
                    <div className="text-xs font-medium text-emerald-700">
                      Workspace Ready
                    </div>
                    <h2 className="font-display text-2xl font-bold text-slate-900">
                      You are signed in
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Signed in as{' '}
                      <span className="font-medium text-slate-900">
                        {user.displayName || user.email}
                      </span>
                      . Open your dashboard to upload today&apos;s Excel sheet,
                      check pending lists, or edit technician targets.
                    </p>
                  </div>

                  <div className="space-y-3 pt-4 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={onEnterWorkspace}
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-white bg-[#0B1220] rounded-xl hover:bg-slate-800 transition-colors"
                    >
                      Open Service Dashboard
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    {onSignOut && (
                      <button
                        type="button"
                        onClick={onSignOut}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-slate-600 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign Out
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-4">
                    <div className="text-xs font-medium text-sky-700">
                      Workspace Access
                    </div>
                    <h2 className="font-display text-2xl font-bold text-slate-900">
                      Sign in to use this tool
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Sign in with your Google account to unlock your private
                      service ledger, upload daily Excel files, and track
                      technician targets.
                    </p>

                    <ul className="space-y-2.5 pt-2 text-xs text-slate-700">
                      <li className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                        <span>
                          Auto-saves all customer rows and upload history to your
                          private cloud workspace
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                        <span>
                          Shows today&apos;s completed calls, 2025 (2x) and 2026
                          (1x) pending counts
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                        <span>
                          Full add, edit, delete, and multi-sheet Excel export
                          controls
                        </span>
                      </li>
                    </ul>
                  </div>

                  <div className="space-y-3 pt-4 border-t border-slate-100">
                    {authError && (
                      <div
                        role="alert"
                        className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700"
                      >
                        {authError}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={onSignIn}
                      disabled={signingIn}
                      className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 text-sm font-semibold text-white bg-[#0B1220] rounded-xl hover:bg-slate-800 disabled:opacity-60 transition-colors"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="w-4 h-4 shrink-0"
                        aria-hidden="true"
                      >
                        <path
                          fill="#EA4335"
                          d="M12 10.2v3.9h5.5c-.24 1.25-.96 2.31-2.04 3.02l3.3 2.56c1.92-1.77 3.04-4.38 3.04-7.48 0-.72-.06-1.41-.19-2.08H12z"
                        />
                        <path
                          fill="#4285F4"
                          d="M12 22c2.7 0 4.96-.9 6.62-2.42l-3.3-2.56c-.9.6-2.05.96-3.32.96-2.55 0-4.72-1.72-5.49-4.04H3.1v2.63C4.75 19.84 8.12 22 12 22z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M6.51 13.94A5.99 5.99 0 0 1 6.2 12c0-.68.12-1.33.31-1.94V7.43H3.1A9.97 9.97 0 0 0 2 12c0 1.61.39 3.14 1.1 4.57l3.41-2.63z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 6.02c1.47 0 2.79.51 3.83 1.5l2.87-2.87C16.95 3.02 14.69 2 12 2 8.12 2 4.75 4.16 3.1 7.43l3.41 2.63C7.28 7.74 9.45 6.02 12 6.02z"
                        />
                      </svg>
                      {signingIn
                        ? 'Signing in with Google...'
                        : 'Continue with Google'}
                      <ArrowRight className="w-4 h-4 ml-0.5" />
                    </button>
                    <p className="text-[11px] text-slate-500 text-center">
                      After signing in, the full dashboard opens immediately.
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Dark-Ink Interactive Operations Snapshot Preview */}
          <div className="mt-12 bg-[#0B1220] text-slate-100 rounded-2xl border border-slate-800 p-6 lg:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
              <div>
                <div className="text-xs font-medium text-sky-400">
                  Live Dashboard Preview
                </div>
                <h2 className="font-display text-lg font-semibold text-white mt-0.5">
                  What your workspace calculates automatically every day
                </h2>
              </div>
              <div className="text-xs text-slate-400 font-mono-tabular">
                Supports .xlsx · .xls · .csv
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6">
              <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="text-xs text-slate-400">Calls Done Today</div>
                  <div className="font-mono-tabular text-2xl font-bold text-emerald-400 mt-1">
                    14
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Logged on today&apos;s date
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="text-xs text-slate-400">2025 Services</div>
                  <div className="font-mono-tabular text-2xl font-bold text-white mt-1">
                    124 / 180
                  </div>
                  <div className="text-[11px] text-amber-400 mt-1">
                    56 remaining across 2 slots
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="text-xs text-slate-400">2026 Services</div>
                  <div className="font-mono-tabular text-2xl font-bold text-sky-400 mt-1">
                    62 / 110
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    48 pending with dates
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="text-xs text-slate-400">Tech Attainment</div>
                  <div className="font-mono-tabular text-2xl font-bold text-white mt-1">
                    87%
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    Daily target vs. left
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-2.5 pr-4 font-medium">Customer</th>
                      <th className="py-2.5 pr-4 font-medium">Cohort</th>
                      <th className="py-2.5 pr-4 font-medium">Technician</th>
                      <th className="py-2.5 pr-4 font-medium">Progress</th>
                      <th className="py-2.5 font-medium text-right">
                        Latest Date
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 text-slate-200">
                    <tr>
                      <td className="py-3 pr-4 font-medium">
                        Ramesh Auto Works
                      </td>
                      <td className="py-3 pr-4 font-mono-tabular text-slate-400">
                        2025 (2x)
                      </td>
                      <td className="py-3 pr-4">Suresh Verma</td>
                      <td className="py-3 pr-4 font-mono-tabular text-emerald-400">
                        2 / 2 Done
                      </td>
                      <td className="py-3 text-right font-mono-tabular text-slate-400">
                        10 Dec 2026
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-medium">
                        Mahavir Agro Equipments
                      </td>
                      <td className="py-3 pr-4 font-mono-tabular text-slate-400">
                        2025 (2x)
                      </td>
                      <td className="py-3 pr-4">Anil Sharma</td>
                      <td className="py-3 pr-4 font-mono-tabular text-amber-400">
                        1 / 2 Done · 2nd Pending
                      </td>
                      <td className="py-3 text-right font-mono-tabular text-slate-400">
                        14 Aug 2025
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-medium">
                        Surya Cold Logistics
                      </td>
                      <td className="py-3 pr-4 font-mono-tabular text-slate-400">
                        2026 (1x)
                      </td>
                      <td className="py-3 pr-4">Manoj Patel</td>
                      <td className="py-3 pr-4 font-mono-tabular text-sky-400">
                        1 / 1 Done
                      </td>
                      <td className="py-3 text-right font-mono-tabular text-slate-400">
                        10 Dec 2026
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-medium">
                        Kiran Precision Tools
                      </td>
                      <td className="py-3 pr-4 font-mono-tabular text-slate-400">
                        2026 (1x)
                      </td>
                      <td className="py-3 pr-4">Suresh Verma</td>
                      <td className="py-3 pr-4 font-mono-tabular text-rose-400">
                        0 / 1 Pending
                      </td>
                      <td className="py-3 text-right font-mono-tabular text-slate-500">
                        Due
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities — Asymmetric Bento Grid */}
        <section
          id="capabilities"
          className="border-t border-slate-200 bg-white py-16 lg:py-20"
        >
          <div className="max-w-[1200px] mx-auto px-6 space-y-10">
            <div className="max-w-2xl space-y-2">
              <div className="text-xs font-medium text-sky-700">
                Built for 2025–26 Service Schedules
              </div>
              <h2 className="font-display text-2xl lg:text-3xl font-bold tracking-tight text-slate-900">
                Every view answers who is done, who is due, and on what date.
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <article className="lg:col-span-7 bg-[#F8FAFC] border border-slate-200 rounded-2xl p-7 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                    <Layers className="w-4 h-4 text-sky-700" />
                    <span>01. 2025 Cohort (1st &amp; 2nd Service)</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-900">
                    Separate 1st and 2nd service tracking per customer
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Every 2025 customer has 2 scheduled service slots. Filter
                    instantly by Completed (2/2), Partial (1/2 with 2nd still
                    remaining), or Not Started (0/2), and record or toggle each
                    service date individually.
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-200 text-xs">
                  <div>
                    <div className="font-mono-tabular font-bold text-slate-900">
                      0 / 2
                    </div>
                    <div className="text-slate-500 mt-0.5">Both remaining</div>
                  </div>
                  <div>
                    <div className="font-mono-tabular font-bold text-amber-700">
                      1 / 2
                    </div>
                    <div className="text-slate-500 mt-0.5">2nd service due</div>
                  </div>
                  <div>
                    <div className="font-mono-tabular font-bold text-emerald-700">
                      2 / 2
                    </div>
                    <div className="text-slate-500 mt-0.5">Fully completed</div>
                  </div>
                </div>
              </article>

              <article className="lg:col-span-5 bg-[#F8FAFC] border border-slate-200 rounded-2xl p-7 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                    <CalendarCheck2 className="w-4 h-4 text-emerald-700" />
                    <span>02. 2026 Cohort (Single Service)</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-900">
                    Pending list &amp; exact completion dates
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    See which 2026 customers have already received their annual
                    service along with the exact service date, and isolate the
                    pending queue for tomorrow&apos;s dispatch.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-200 text-xs text-slate-600">
                  One-click slot marking automatically stamps today&apos;s or any
                  chosen service date.
                </div>
              </article>

              <article className="lg:col-span-5 bg-[#F8FAFC] border border-slate-200 rounded-2xl p-7 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                    <Target className="w-4 h-4 text-amber-700" />
                    <span>03. Technician Targets &amp; Daily Calls</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-900">
                    Calls done today vs. calls left by technician name
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Set daily call targets and full-cycle targets for every
                    technician. Click any technician row to inspect all assigned
                    customers, phone numbers, cities, and pending slots.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-200 text-xs text-slate-600">
                  Live daily call counter filters every service dated today.
                </div>
              </article>

              <article className="lg:col-span-7 bg-[#F8FAFC] border border-slate-200 rounded-2xl p-7 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                    <PencilLine className="w-4 h-4 text-slate-700" />
                    <span>04. Full Modify, Delete &amp; Multi-Sheet Export</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-900">
                    Edit any row, delete obsolete records, or export reports
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Never get locked into uploaded data. Add single customers
                    manually, update technician assignments or service dates inline,
                    bulk-delete filtered rows, or export a formatted multi-sheet
                    Excel workbook with Summary, 2025, 2026, and Technician sheets.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-200 text-xs text-slate-600 flex items-center justify-between">
                  <span>Full CRUD on customers &amp; targets</span>
                  <span className="font-mono-tabular font-medium text-slate-900">
                    4-Sheet .xlsx Export
                  </span>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* How Daily Excel Sync Works */}
        <section id="workflow" className="py-16 lg:py-20">
          <div className="max-w-[1200px] mx-auto px-6 space-y-10">
            <div className="max-w-2xl space-y-2">
              <div className="text-xs font-medium text-sky-700">
                Daily Workflow
              </div>
              <h2 className="font-display text-2xl lg:text-3xl font-bold tracking-tight text-slate-900">
                From daily Excel sheet to live pending list in three steps
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-8 border-t border-slate-200 pt-8">
              <div className="space-y-2.5">
                <div className="font-mono-tabular text-xs font-semibold text-sky-700">
                  01. Upload Daily File
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Drop your .xlsx, .xls, or .csv
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Feed your existing daily service sheet or download the ready
                  template directly inside the tool.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="font-mono-tabular text-xs font-semibold text-sky-700">
                  02. Preview Auto-Merge
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Smart column detection
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Review new customers, updated 1st/2nd service dates, and merge
                  counts before saving changes to your database.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="font-mono-tabular text-xs font-semibold text-sky-700">
                  03. Track &amp; Dispatch
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Auto-updated totals &amp; targets
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Today&apos;s completed calls, 2025/2026 pending balances, and
                  technician remaining targets recalculate immediately.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Supported Excel Formats */}
        <section
          id="excel-formats"
          className="border-t border-slate-200 bg-white py-16 lg:py-20"
        >
          <div className="max-w-[1200px] mx-auto px-6 space-y-8">
            <div className="max-w-2xl space-y-2">
              <div className="text-xs font-medium text-sky-700">
                Flexible Excel Input
              </div>
              <h2 className="font-display text-2xl lg:text-3xl font-bold tracking-tight text-slate-900">
                Works with both Master sheets and Daily Call logs
              </h2>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="border border-slate-200 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Format A: Master Wide Sheet
                  </h3>
                  <FileSpreadsheet className="w-4 h-4 text-slate-500" />
                </div>
                <p className="text-xs text-slate-600">
                  One row per customer with columns for Year, 1st Service Date,
                  2nd Service Date, and Technician.
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 pr-3 font-medium">Customer</th>
                        <th className="py-2 pr-3 font-medium">Year</th>
                        <th className="py-2 pr-3 font-medium">1st Date</th>
                        <th className="py-2 pr-3 font-medium">2nd Date</th>
                        <th className="py-2 font-medium">Technician</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono-tabular text-slate-700">
                      <tr>
                        <td className="py-2 pr-3 font-sans font-medium">
                          Ramesh Auto
                        </td>
                        <td className="py-2 pr-3">2025</td>
                        <td className="py-2 pr-3">2025-04-12</td>
                        <td className="py-2 pr-3">2025-11-19</td>
                        <td className="py-2 font-sans">Suresh</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-3 font-sans font-medium">
                          Surya Cold
                        </td>
                        <td className="py-2 pr-3">2026</td>
                        <td className="py-2 pr-3">2026-02-08</td>
                        <td className="py-2 pr-3 text-slate-400">—</td>
                        <td className="py-2 font-sans">Manoj</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="border border-slate-200 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Format B: Daily Activity Log
                  </h3>
                  <Upload className="w-4 h-4 text-slate-500" />
                </div>
                <p className="text-xs text-slate-600">
                  Append daily completed calls by specifying Service No (1 or 2)
                  and Service Date; existing records merge automatically.
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 pr-3 font-medium">Customer</th>
                        <th className="py-2 pr-3 font-medium">Year</th>
                        <th className="py-2 pr-3 font-medium">Service No</th>
                        <th className="py-2 pr-3 font-medium">Service Date</th>
                        <th className="py-2 font-medium">Technician</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono-tabular text-slate-700">
                      <tr>
                        <td className="py-2 pr-3 font-sans font-medium">
                          Mahavir Agro
                        </td>
                        <td className="py-2 pr-3">2025</td>
                        <td className="py-2 pr-3">2nd</td>
                        <td className="py-2 pr-3">2026-12-10</td>
                        <td className="py-2 font-sans">Anil</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-3 font-sans font-medium">
                          Kiran Tools
                        </td>
                        <td className="py-2 pr-3">2026</td>
                        <td className="py-2 pr-3">1st</td>
                        <td className="py-2 pr-3">2026-12-10</td>
                        <td className="py-2 font-sans">Suresh</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Conversion Band */}
        <section className="py-14 lg:py-16">
          <div className="max-w-[1200px] mx-auto px-6">
            <div className="bg-[#0B1220] text-white rounded-2xl p-8 lg:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6 border border-slate-800">
              <div className="space-y-2 max-w-xl">
                <h2 className="font-display text-2xl font-bold text-white">
                  Ready to update today&apos;s service log?
                </h2>
                <p className="text-sm text-slate-300">
                  Sign in to open the dashboard, upload your Excel sheet, or load
                  sample 2025–26 records to explore right away.
                </p>
              </div>
              {user && onEnterWorkspace ? (
                <button
                  type="button"
                  onClick={onEnterWorkspace}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-slate-900 bg-white rounded-xl hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                >
                  Open Service Dashboard
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={signingIn}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-slate-900 bg-white rounded-xl hover:bg-slate-100 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-4 h-4" />
                  {signingIn ? 'Signing in...' : 'Sign in with Google'}
                </button>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="font-medium text-slate-700">
            SevaTrack 2025–26 · Daily Service &amp; Technician Tracker
          </div>
          <div className="flex items-center gap-5">
            <a href="#capabilities" className="hover:text-slate-900">
              Capabilities
            </a>
            <a href="#workflow" className="hover:text-slate-900">
              Workflow
            </a>
            <a href="#excel-formats" className="hover:text-slate-900">
              Excel Formats
            </a>
            <a href="#sign-in-access" className="hover:text-slate-900">
              Sign In
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
