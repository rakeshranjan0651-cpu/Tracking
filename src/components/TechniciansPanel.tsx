import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Edit2,
  Plus,
  Search,
  Target,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  computeRecordStatus,
  computeTechnicianPerformance,
  formatDisplayDate,
  getTodayISO,
} from '../lib/analytics';
import {
  ServiceRecord,
  TechnicianPerformance,
  TechnicianTarget,
} from '../types/service';

interface TechniciansPanelProps {
  records: ServiceRecord[];
  targets: TechnicianTarget[];
  onAddTarget: (presetName?: string) => void;
  onEditTarget: (target: TechnicianTarget) => void;
  onDeleteTarget: (targetId: string) => Promise<void>;
  onToggleSlot: (
    record: ServiceRecord,
    slot: 1 | 2,
    done: boolean,
    date: string
  ) => Promise<void>;
  onEditCustomer: (record: ServiceRecord) => void;
  onDeleteCustomer: (record: ServiceRecord) => Promise<void>;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export function TechniciansPanel({
  records,
  targets,
  onAddTarget,
  onEditTarget,
  onDeleteTarget,
  onToggleSlot,
  onEditCustomer,
  onDeleteCustomer,
}: TechniciansPanelProps) {
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTechKey, setSelectedTechKey] = useState<string | null>(null);
  const [customerTab, setCustomerTab] = useState<
    'all' | 'today' | 'pending' | 'completed'
  >('all');
  const [confirmDeleteTargetId, setConfirmDeleteTargetId] = useState<
    string | null
  >(null);
  const [confirmDeleteCustomerId, setConfirmDeleteCustomerId] = useState<
    string | null
  >(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const techList = useMemo(
    () => computeTechnicianPerformance(records, targets, selectedDate),
    [records, targets, selectedDate]
  );

  const filteredTechs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return techList;
    return techList.filter((t) =>
      `${t.technicianName} ${t.phone}`.toLowerCase().includes(q)
    );
  }, [techList, searchTerm]);

  const activeTech: TechnicianPerformance | null = useMemo(() => {
    if (filteredTechs.length === 0) return null;
    if (selectedTechKey) {
      const found = techList.find((t) => t.key === selectedTechKey);
      if (found) return found;
    }
    return filteredTechs[0];
  }, [filteredTechs, techList, selectedTechKey]);

  const activeCustomers = useMemo(() => {
    if (!activeTech) return [];
    return activeTech.customers.filter((r) => {
      const st = computeRecordStatus(r);
      const doneOnSelectedDate =
        (r.service1Done && r.service1Date === selectedDate) ||
        (r.year === '2025' && r.service2Done && r.service2Date === selectedDate);
      if (customerTab === 'today') return doneOnSelectedDate;
      if (customerTab === 'pending') return st.pendingCount > 0;
      if (customerTab === 'completed') return st.pendingCount === 0;
      return true;
    });
  }, [activeTech, customerTab, selectedDate]);

  const summaryTotals = useMemo(() => {
    let totalDoneToday = 0;
    let totalDailyTarget = 0;
    let totalAssignedLeft = 0;
    for (const t of techList) {
      totalDoneToday += t.callsDoneToday;
      totalDailyTarget += t.dailyTarget;
      totalAssignedLeft += t.callsLeftAssigned;
    }
    return {
      techCount: techList.filter((t) => t.key !== '__unassigned__').length,
      totalDoneToday,
      totalDailyTarget,
      totalAssignedLeft,
    };
  }, [techList]);

  const handleToggle = async (
    record: ServiceRecord,
    slot: 1 | 2,
    currentlyDone: boolean
  ) => {
    const k = `${record.id}-${slot}`;
    setBusyKey(k);
    try {
      await onToggleSlot(
        record,
        slot,
        !currentlyDone,
        selectedDate || getTodayISO()
      );
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-500">
              Active Technicians
            </div>
            <div className="font-display text-3xl font-bold text-slate-900 font-mono-tabular mt-1.5">
              {summaryTotals.techCount}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Tracked by name &amp; targets
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-500">
              Done on {formatDisplayDate(selectedDate)}
            </div>
            <div className="font-display text-3xl font-bold text-emerald-700 font-mono-tabular mt-1.5">
              {summaryTotals.totalDoneToday}
            </div>
            <div className="text-xs text-slate-500 font-mono-tabular mt-1">
              Daily target: {summaryTotals.totalDailyTarget}
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-500">
              Daily Target Left
            </div>
            <div className="font-display text-3xl font-bold text-amber-700 font-mono-tabular mt-1.5">
              {Math.max(
                0,
                summaryTotals.totalDailyTarget - summaryTotals.totalDoneToday
              )}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Remaining for selected date
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Target className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-500">
              Assigned Calls Left
            </div>
            <div className="font-display text-3xl font-bold text-rose-700 font-mono-tabular mt-1.5">
              {summaryTotals.totalAssignedLeft}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Pending 2025 &amp; 2026 calls
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search technician by name or phone..."
              className="w-full pl-9 pr-8 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span className="whitespace-nowrap">Call Date:</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg font-mono-tabular bg-white"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onAddTarget('')}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B1220] rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Technician Target
        </button>
      </div>

      {/* Technician Target & Call Ledger */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Technician Targets &amp; Call Progress
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any technician row to inspect customer details, modify targets, or update service calls
            </p>
          </div>
        </div>

        {filteredTechs.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-800">
              No technicians or technician targets found yet
            </p>
            <p className="text-xs text-slate-500">
              Add a technician target by name, or assign technicians to customers via Excel upload or edit modal.
            </p>
            <button
              type="button"
              onClick={() => onAddTarget('')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0B1220] rounded-lg hover:bg-slate-800"
            >
              <Plus className="w-3.5 h-3.5" />
              Add First Technician Target
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-3.5 px-4">Technician</th>
                  <th className="py-3.5 px-4">Today ({formatDisplayDate(selectedDate)})</th>
                  <th className="py-3.5 px-4">Cycle Target Meter</th>
                  <th className="py-3.5 px-4">Assigned Customer Calls</th>
                  <th className="py-3.5 px-4 text-right">Modify / Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTechs.map((t) => {
                  const isSelected = activeTech?.key === t.key;
                  const isUnassigned = t.key === '__unassigned__';
                  const dailyPct =
                    t.dailyTarget > 0
                      ? Math.min(100, Math.round((t.callsDoneToday / t.dailyTarget) * 100))
                      : 0;
                  const cyclePct =
                    t.cycleTarget > 0
                      ? Math.min(100, Math.round((t.callsDoneTotal / t.cycleTarget) * 100))
                      : 0;

                  return (
                    <tr
                      key={t.key}
                      onClick={() => setSelectedTechKey(t.key)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-sky-50/70' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-8 h-8 rounded-lg font-display font-semibold text-[11px] flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'bg-[#0B1220] text-white'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {getInitials(t.technicianName)}
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900">
                              {t.technicianName}
                            </div>
                            <div className="text-slate-500 mt-0.5 flex items-center gap-1.5">
                              <span className="font-mono-tabular">
                                {t.assignedCustomers} customers
                              </span>
                              {t.phone && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono-tabular">{t.phone}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-mono-tabular">
                        <div className="space-y-1.5 min-w-[140px]">
                          <div className="font-semibold text-emerald-700">
                            {t.callsDoneToday} done
                            {t.dailyTarget > 0 ? ` / ${t.dailyTarget} target` : ''}
                          </div>
                          {t.dailyTarget > 0 ? (
                            <>
                              <div className="h-1.5 w-32 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-emerald-600 rounded-full"
                                  style={{ width: `${dailyPct}%` }}
                                />
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {t.dailyTargetLeft} left today
                              </div>
                            </>
                          ) : (
                            <div className="text-[11px] text-slate-400">
                              No daily target set
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-mono-tabular">
                        {t.cycleTarget > 0 ? (
                          <div className="space-y-1.5 min-w-[140px]">
                            <div className="font-semibold text-slate-900">
                              {t.callsDoneTotal} / {t.cycleTarget} done
                            </div>
                            <div className="h-1.5 w-32 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-sky-600 rounded-full"
                                style={{ width: `${cyclePct}%` }}
                              />
                            </div>
                            <div
                              className={`text-[11px] ${
                                t.cycleTargetLeft > 0
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                              }`}
                            >
                              {t.cycleTargetLeft} left for target
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400">Target not set</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 font-mono-tabular">
                        <div className="font-medium text-slate-900">
                          {t.callsDoneTotal} done ·{' '}
                          <span
                            className={
                              t.callsLeftAssigned > 0
                                ? 'text-rose-700 font-semibold'
                                : 'text-emerald-700'
                            }
                          >
                            {t.callsLeftAssigned} left
                          </span>
                        </div>
                        <div className="text-slate-500 mt-0.5">
                          2025: {t.done2025}d/{t.left2025}l · 2026: {t.done2026}d/{t.left2026}l
                        </div>
                      </td>

                      <td
                        className="py-3.5 px-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {isUnassigned ? (
                          <span className="text-slate-400">System group</span>
                        ) : t.targetDoc ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditTarget(t.targetDoc!)}
                              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                              aria-label={`Modify target for ${t.technicianName}`}
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            {confirmDeleteTargetId === t.targetDoc.id ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  await onDeleteTarget(t.targetDoc!.id);
                                  setConfirmDeleteTargetId(null);
                                }}
                                className="px-2.5 py-1 text-[11px] font-medium text-white bg-rose-700 rounded-lg hover:bg-rose-800"
                              >
                                Confirm
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDeleteTargetId(t.targetDoc!.id)
                                }
                                className="p-2 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50"
                                aria-label={`Delete target for ${t.technicianName}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onAddTarget(t.technicianName)}
                            className="px-3 py-1 text-[11px] font-medium text-sky-700 border border-sky-200 bg-sky-50 rounded-lg hover:bg-sky-100"
                          >
                            Set Target
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Customer Details for Selected Technician */}
      {activeTech && (
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#0B1220] text-white font-display font-bold text-xs flex items-center justify-center shrink-0">
                {getInitials(activeTech.technicianName)}
              </div>
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  {activeTech.technicianName} · Assigned Customer Details
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 font-mono-tabular">
                  {activeTech.callsDoneTotal} calls done · {activeTech.callsLeftAssigned} calls left · {activeTech.callsDoneToday} done on {formatDisplayDate(selectedDate)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              {(
                [
                  ['all', `All (${activeTech.customers.length})`],
                  ['pending', 'Calls Left'],
                  ['today', 'Done on Date'],
                  ['completed', 'Completed'],
                ] as const
              ).map(([tabKey, label]) => (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => setCustomerTab(tabKey)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    customerTab === tabKey
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {activeCustomers.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No customer records match this filter for {activeTech.technicianName}.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-3.5 px-4">Customer Details</th>
                    <th className="py-3.5 px-4">Year</th>
                    <th className="py-3.5 px-4">1st Service</th>
                    <th className="py-3.5 px-4">2nd Service</th>
                    <th className="py-3.5 px-4">Done / Left</th>
                    <th className="py-3.5 px-4 text-right">Modify / Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeCustomers.map((r) => {
                    const st = computeRecordStatus(r);
                    const s1Busy = busyKey === `${r.id}-1`;
                    const s2Busy = busyKey === `${r.id}-2`;
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">
                            {r.customerName}
                          </div>
                          <div className="text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono-tabular">{r.customerCode}</span>
                            {r.contact && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-tabular">{r.contact}</span>
                              </>
                            )}
                            {r.unitInfo && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{r.unitInfo}</span>
                              </>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 font-mono-tabular text-slate-700">
                          {r.year}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-mono-tabular font-medium ${
                                r.service1Done
                                  ? 'text-emerald-700'
                                  : 'text-rose-700'
                              }`}
                            >
                              {r.service1Done
                                ? formatDisplayDate(r.service1Date)
                                : 'Pending'}
                            </span>
                            <button
                              type="button"
                              disabled={s1Busy}
                              onClick={() => handleToggle(r, 1, r.service1Done)}
                              className="px-2 py-0.5 text-[11px] font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                            >
                              {s1Busy ? '...' : r.service1Done ? 'Undo' : 'Done'}
                            </button>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          {r.year === '2026' ? (
                            <span className="text-slate-400">N/A (1-service)</span>
                          ) : (
                            <div className="flex items-center gap-2">
                              <span
                                className={`font-mono-tabular font-medium ${
                                  r.service2Done
                                    ? 'text-emerald-700'
                                    : 'text-rose-700'
                                }`}
                              >
                                {r.service2Done
                                  ? formatDisplayDate(r.service2Date)
                                  : 'Pending'}
                              </span>
                              <button
                                type="button"
                                disabled={s2Busy}
                                onClick={() => handleToggle(r, 2, r.service2Done)}
                                className="px-2 py-0.5 text-[11px] font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                              >
                                {s2Busy ? '...' : r.service2Done ? 'Undo' : 'Done'}
                              </button>
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 font-mono-tabular font-medium">
                          <span
                            className={
                              st.pendingCount > 0
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                            }
                          >
                            {st.completedCount}/{r.requiredServices} done ·{' '}
                            {st.pendingCount} left
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditCustomer(r)}
                              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                              aria-label={`Modify ${r.customerName}`}
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            {confirmDeleteCustomerId === r.id ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  await onDeleteCustomer(r);
                                  setConfirmDeleteCustomerId(null);
                                }}
                                className="px-2.5 py-1 text-[11px] font-medium text-white bg-rose-700 rounded-lg hover:bg-rose-800"
                              >
                                Confirm
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteCustomerId(r.id)}
                                className="p-2 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50"
                                aria-label={`Delete ${r.customerName}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
