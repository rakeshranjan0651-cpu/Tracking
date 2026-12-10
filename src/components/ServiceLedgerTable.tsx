import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Edit2,
  Plus,
  Search,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { computeRecordStatus, formatDisplayDate, getTodayISO } from '../lib/analytics';
import { ServiceRecord, ServiceYear, StatusFilter } from '../types/service';

interface ServiceLedgerTableProps {
  year: ServiceYear;
  records: ServiceRecord[];
  statusFilter: StatusFilter;
  onStatusFilterChange: (f: StatusFilter) => void;
  onToggleSlot: (
    record: ServiceRecord,
    slot: 1 | 2,
    done: boolean,
    date: string
  ) => Promise<void>;
  onEdit: (record: ServiceRecord) => void;
  onDelete: (record: ServiceRecord) => Promise<void>;
  onBulkDelete: (records: ServiceRecord[]) => Promise<void>;
  onAddNew: (year: ServiceYear) => void;
}

export function ServiceLedgerTable({
  year,
  records,
  statusFilter,
  onStatusFilterChange,
  onToggleSlot,
  onEdit,
  onDelete,
  onBulkDelete,
  onAddNew,
}: ServiceLedgerTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [techFilter, setTechFilter] = useState('all');
  const [actionDate, setActionDate] = useState(getTodayISO());
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const cohortRecords = useMemo(
    () => records.filter((r) => r.year === year),
    [records, year]
  );

  const technicianNames = useMemo(() => {
    const set = new Set<string>();
    for (const r of cohortRecords) {
      if (r.technicianName?.trim()) set.add(r.technicianName.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [cohortRecords]);

  const counts = useMemo(() => {
    let pending = 0;
    let partial = 0;
    let completed = 0;
    let servicesDone = 0;
    let servicesTotal = 0;
    for (const r of cohortRecords) {
      const st = computeRecordStatus(r);
      servicesDone += st.completedCount;
      servicesTotal += r.requiredServices;
      if (st.statusCategory === 'completed') completed += 1;
      else if (st.statusCategory === 'partial') partial += 1;
      else pending += 1;
    }
    return {
      all: cohortRecords.length,
      pending,
      partial,
      completed,
      anyPending: pending + partial,
      servicesDone,
      servicesTotal,
      servicesPending: servicesTotal - servicesDone,
      pct: servicesTotal > 0 ? Math.round((servicesDone / servicesTotal) * 100) : 0,
    };
  }, [cohortRecords]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return cohortRecords.filter((r) => {
      const st = computeRecordStatus(r);
      if (statusFilter === 'completed' && st.statusCategory !== 'completed') {
        return false;
      }
      if (statusFilter === 'partial' && st.statusCategory !== 'partial') {
        return false;
      }
      if (statusFilter === 'pending') {
        if (year === '2025' && st.pendingCount === 0) return false;
        if (year === '2026' && st.statusCategory !== 'pending') return false;
      }
      if (techFilter === '__unassigned__' && r.technicianName.trim() !== '') {
        return false;
      }
      if (
        techFilter !== 'all' &&
        techFilter !== '__unassigned__' &&
        r.technicianName.trim().toLowerCase() !== techFilter.toLowerCase()
      ) {
        return false;
      }
      if (dateFilter) {
        const matchesDate =
          (r.service1Done && r.service1Date === dateFilter) ||
          (r.year === '2025' && r.service2Done && r.service2Date === dateFilter);
        if (!matchesDate) return false;
      }
      if (q) {
        const haystack =
          `${r.customerCode} ${r.customerName} ${r.contact} ${r.unitInfo} ${r.technicianName} ${r.notes}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [cohortRecords, statusFilter, techFilter, dateFilter, searchTerm, year]);

  const handleToggle = async (
    record: ServiceRecord,
    slot: 1 | 2,
    currentlyDone: boolean
  ) => {
    const key = `${record.id}-${slot}`;
    setBusyKey(key);
    try {
      await onToggleSlot(record, slot, !currentlyDone, actionDate || getTodayISO());
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Cohort Summary Strip */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-2 lg:grid-cols-5 gap-4 items-center">
        <div>
          <div className="text-xs text-slate-500">
            {year === '2025' ? '2025 Customers (2x)' : '2026 Customers (1x)'}
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 font-mono-tabular mt-0.5">
            {counts.all}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Services Done</div>
          <div className="font-display text-2xl font-bold text-emerald-700 font-mono-tabular mt-0.5">
            {counts.servicesDone}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Services Pending</div>
          <div className="font-display text-2xl font-bold text-rose-700 font-mono-tabular mt-0.5">
            {counts.servicesPending}
          </div>
        </div>
        <div className="col-span-2 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700">
              {year} Schedule Completion
            </span>
            <span className="font-mono-tabular font-semibold text-slate-900">
              {counts.pct}% ({counts.servicesDone}/{counts.servicesTotal})
            </span>
          </div>
          <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full transition-all"
              style={{ width: `${counts.pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Filter & Action Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => onStatusFilterChange('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({counts.all})
            </button>
            <button
              type="button"
              onClick={() => onStatusFilterChange('pending')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === 'pending'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {year === '2025'
                ? `Any Pending (${counts.anyPending})`
                : `Pending (${counts.pending})`}
            </button>
            {year === '2025' && (
              <button
                type="button"
                onClick={() => onStatusFilterChange('partial')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === 'partial'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Partial 1/2 ({counts.partial})
              </button>
            )}
            <button
              type="button"
              onClick={() => onStatusFilterChange('completed')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === 'completed'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Completed ({counts.completed})
            </button>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span className="whitespace-nowrap">Quick-mark Date:</span>
              <input
                type="date"
                value={actionDate}
                onChange={(e) => setActionDate(e.target.value)}
                className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg font-mono-tabular bg-white"
              />
            </div>

            {filtered.length > 0 &&
              (confirmBulkDelete ? (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={bulkDeleting}
                    onClick={async () => {
                      setBulkDeleting(true);
                      try {
                        await onBulkDelete(filtered);
                        setConfirmBulkDelete(false);
                      } finally {
                        setBulkDeleting(false);
                      }
                    }}
                    className="px-3 py-2 text-xs font-medium text-white bg-rose-700 rounded-lg hover:bg-rose-800 disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    {bulkDeleting
                      ? 'Deleting...'
                      : `Confirm Delete (${filtered.length})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmBulkDelete(false)}
                    className="px-2.5 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmBulkDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-700 bg-white border border-rose-200 rounded-lg hover:bg-rose-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Shown
                </button>
              ))}

            <button
              type="button"
              onClick={() => onAddNew(year)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B1220] rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add {year} Customer
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={`Search ${year} customers by name, code, phone, technician, or unit...`}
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

          <select
            value={techFilter}
            onChange={(e) => setTechFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
          >
            <option value="all">All Technicians</option>
            <option value="__unassigned__">Unassigned</option>
            {technicianNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-500 whitespace-nowrap">
              Service Date:
            </label>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg font-mono-tabular"
            />
            {(dateFilter ||
              searchTerm ||
              statusFilter !== 'all' ||
              techFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setDateFilter('');
                  setSearchTerm('');
                  setTechFilter('all');
                  onStatusFilterChange('all');
                }}
                className="px-2.5 py-1.5 text-xs font-medium text-sky-700 hover:text-sky-900 underline"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <p className="text-sm font-medium text-slate-800">
              No {year} records match the current filter
            </p>
            <p className="text-xs text-slate-500">
              Try resetting filters, adding a customer, or uploading your daily Excel feed.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-4">Customer &amp; Unit</th>
                  <th className="py-3.5 px-4">Technician</th>
                  {year === '2025' ? (
                    <>
                      <th className="py-3.5 px-4">1st Service</th>
                      <th className="py-3.5 px-4">2nd Service</th>
                      <th className="py-3.5 px-4">Progress (Out of 2)</th>
                    </>
                  ) : (
                    <>
                      <th className="py-3.5 px-4">2026 Service Status</th>
                      <th className="py-3.5 px-4">Completed Date</th>
                    </>
                  )}
                  <th className="py-3.5 px-4">Notes</th>
                  <th className="py-3.5 px-4 text-right">Modify / Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((r) => {
                  const st = computeRecordStatus(r);
                  const s1Busy = busyKey === `${r.id}-1`;
                  const s2Busy = busyKey === `${r.id}-2`;

                  return (
                    <tr
                      key={r.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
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

                      <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                        {r.technicianName || (
                          <span className="text-slate-400">Unassigned</span>
                        )}
                      </td>

                      {year === '2025' ? (
                        <>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              {r.service1Done ? (
                                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium font-mono-tabular">
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                  {formatDisplayDate(r.service1Date)}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-rose-700 font-medium">
                                  <Clock className="w-3.5 h-3.5 shrink-0" />
                                  Pending
                                </span>
                              )}
                              <button
                                type="button"
                                disabled={s1Busy}
                                onClick={() => handleToggle(r, 1, r.service1Done)}
                                className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap"
                              >
                                {s1Busy ? '...' : r.service1Done ? 'Undo' : 'Mark Done'}
                              </button>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              {r.service2Done ? (
                                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium font-mono-tabular">
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                  {formatDisplayDate(r.service2Date)}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-rose-700 font-medium">
                                  <Clock className="w-3.5 h-3.5 shrink-0" />
                                  Pending
                                </span>
                              )}
                              <button
                                type="button"
                                disabled={s2Busy}
                                onClick={() => handleToggle(r, 2, r.service2Done)}
                                className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap"
                              >
                                {s2Busy ? '...' : r.service2Done ? 'Undo' : 'Mark Done'}
                              </button>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="space-y-1.5 min-w-[130px]">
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
                              <div className="grid grid-cols-2 gap-1 w-24">
                                <div
                                  className={`h-1.5 rounded-full ${
                                    r.service1Done ? 'bg-emerald-600' : 'bg-slate-200'
                                  }`}
                                />
                                <div
                                  className={`h-1.5 rounded-full ${
                                    r.service2Done ? 'bg-emerald-600' : 'bg-slate-200'
                                  }`}
                                />
                              </div>
                            </div>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              {r.service1Done ? (
                                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                  Completed (1/1)
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-rose-700 font-medium">
                                  <Clock className="w-3.5 h-3.5 shrink-0" />
                                  Pending (0/1)
                                </span>
                              )}
                              <button
                                type="button"
                                disabled={s1Busy}
                                onClick={() => handleToggle(r, 1, r.service1Done)}
                                className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap"
                              >
                                {s1Busy ? (
                                  '...'
                                ) : r.service1Done ? (
                                  <span className="inline-flex items-center gap-1">
                                    <Undo2 className="w-3 h-3" />
                                    Undo
                                  </span>
                                ) : (
                                  'Mark Done'
                                )}
                              </button>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 font-mono-tabular text-slate-700">
                            {r.service1Done ? formatDisplayDate(r.service1Date) : '—'}
                          </td>
                        </>
                      )}

                      <td className="py-3.5 px-4 text-slate-500 max-w-[180px] truncate">
                        {r.notes || '—'}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(r)}
                            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                            aria-label={`Modify ${r.customerName}`}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          {confirmDeleteId === r.id ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await onDelete(r);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1 text-[11px] font-medium text-white bg-rose-700 rounded-lg hover:bg-rose-800"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(r.id)}
                              className="p-2 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition-colors"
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
      </div>
    </div>
  );
}
