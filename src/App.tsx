import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  CalendarCheck2,
  Download,
  FileSpreadsheet,
  Home,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { HomePage } from './components/HomePage';
import { ExcelFeedPanel } from './components/ExcelFeedPanel';
import { OverviewDashboard } from './components/OverviewDashboard';
import { RecordModal } from './components/RecordModal';
import { ServiceLedgerTable } from './components/ServiceLedgerTable';
import { TechnicianModal } from './components/TechnicianModal';
import { TechniciansPanel } from './components/TechniciansPanel';
import {
  computeDashboardStats,
  computeTechnicianPerformance,
  formatDisplayDate,
  getTodayISO,
} from './lib/analytics';
import { buildMergePreview, exportDashboardWorkbook } from './lib/excelEngine';
import { auth, googleProvider } from './lib/firebase';
import {
  applyExcelBatch,
  createServiceRecord,
  createTechnicianTarget,
  deleteAllServiceRecords,
  deleteServiceRecord,
  deleteTechnicianTarget,
  ensureUserProfile,
  fetchServiceRecords,
  fetchTechnicianTargets,
  fetchUploadBatches,
  ManualRecordInput,
  seedSampleRecords,
  TechnicianTargetInput,
  toggleServiceSlot,
  updateCustomerDetails,
  updateTechnicianTarget,
} from './lib/serviceStore';
import {
  ActiveView,
  ServiceRecord,
  ServiceYear,
  StatusFilter,
  TechnicianTarget,
  UploadBatch,
} from './types/service';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showHomePage, setShowHomePage] = useState(false);

  const [records, setRecords] = useState<ServiceRecord[]>([]);
  const [targets, setTargets] = useState<TechnicianTarget[]>([]);
  const [batches, setBatches] = useState<UploadBatch[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [loadingSample, setLoadingSample] = useState(false);

  const [activeView, setActiveView] = useState<ActiveView>('overview');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<ServiceRecord | null>(null);
  const [modalDefaultYear, setModalDefaultYear] = useState<ServiceYear>('2025');

  const [techModalOpen, setTechModalOpen] = useState(false);
  const [editingTarget, setEditingTarget] = useState<TechnicianTarget | null>(null);
  const [presetTechName, setPresetTechName] = useState('');

  const refreshWorkspace = useCallback(async (uid: string) => {
    setLoadingData(true);
    try {
      const [recs, techTargets, uploadHistory] = await Promise.all([
        fetchServiceRecords(uid),
        fetchTechnicianTargets(uid),
        fetchUploadBatches(uid),
      ]);
      recs.sort((a, b) => a.customerName.localeCompare(b.customerName));
      techTargets.sort((a, b) =>
        a.technicianName.localeCompare(b.technicianName)
      );
      setRecords(recs);
      setTargets(techTargets);
      setBatches(uploadHistory);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        try {
          await ensureUserProfile(currentUser);
          await refreshWorkspace(currentUser.uid);
        } catch (err) {
          console.error(err);
        }
      } else {
        setRecords([]);
        setTargets([]);
        setBatches([]);
      }
    });
    return unsubscribe;
  }, [refreshWorkspace]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setShowHomePage(false);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Google sign-in failed. Please try again.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setShowHomePage(false);
    await signOut(auth);
  };

  const stats = useMemo(() => computeDashboardStats(records), [records]);

  const technicians = useMemo(
    () => computeTechnicianPerformance(records, targets, getTodayISO()),
    [records, targets]
  );

  const knownTechnicians = useMemo(() => {
    const set = new Set<string>();
    for (const t of targets) {
      if (t.technicianName.trim()) set.add(t.technicianName.trim());
    }
    for (const r of records) {
      if (r.technicianName?.trim()) set.add(r.technicianName.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [targets, records]);

  const handleNavigate = (view: ActiveView, filter: StatusFilter = 'all') => {
    setActiveView(view);
    setStatusFilter(filter);
    setMobileMenuOpen(false);
  };

  const handleOpenAddModal = (year: ServiceYear = '2025') => {
    setEditingRecord(null);
    setModalDefaultYear(year);
    setModalOpen(true);
  };

  const handleEditRecord = (rec: ServiceRecord) => {
    setEditingRecord(rec);
    setModalDefaultYear(rec.year);
    setModalOpen(true);
  };

  const handleSaveModal = async (
    input: ManualRecordInput,
    existing?: ServiceRecord | null
  ) => {
    if (!user) return;
    if (existing) {
      await updateCustomerDetails(existing, input);
    } else {
      await createServiceRecord(user.uid, input);
    }
    await refreshWorkspace(user.uid);
  };

  const handleToggleSlot = async (
    record: ServiceRecord,
    slot: 1 | 2,
    done: boolean,
    date: string
  ) => {
    if (!user) return;
    await toggleServiceSlot(record, slot, done, date);
    await refreshWorkspace(user.uid);
  };

  const handleDeleteRecord = async (record: ServiceRecord) => {
    if (!user) return;
    await deleteServiceRecord(record.id);
    await refreshWorkspace(user.uid);
  };

  const handleBulkDelete = async (subset: ServiceRecord[]) => {
    if (!user || subset.length === 0) return;
    await deleteAllServiceRecords(subset);
    await refreshWorkspace(user.uid);
  };

  const handleOpenAddTechTarget = (presetName = '') => {
    setEditingTarget(null);
    setPresetTechName(presetName);
    setTechModalOpen(true);
  };

  const handleEditTechTarget = (target: TechnicianTarget) => {
    setEditingTarget(target);
    setPresetTechName(target.technicianName);
    setTechModalOpen(true);
  };

  const handleSaveTechTarget = async (
    input: TechnicianTargetInput,
    existing?: TechnicianTarget | null
  ) => {
    if (!user) return;
    if (existing) {
      await updateTechnicianTarget(existing, input);
    } else {
      await createTechnicianTarget(user.uid, input);
    }
    await refreshWorkspace(user.uid);
  };

  const handleDeleteTechTarget = async (targetId: string) => {
    if (!user) return;
    await deleteTechnicianTarget(targetId);
    await refreshWorkspace(user.uid);
  };

  const handleApplyExcelBatch = async (
    fileName: string,
    uploadDate: string,
    mode: 'merge' | 'replace',
    preview: ReturnType<typeof buildMergePreview>
  ) => {
    if (!user) return;
    await applyExcelBatch(
      user.uid,
      preview.drafts,
      fileName,
      uploadDate,
      mode,
      records,
      preview.totalInputRows,
      preview.insertedCount,
      preview.updatedCount,
      preview.servicesMarkedDone
    );
    await refreshWorkspace(user.uid);
  };

  const handleLoadSample = async () => {
    if (!user) return;
    setLoadingSample(true);
    try {
      await seedSampleRecords(user.uid);
      await refreshWorkspace(user.uid);
    } finally {
      setLoadingSample(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-sm text-slate-500">Loading workspace...</div>
      </div>
    );
  }

  if (!user || showHomePage) {
    return (
      <HomePage
        user={user}
        onSignIn={handleSignIn}
        onSignOut={user ? handleSignOut : undefined}
        onEnterWorkspace={user ? () => setShowHomePage(false) : undefined}
        signingIn={signingIn}
        authError={authError}
      />
    );
  }

  const viewTitle =
    activeView === 'overview'
      ? 'Overview Dashboard'
      : activeView === 'cohort-2025'
        ? '2025 Cohort · 2 Services (1st & 2nd)'
        : activeView === 'cohort-2026'
          ? '2026 Cohort · 1 Service'
          : activeView === 'technicians'
            ? 'Technicians & Targets'
            : 'Daily Excel Feed';

  const navItems: Array<{
    id: ActiveView;
    label: string;
    meta?: string;
    icon: typeof LayoutDashboard;
  }> = [
    {
      id: 'overview',
      label: 'Overview',
      meta: `${stats.todayCompletedServices} today`,
      icon: LayoutDashboard,
    },
    {
      id: 'cohort-2025',
      label: '2025 (2 Services)',
      meta: `${stats.pendingServices2025} due`,
      icon: Layers,
    },
    {
      id: 'cohort-2026',
      label: '2026 (1 Service)',
      meta: `${stats.pendingServices2026} due`,
      icon: CalendarCheck2,
    },
    {
      id: 'technicians',
      label: 'Technicians & Targets',
      meta: `${technicians.filter((t) => t.key !== '__unassigned__').length}`,
      icon: Users,
    },
    {
      id: 'excel-feed',
      label: 'Daily Excel Feed',
      meta: `${batches.length}`,
      icon: FileSpreadsheet,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F3F5F8] flex">
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Dark-Ink Operations Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-[#0B1220] text-slate-200 border-r border-slate-800 flex flex-col justify-between transition-transform duration-150 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-16 px-5 border-b border-slate-800/90 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <svg
                viewBox="0 0 28 28"
                className="w-7 h-7 shrink-0"
                aria-hidden="true"
              >
                <rect width="28" height="28" rx="7" fill="#1E293B" />
                <path
                  d="M8 14.5L12 18.5L20 9.5"
                  stroke="#38BDF8"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </svg>
              <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
                SevaTrack 2025–26
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id, 'all')}
                  className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-slate-800/90 text-white border border-slate-700/80'
                      : 'text-slate-300 hover:bg-slate-900 hover:text-white border border-transparent'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-sky-400' : 'text-slate-400'
                      }`}
                    />
                    {item.label}
                  </span>
                  {item.meta !== undefined && (
                    <span
                      className={`font-mono-tabular text-[11px] ${
                        isActive ? 'text-sky-300' : 'text-slate-500'
                      }`}
                    >
                      {item.meta}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="px-4 py-3.5 mx-3 mt-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2.5">
            <div className="text-[11px] font-medium text-slate-400">
              Live Daily Snapshot
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300">Calls Done Today</span>
              <span className="font-mono-tabular font-semibold text-emerald-400">
                {stats.todayCompletedServices}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300">2025 Remaining</span>
              <span className="font-mono-tabular font-semibold text-amber-400">
                {stats.pendingServices2025} / {stats.totalServices2025}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300">2026 Remaining</span>
              <span className="font-mono-tabular font-semibold text-rose-400">
                {stats.pendingServices2026} / {stats.totalServices2026}
              </span>
            </div>
            <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 font-mono-tabular">
              {formatDisplayDate(getTodayISO())}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-slate-800 text-sky-300 font-display font-bold text-xs flex items-center justify-center shrink-0">
              {(user.displayName || user.email || 'U')
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-white truncate">
                {user.displayName || 'Workspace Owner'}
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {user.email}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setShowHomePage(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-800 hover:text-white transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              Home Page
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-800 hover:text-white transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-6 flex items-center justify-between gap-6 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0">
              <span className="hidden sm:inline whitespace-nowrap">SevaTrack</span>
              <span className="hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-display text-sm font-semibold text-slate-900 truncate">
                {viewTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                handleOpenAddModal(activeView === 'cohort-2026' ? '2026' : '2025')
              }
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Customer
            </button>
            <button
              type="button"
              onClick={() =>
                exportDashboardWorkbook(records, stats, technicians)
              }
              disabled={records.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Export Excel
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('excel-feed')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B1220] rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Daily Excel
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {loadingData && records.length === 0 && targets.length === 0 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse"
                  />
                ))}
              </div>
              <div className="h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
            </div>
          ) : activeView === 'overview' ? (
            <OverviewDashboard
              records={records}
              stats={stats}
              batches={batches}
              technicians={technicians}
              onNavigate={handleNavigate}
              onAddCustomer={() => handleOpenAddModal('2025')}
              onEditCustomer={handleEditRecord}
              onLoadSample={handleLoadSample}
              loadingSample={loadingSample}
            />
          ) : activeView === 'cohort-2025' ? (
            <ServiceLedgerTable
              year="2025"
              records={records}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              onToggleSlot={handleToggleSlot}
              onEdit={handleEditRecord}
              onDelete={handleDeleteRecord}
              onBulkDelete={handleBulkDelete}
              onAddNew={handleOpenAddModal}
            />
          ) : activeView === 'cohort-2026' ? (
            <ServiceLedgerTable
              year="2026"
              records={records}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              onToggleSlot={handleToggleSlot}
              onEdit={handleEditRecord}
              onDelete={handleDeleteRecord}
              onBulkDelete={handleBulkDelete}
              onAddNew={handleOpenAddModal}
            />
          ) : activeView === 'technicians' ? (
            <TechniciansPanel
              records={records}
              targets={targets}
              onAddTarget={handleOpenAddTechTarget}
              onEditTarget={handleEditTechTarget}
              onDeleteTarget={handleDeleteTechTarget}
              onToggleSlot={handleToggleSlot}
              onEditCustomer={handleEditRecord}
              onDeleteCustomer={handleDeleteRecord}
            />
          ) : (
            <ExcelFeedPanel
              existingRecords={records}
              batches={batches}
              onApplyBatch={handleApplyExcelBatch}
            />
          )}
        </main>
      </div>

      <RecordModal
        isOpen={modalOpen}
        editingRecord={editingRecord}
        defaultYear={modalDefaultYear}
        knownTechnicians={knownTechnicians}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveModal}
      />

      <TechnicianModal
        isOpen={techModalOpen}
        editingTarget={editingTarget}
        presetName={presetTechName}
        onClose={() => setTechModalOpen(false)}
        onSave={handleSaveTechTarget}
      />
    </div>
  );
}
