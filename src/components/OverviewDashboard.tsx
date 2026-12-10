import { useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Database,
  Edit2,
  FileSpreadsheet,
  Plus,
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
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-2xl mx-auto my-8 space-y-5">
        <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center mx-auto">
          <FileSpreadsheet className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Ready for your 2025–26 service data
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Upload your daily Excel sheet (.xlsx, .xls, or .csv) to automatically track
            2025 dual services (1st &amp; 2nd), 2026 single-service completions, and technician targets.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('excel-feed')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Upload Daily Excel
          </button>
          <button
            type="button"
            onClick={onAddCustomer}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Customer Manually
          </button>
          <button
            type="button"
            onClick={onLoadSample}
            disabled={loadingSample}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-sky-700 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 disabled:opacity-60 transition-colors"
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

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Overall 2025–26 Services</span>
            <span className="font-mono-tabular font-medium text-slate-700">
              {stats.overallCompletionRate}%
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold text-slate-900 font-mono-tabular">
              {stats.completedServicesAll}
            </span>
            <span className="text-sm text-slate-500 font-mono-tabular">
              / {stats.totalServicesAll} done
            </span>
          </div>
          <div className="text-xs text-slate-600 flex items-center gap-2 pt-2 border-t border-slate-100">
            <span className="font-medium text-rose-700 font-mono-tabular">
              {stats.pendingServicesAll} pending
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{stats.totalCustomers} customers</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Service Calls Done Today</span>
            <CalendarDays className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold text-emerald-700 font-mono-tabular">
              {stats.todayCompletedServices}
            </span>
            <span className="text-sm text-slate-500">
              on {formatDisplayDate(todayISO)}
            </span>
          </div>
          <div className="text-xs text-slate-600 flex items-center gap-2 pt-2 border-t border-slate-100 truncate">
            <span className="font-mono-tabular">
              2025: {stats.todayCompleted2025} · 2026: {stats.todayCompleted2026}
            </span>
            {latestBatch && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{latestBatch.fileName}</span>
              </>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>2025 Cohort (2 Services)</span>
            <span className="font-mono-tabular font-medium text-slate-700">
              {pct2025}%
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold text-slate-900 font-mono-tabular">
              {stats.completedServices2025}
            </span>
            <span className="text-sm text-slate-500 font-mono-tabular">
              / {stats.totalServices2025} done
            </span>
          </div>
          <div className="text-xs text-slate-600 flex items-center gap-2 pt-2 border-t border-slate-100">
            <span className="font-medium text-amber-700 font-mono-tabular">
              {stats.pendingServices2025} pending
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{stats.customers2025} customers</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>2026 Cohort (1 Service)</span>
            <span className="font-mono-tabular font-medium text-slate-700">
              {pct2026}%
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold text-slate-900 font-mono-tabular">
              {stats.completedServices2026}
            </span>
            <span className="text-sm text-slate-500 font-mono-tabular">
              / {stats.totalServices2026} done
            </span>
          </div>
          <div className="text-xs text-slate-600 flex items-center gap-2 pt-2 border-t border-slate-100">
            <span className="font-medium text-rose-700 font-mono-tabular">
              {stats.pendingServices2026} pending
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{stats.customers2026} customers</span>
          </div>
        </div>
      </div>

      {/* Today's Completed Service Calls + Technician Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Service Calls Done Today ({formatDisplayDate(todayISO)})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {stats.todayCompletedServices} calls completed today · {stats.todayCompleted2025} from 2025 · {stats.todayCompleted2026} from 2026
              </p>
            </div>
            <span className="font-mono-tabular text-sm font-bold text-emerald-700 whitespace-nowrap shrink-0">
              {stats.todayCompletedServices} calls
            </span>
          </div>

          {stats.todayCalls.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 flex-1 flex items-center justify-center">
              No service calls marked completed on {formatDisplayDate(todayISO)} yet. Upload today&apos;s Excel feed or mark a service done.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 flex-1">
              {stats.todayCalls.map((call, idx) => {
                const fullRec = recordById.get(call.id);
                return (
                  <div
                    key={`${call.id}-${call.slot}-${idx}`}
                    className="px-6 py-3 flex items-center justify-between gap-4 text-xs hover:bg-slate-50/70"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900 truncate">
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
                          className="p-1.5 rounded text-slate-400 hover:text-slate-900 hover:bg-slate-100"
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

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Technician Target Snapshot
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Calls done vs remaining per technician
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('technicians')}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-900 whitespace-nowrap shrink-0"
            >
              Manage Targets
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {technicians.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 flex-1 flex items-center justify-center">
              No technician assignments or targets yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 flex-1">
              {technicians.slice(0, 6).map((t) => (
                <div
                  key={t.key}
                  className="px-6 py-3 flex items-center justify-between gap-4 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 truncate">
                      {t.technicianName}
                    </div>
                    <div className="text-slate-500 font-mono-tabular mt-0.5">
                      Today: {t.callsDoneToday}
                      {t.dailyTarget > 0 ? `/${t.dailyTarget}` : ''} done ·{' '}
                      {t.assignedCustomers} customers
                    </div>
                  </div>
                  <div className="text-right font-mono-tabular shrink-0">
                    <div className="font-medium text-emerald-700">
                      {t.callsDoneTotal} done
                    </div>
                    <div
                      className={
                        t.callsLeftAssigned > 0
                          ? 'text-rose-700 font-medium'
                          : 'text-slate-500'
                      }
                    >
                      {t.callsLeftAssigned} left
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 2-Column Cohort Split: 2025 (2 Services) vs 2026 (1 Service) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* LEFT: 2025 Cohort */}
        <section className="bg-white border border-slate-200 rounded-xl flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                2025 Service Schedule (2 Services: 1st &amp; 2nd)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Out of 2 scheduled services per customer — completed vs remaining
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
                  <span className="font-mono-tabular text-slate-900 font-medium">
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
                  <span className="font-mono-tabular text-slate-900 font-medium">
                    {stats.service2Done2025}/{stats.customers2025}
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-sky-700 rounded-full transition-all"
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
                className="text-left p-3 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors"
              >
                <div className="text-xs text-slate-500">Both Done (2/2)</div>
                <div className="font-display text-lg font-bold text-emerald-700 font-mono-tabular mt-0.5">
                  {stats.fullyCompletedCustomers2025}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('cohort-2025', 'partial')}
                className="text-left p-3 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors"
              >
                <div className="text-xs text-slate-500">1 Done · 1 Baki</div>
                <div className="font-display text-lg font-bold text-amber-700 font-mono-tabular mt-0.5">
                  {stats.partialCustomers2025}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('cohort-2025', 'pending')}
                className="text-left p-3 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors"
              >
                <div className="text-xs text-slate-500">0 Done · 2 Baki</div>
                <div className="font-display text-lg font-bold text-rose-700 font-mono-tabular mt-0.5">
                  {stats.notStartedCustomers2025}
                </div>
              </button>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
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
                    Only 2nd Baki ({stats.partialCustomers2025})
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
        <section className="bg-white border border-slate-200 rounded-xl flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                2026 Service Schedule (1 Service)
              </h2>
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
                <span className="font-mono-tabular font-medium text-slate-900">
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
                className="text-left p-3 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors"
              >
                <div className="text-xs text-slate-500">Pending (Bachi Hai)</div>
                <div className="font-display text-lg font-bold text-rose-700 font-mono-tabular mt-0.5">
                  {stats.pendingServices2026}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('cohort-2026', 'completed')}
                className="text-left p-3 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors"
              >
                <div className="text-xs text-slate-500">Completed (Ho Chuki Hai)</div>
                <div className="font-display text-lg font-bold text-emerald-700 font-mono-tabular mt-0.5">
                  {stats.completedServices2026}
                </div>
              </button>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-100 flex-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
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

      {/* Date-Wise Completion Activity */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Date-Wise Service Completion Log
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Exact dates on which 2025 (1st / 2nd) and 2026 services were completed
            </p>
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
                    <div className="px-6 pb-4 pt-1 bg-slate-50/70 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {day.customers.map((c, idx) => (
                        <div
                          key={`${c.id}-${c.slotLabel}-${idx}`}
                          className="bg-white border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-slate-900 truncate">
                              {c.customerName}
                            </div>
                            <div className="text-slate-500 font-mono-tabular truncate">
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
        )}
      </section>
    </div>
  );
}
