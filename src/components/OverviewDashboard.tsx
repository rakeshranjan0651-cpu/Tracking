import { useState } from 'react';
import {
  ArrowRight,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Database,
  Edit2,
  FileSpreadsheet,
  Layers,
  Plus,
  TrendingUp,
  Users,
} from 'lucide-react';
import { computeRecordStatus, formatDisplayDate, getTodayISO } from '../lib/analytics';
import {
  ActiveView,
  DashboardStats,
  ServiceRecord,
  StatusFilter,
  TechnicianPerformance,
  UploadBatch,
} from '../types/service';

interface OverviewDashboardProps {
  records: ServiceRecord[];
  stats: DashboardStats;
  batches: UploadBatch[];
  technicians: TechnicianPerformance[];
  onNavigate: (view: ActiveView, filter?: StatusFilter) => void;
  onAddCustomer: () => void;
  onEditCustomer: (record: ServiceRecord) => void;
  onLoadSample: () => Promise<void>;
  loadingSample: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export function OverviewDashboard({
  records,
  stats,
  batches,
  technicians,
  onNavigate,
  onAddCustomer,
  onEditCustomer,
  onLoadSample,
  loadingSample,
}: OverviewDashboardProps) {
  const [tab2026, setTab2026] = useState<'pending' | 'completed'>('pending');
  const [tab2025, setTab2025] = useState<'pending-all' | 'partial' | 'completed'>('pending-all');
  const [expandedDate, setExpandedDate] = useState<string | null>(
    stats.dateActivity[0]?.date ?? null
  );

  const todayISO = getTodayISO();
  const latestBatch = batches[0];

  if (records.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-10 lg:p-14 text-center max-w-2xl mx-auto my-8 space-y-6">
        <div className="w-14 h-14 rounded-2xl bg-[#0B1220] text-sky-400 flex items-center justify-center mx-auto">
          <FileSpreadsheet className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Ready for your 2025–26 service data
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
            Upload your daily Excel sheet (.xlsx, .xls, or .csv) to automatically track
            2025 dual services (1st &amp; 2nd), 2026 single-service completions with dates,
            and technician call targets.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('excel-feed')}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1220] rounded-xl hover:bg-slate-800 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Upload Daily Excel
          </button>
          <button
            type="button"
            onClick={onAddCustomer}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Customer Manually
          </button>
          <button
            type="button"
            onClick={onLoadSample}
            disabled={loadingSample}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-sky-700 bg-sky-50 border border-sky-200 rounded-xl hover:bg-sky-100 disabled:opacity-60 transition-colors"
          >
            <Database className="w-4 h-4" />
            {loadingSample ? 'Loading Sample Data...' : 'Load Sample 2025–26 Data'}
          </button>
        </div>
      </div>
    );
  }

  const records2025 = records.filter((r) => r.year === '2025');
  const filtered2025Preview = records2025
    .filter((r) => {
      const st = computeRecordStatus(r);
      if (tab2025 === 'completed') return st.statusCategory === 'completed';
      if (tab2025 === 'partial') return st.statusCategory === 'partial';
      return st.pendingCount > 0;
    })
    .slice(0, 6);

  const records2026 = records.filter((r) => r.year === '2026');
  const filtered2026Preview = records2026
    .filter((r) => (tab2026 === 'pending' ? !r.service1Done : r.service1Done))
    .slice(0, 6);

  const pct2025 =
    stats.totalServices2025 > 0
      ? Math.round((stats.completedServices2025 / stats.totalServices2025) * 100)
      : 0;
  const pct2026 =
    stats.totalServices2026 > 0
      ? Math.round((stats.completedServices2026 / stats.totalServices2026) * 100)
      : 0;
  const pct2025S1 =
    stats.customers2025 > 0
      ? Math.round((stats.service1Done2025 / stats.customers2025) * 100)
      : 0;
  const pct2025S2 =
    stats.customers2025 > 0
      ? Math.round((stats.service2Done2025 / stats.customers2025) * 100)
      : 0;

  const recordById = new Map(records.map((r) => [r.id, r]));

  // Donut Ring Geometry
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (stats.overallCompletionRate / 100) * ringCircumference;

  // Chart data (chronological last 8 dates)
  const chartDates = [...stats.dateActivity].slice(0, 8).reverse();
  const maxDayTotal = Math.max(1, ...chartDates.map((d) => d.totalCompleted));

  return (
    <div className="space-y-6">
      {/* Executive Hero Summary Banner */}
      <section className="bg-[#0B1220] text-white rounded-2xl p-6 lg:p-7 border border-slate-800 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          {/* SVG Progress Donut */}
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
              <circle
                cx="48"
                cy="48"
                r={ringRadius}
                stroke="#1E293B"
                strokeWidth="8"
                fill="none"
              />
              <circle
                cx="48"
                cy="48"
                r={ringRadius}
                stroke="#38BDF8"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                fill="none"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono-tabular text-lg font-bold text-white">
                {stats.overallCompletionRate}%
              </span>
              <span className="text-[10px] text-slate-400">Complete</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs text-sky-400 font-medium flex items-center gap-2">
              <span>2025–26 Service Overview</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-slate-300">
                {formatDisplayDate(todayISO)}
              </span>
            </div>
            <h2 className="font-display text-xl lg:text-2xl font-bold text-white text-balance">
              {stats.completedServicesAll} of {stats.totalServicesAll} services completed ·{' '}
              <span className="text-amber-400">{stats.pendingServicesAll} pending</span>
            </h2>
            <p className="text-xs text-slate-300 font-mono-tabular">
              {stats.totalCustomers} total customers ({stats.customers2025} in 2025 ·{' '}
              {stats.customers2026} in 2026)
              {latestBatch
                ? ` · Last Excel sync: ${formatDisplayDate(latestBatch.uploadDate)}`
                : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('cohort-2025', 'pending')}
            className="px-4 py-2 text-xs font-medium text-slate-200 bg-slate-800/80 border border-slate-700 rounded-xl hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            2025 Pending ({stats.pendingServices2025})
          </button>
          <button
            type="button"
            onClick={() => onNavigate('cohort-2026', 'pending')}
            className="px-4 py-2 text-xs font-medium text-slate-200 bg-slate-800/80 border border-slate-700 rounded-xl hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            2026 Pending ({stats.pendingServices2026})
          </button>
          <button
            type="button"
            onClick={() => onNavigate('excel-feed')}
            className="px-4 py-2 text-xs font-semibold text-slate-950 bg-sky-400 rounded-xl hover:bg-sky-300 transition-colors whitespace-nowrap"
          >
            Feed Daily Excel
          </button>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-500">
                Service Calls Done Today
              </div>
              <div className="font-display text-3xl font-bold text-emerald-700 font-mono-tabular mt-1.5">
                {stats.todayCompletedServices}
              </div>
            </div>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <CalendarDays className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xs text-slate-600 font-mono-tabular pt-3 border-t border-slate-100 flex items-center justify-between">
            <span>2025: {stats.todayCompleted2025}</span>
            <span>2026: {stats.todayCompleted2026}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-500">
                2025 Cohort (2 Services)
              </div>
              <div className="flex items-baseline gap-1.5 mt-1.5">
                <span className="font-display text-3xl font-bold text-slate-900 font-mono-tabular">
                  {stats.completedServices2025}
                </span>
                <span className="text-xs text-slate-500 font-mono-tabular">
                  / {stats.totalServices2025}
                </span>
              </div>
            </div>
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="space-y-2 pt-3 border-t border-slate-100">
            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-600 rounded-full"
                style={{ width: `${pct2025}%` }}
              />
            </div>
            <div className="text-xs flex items-center justify-between font-mono-tabular">
              <span className="text-amber-700 font-medium">
                {stats.pendingServices2025} pending
              </span>
              <span className="text-slate-500">{pct2025}%</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-500">
                2026 Cohort (1 Service)
              </div>
              <div className="flex items-baseline gap-1.5 mt-1.5">
                <span className="font-display text-3xl font-bold text-slate-900 font-mono-tabular">
                  {stats.completedServices2026}
                </span>
                <span className="text-xs text-slate-500 font-mono-tabular">
                  / {stats.totalServices2026}
                </span>
              </div>
            </div>
            <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <CalendarCheck2 className="w-4 h-4" />
            </div>
          </div>
          <div className="space-y-2 pt-3 border-t border-slate-100">
            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full"
                style={{ width: `${pct2026}%` }}
              />
            </div>
            <div className="text-xs flex items-center justify-between font-mono-tabular">
              <span className="text-rose-700 font-medium">
                {stats.pendingServices2026} pending
              </span>
              <span className="text-slate-500">{pct2026}%</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-500">
                Active Technicians
              </div>
              <div className="font-display text-3xl font-bold text-slate-900 font-mono-tabular mt-1.5">
                {technicians.filter((t) => t.key !== '__unassigned__').length}
              </div>
            </div>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-mono-tabular">
              {stats.pendingServicesAll} total calls left
            </span>
            <button
              type="button"
              onClick={() => onNavigate('technicians')}
              className="font-medium text-sky-700 hover:text-sky-900"
            >
              Targets →
            </button>
          </div>
        </div>
      </div>

      {/* Today's Completed Calls + Technician Target Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Service Calls Done Today ({formatDisplayDate(todayISO)})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {stats.todayCompletedServices} calls completed today · Click edit to modify any customer
              </p>
            </div>
            <span className="font-mono-tabular text-sm font-bold text-emerald-700 whitespace-nowrap shrink-0">
              {stats.todayCompletedServices} done
            </span>
          </div>

          {stats.todayCalls.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500 flex-1 flex flex-col items-center justify-center gap-2">
              <CheckCircle2 className="w-6 h-6 text-slate-300" />
              <span>
                No service calls logged for {formatDisplayDate(todayISO)} yet. Upload today&apos;s Excel feed or mark a service done.
              </span>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 flex-1">
              {stats.todayCalls.map((call, idx) => {
                const fullRec = recordById.get(call.id);
                return (
                  <div
                    key={`${call.id}-${call.slot}-${idx}`}
                    className="px-6 py-3.5 flex items-center justify-between gap-4 text-xs hover:bg-slate-50/80 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center font-mono-tabular font-semibold text-[11px] shrink-0">
                        {call.year.slice(-2)}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">
                          {call.customerName}
                        </div>
                        <div className="text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono-tabular">{call.customerCode}</span>
                          {call.contact && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-tabular">{call.contact}</span>
                            </>
                          )}
                          {call.unitInfo && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{call.unitInfo}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div className="font-medium text-emerald-700">
                          {call.slotLabel}
                        </div>
                        <div className="text-slate-500 mt-0.5">
                          {call.technicianName || 'Unassigned'}
                        </div>
                      </div>
                      {fullRec && (
                        <button
                          type="button"
                          onClick={() => onEditCustomer(fullRec)}
                          className="p-2 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                          aria-label={`Modify ${call.customerName}`}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Technician Target Progress
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Daily &amp; total calls done vs remaining
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('technicians')}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-900 whitespace-nowrap shrink-0"
            >
              Open All
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {technicians.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 flex-1 flex items-center justify-center">
              No technician assignments or targets yet.
            </div>
          ) : (
            <div className="p-5 space-y-4 flex-1">
              {technicians.slice(0, 5).map((t) => {
                const targetDenom =
                  t.cycleTarget > 0 ? t.cycleTarget : t.assignedCallsTotal;
                const pct =
                  targetDenom > 0
                    ? Math.min(100, Math.round((t.callsDoneTotal / targetDenom) * 100))
                    : 0;
                return (
                  <div key={t.key} className="space-y-2">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 font-display font-semibold text-[11px] flex items-center justify-center shrink-0">
                          {getInitials(t.technicianName)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate">
                            {t.technicianName}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono-tabular">
                            Today: {t.callsDoneToday}
                            {t.dailyTarget > 0 ? `/${t.dailyTarget}` : ''} done
                          </div>
                        </div>
                      </div>
                      <div className="text-right font-mono-tabular shrink-0">
                        <div className="font-semibold text-slate-900">
                          {t.callsDoneTotal} done ·{' '}
                          <span
                            className={
                              t.callsLeftAssigned > 0
                                ? 'text-rose-700'
                                : 'text-emerald-700'
                            }
                          >
                            {t.callsLeftAssigned} left
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {t.cycleTarget > 0
                            ? `Target ${t.cycleTarget}`
                            : `${t.assignedCustomers} customers`}
                        </div>
                      </div>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0B1220] rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* 2-Column Cohort Split: 2025 (2 Services) vs 2026 (1 Service) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* LEFT: 2025 Cohort */}
        <section className="bg-white border border-slate-200 rounded-2xl flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                2025 Schedule · 2 Services (1st &amp; 2nd)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Out of 2 services per customer — completed vs remaining
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('cohort-2025', 'all')}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-900 whitespace-nowrap shrink-0"
            >
              Open 2025 Sheet
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-6 space-y-5 flex-1 flex flex-col justify-between">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">1st Service</span>
                  <span className="font-mono-tabular text-slate-900 font-semibold">
                    {stats.service1Done2025}/{stats.customers2025}
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all"
                    style={{ width: `${pct2025S1}%` }}
                  />
                </div>
                <div className="text-xs text-slate-500 font-mono-tabular">
                  {stats.customers2025 - stats.service1Done2025} pending
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">2nd Service</span>
                  <span className="font-mono-tabular text-slate-900 font-semibold">
                    {stats.service2Done2025}/{stats.customers2025}
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-sky-600 rounded-full transition-all"
                    style={{ width: `${pct2025S2}%` }}
                  />
                </div>
                <div className="text-xs text-slate-500 font-mono-tabular">
                  {stats.customers2025 - stats.service2Done2025} pending
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onNavigate('cohort-2025', 'completed')}
                className="text-left p-3 rounded-xl bg-emerald-50/50 border border-emerald-200/70 hover:bg-emerald-50 transition-colors"
              >
                <div className="text-xs text-slate-600">Both Done (2/2)</div>
                <div className="font-display text-xl font-bold text-emerald-700 font-mono-tabular mt-0.5">
                  {stats.fullyCompletedCustomers2025}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('cohort-2025', 'partial')}
                className="text-left p-3 rounded-xl bg-amber-50/50 border border-amber-200/70 hover:bg-amber-50 transition-colors"
              >
                <div className="text-xs text-slate-600">1 Done · 1 Left</div>
                <div className="font-display text-xl font-bold text-amber-700 font-mono-tabular mt-0.5">
                  {stats.partialCustomers2025}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('cohort-2025', 'pending')}
                className="text-left p-3 rounded-xl bg-rose-50/50 border border-rose-200/70 hover:bg-rose-50 transition-colors"
              >
                <div className="text-xs text-slate-600">0 Done · 2 Left</div>
                <div className="font-display text-xl font-bold text-rose-700 font-mono-tabular mt-0.5">
                  {stats.notStartedCustomers2025}
                </div>
              </button>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
                <button
                  type="button"
                  onClick={() => setTab2025('pending-all')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    tab2025 === 'pending-all'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pending ({stats.partialCustomers2025 + stats.notStartedCustomers2025})
                </button>
                <button
                  type="button"
                  onClick={() => setTab2025('partial')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    tab2025 === 'partial'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Only 2nd Left ({stats.partialCustomers2025})
                </button>
                <button
                  type="button"
                  onClick={() => setTab2025('completed')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    tab2025 === 'completed'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  2/2 Done ({stats.fullyCompletedCustomers2025})
                </button>
              </div>

              {filtered2025Preview.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500">
                  No 2025 customers in this category.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filtered2025Preview.map((r) => {
                    const st = computeRecordStatus(r);
                    return (
                      <div
                        key={r.id}
                        className="py-2.5 flex items-center justify-between gap-4 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900 truncate">
                            {r.customerName}
                          </div>
                          <div className="text-slate-500 flex items-center gap-1.5 mt-0.5 truncate">
                            <span className="font-mono-tabular">{r.customerCode}</span>
                            {r.technicianName && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">{r.technicianName}</span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div
                            className={`font-medium font-mono-tabular ${
                              st.statusCategory === 'completed'
                                ? 'text-emerald-700'
                                : st.statusCategory === 'partial'
                                  ? 'text-amber-700'
                                  : 'text-rose-700'
                            }`}
                          >
                            {st.completedCount}/2 Done · {st.pendingCount} Left
                          </div>
                          <div className="text-slate-500 font-mono-tabular mt-0.5">
                            {st.latestServiceDate
                              ? `Last: ${formatDisplayDate(st.latestServiceDate)}`
                              : 'Not started'}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* RIGHT: 2026 Cohort */}
        <section className="bg-white border border-slate-200 rounded-2xl flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                2026 Schedule · 1 Service
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Who is pending vs who completed and on which date
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('cohort-2026', 'all')}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-900 whitespace-nowrap shrink-0"
            >
              Open 2026 Sheet
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-6 space-y-5 flex-1 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">
                  2026 Completion Progress
                </span>
                <span className="font-mono-tabular font-semibold text-slate-900">
                  {stats.completedServices2026} Done / {stats.pendingServices2026} Pending ({pct2026}%)
                </span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full transition-all"
                  style={{ width: `${pct2026}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onNavigate('cohort-2026', 'pending')}
                className="text-left p-3 rounded-xl bg-rose-50/50 border border-rose-200/70 hover:bg-rose-50 transition-colors"
              >
                <div className="text-xs text-slate-600">Pending (Bachi Hai)</div>
                <div className="font-display text-xl font-bold text-rose-700 font-mono-tabular mt-0.5">
                  {stats.pendingServices2026}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('cohort-2026', 'completed')}
                className="text-left p-3 rounded-xl bg-emerald-50/50 border border-emerald-200/70 hover:bg-emerald-50 transition-colors"
              >
                <div className="text-xs text-slate-600">Completed (Ho Chuki Hai)</div>
                <div className="font-display text-xl font-bold text-emerald-700 font-mono-tabular mt-0.5">
                  {stats.completedServices2026}
                </div>
              </button>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-100 flex-1">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
                <button
                  type="button"
                  onClick={() => setTab2026('pending')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    tab2026 === 'pending'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pending List ({stats.pendingServices2026})
                </button>
                <button
                  type="button"
                  onClick={() => setTab2026('completed')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    tab2026 === 'completed'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Completed + Dates ({stats.completedServices2026})
                </button>
              </div>

              {filtered2026Preview.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500">
                  {tab2026 === 'pending'
                    ? 'All 2026 services are completed.'
                    : 'No 2026 services marked completed yet.'}
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filtered2026Preview.map((r) => (
                    <div
                      key={r.id}
                      className="py-2.5 flex items-center justify-between gap-4 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-slate-900 truncate">
                          {r.customerName}
                        </div>
                        <div className="text-slate-500 flex items-center gap-1.5 mt-0.5 truncate">
                          <span className="font-mono-tabular">{r.customerCode}</span>
                          {r.technicianName && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{r.technicianName}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        {r.service1Done ? (
                          <div className="inline-flex items-center gap-1 font-medium text-emerald-700 font-mono-tabular">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {formatDisplayDate(r.service1Date)}
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1 font-medium text-rose-700">
                            <Clock className="w-3.5 h-3.5" />
                            Pending
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Date-Wise Completion Activity + Visual Bar Chart */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <TrendingUp className="w-4 h-4 text-slate-500" />
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Date-Wise Service Completion Log
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Daily completion trend &amp; exact customer list per date
              </p>
            </div>
          </div>
          <span className="text-xs text-slate-500 font-mono-tabular">
            {stats.dateActivity.length} active dates
          </span>
        </div>

        {stats.dateActivity.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No completed service dates recorded yet. Upload an Excel sheet or mark services done.
          </div>
        ) : (
          <>
            {/* Compact Bar Visualization */}
            {chartDates.length > 0 && (
              <div className="px-6 py-5 border-b border-slate-100 bg-slate-50/40">
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-3 items-end h-28">
                  {chartDates.map((d) => {
                    const hPct = Math.max(
                      12,
                      Math.round((d.totalCompleted / maxDayTotal) * 100)
                    );
                    const isSelected = expandedDate === d.date;
                    return (
                      <button
                        key={d.date}
                        type="button"
                        onClick={() => setExpandedDate(d.date)}
                        className="flex flex-col items-center gap-1.5 h-full justify-end group"
                      >
                        <span className="font-mono-tabular text-[11px] font-semibold text-slate-700">
                          {d.totalCompleted}
                        </span>
                        <div className="w-full max-w-[36px] flex-1 flex items-end">
                          <div
                            className={`w-full rounded-t-md transition-colors ${
                              isSelected
                                ? 'bg-sky-600'
                                : 'bg-slate-300 group-hover:bg-slate-400'
                            }`}
                            style={{ height: `${hPct}%` }}
                          />
                        </div>
                        <span className="font-mono-tabular text-[10px] text-slate-500 whitespace-nowrap">
                          {d.date.slice(5)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="divide-y divide-slate-100">
              {stats.dateActivity.slice(0, 10).map((day) => {
                const isOpen = expandedDate === day.date;
                return (
                  <div key={day.date}>
                    <button
                      type="button"
                      onClick={() => setExpandedDate(isOpen ? null : day.date)}
                      className="w-full px-6 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <span className="font-mono-tabular text-sm font-semibold text-slate-900 whitespace-nowrap">
                          {formatDisplayDate(day.date)}
                        </span>
                        <span className="text-xs text-slate-500 truncate">
                          {day.date === todayISO ? 'Today · ' : ''}
                          2025 1st: {day.count2025S1} · 2025 2nd: {day.count2025S2} · 2026: {day.count2026S1}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono-tabular text-xs font-semibold text-emerald-700">
                          {day.totalCompleted} completed
                        </span>
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                    </button>

                    {isOpen && (
                      <div className="px-6 pb-4 pt-1 bg-slate-50/70 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {day.customers.map((c, idx) => (
                          <div
                            key={`${c.id}-${c.slotLabel}-${idx}`}
                            className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-medium text-slate-900 truncate">
                                {c.customerName}
                              </div>
                              <div className="text-slate-500 font-mono-tabular truncate mt-0.5">
                                {c.customerCode}
                                {c.technicianName ? ` · ${c.technicianName}` : ''}
                              </div>
                            </div>
                            <span className="text-slate-600 font-medium whitespace-nowrap shrink-0">
                              {c.slotLabel}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
