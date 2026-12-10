import {
  ComputedRecordStatus,
  DashboardStats,
  DateActivityCustomerItem,
  DateActivitySummary,
  ServiceRecord,
  TechnicianPerformance,
  TechnicianTarget,
} from '../types/service';

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(iso: string): string {
  if (!iso) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function computeRecordStatus(record: ServiceRecord): ComputedRecordStatus {
  if (record.year === '2026') {
    const completedCount = record.service1Done ? 1 : 0;
    const pendingCount = 1 - completedCount;
    return {
      completedCount,
      pendingCount,
      statusCategory: completedCount === 1 ? 'completed' : 'pending',
      statusLabel: completedCount === 1 ? 'Completed (1/1)' : 'Pending (0/1)',
      latestServiceDate: record.service1Done ? record.service1Date : '',
    };
  }

  const s1 = record.service1Done ? 1 : 0;
  const s2 = record.service2Done ? 1 : 0;
  const completedCount = s1 + s2;
  const pendingCount = 2 - completedCount;

  let statusCategory: 'completed' | 'partial' | 'pending' = 'pending';
  let statusLabel = 'Pending (0/2)';

  if (completedCount === 2) {
    statusCategory = 'completed';
    statusLabel = 'Completed (2/2)';
  } else if (completedCount === 1) {
    statusCategory = 'partial';
    statusLabel = record.service1Done
      ? '1/2 Done · 2nd Pending'
      : '1/2 Done · 1st Pending';
  }

  const dates = [
    record.service1Done ? record.service1Date : '',
    record.service2Done ? record.service2Date : '',
  ].filter(Boolean);
  dates.sort();
  const latestServiceDate = dates.length > 0 ? dates[dates.length - 1] : '';

  return {
    completedCount,
    pendingCount,
    statusCategory,
    statusLabel,
    latestServiceDate,
  };
}

export function computeDashboardStats(
  records: ServiceRecord[],
  todayISO: string = getTodayISO()
): DashboardStats {
  let customers2025 = 0;
  let customers2026 = 0;

  let service1Done2025 = 0;
  let service2Done2025 = 0;
  let fullyCompletedCustomers2025 = 0;
  let partialCustomers2025 = 0;
  let notStartedCustomers2025 = 0;

  let completedServices2026 = 0;
  let todayCompletedServices = 0;
  let todayCompleted2025 = 0;
  let todayCompleted2026 = 0;
  const todayCalls: DateActivityCustomerItem[] = [];

  const dateMap = new Map<string, DateActivitySummary>();

  const addDateEvent = (
    date: string,
    record: ServiceRecord,
    slot: 1 | 2
  ) => {
    if (!date) return;

    const item: DateActivityCustomerItem = {
      id: record.id,
      customerName: record.customerName,
      customerCode: record.customerCode,
      contact: record.contact,
      unitInfo: record.unitInfo,
      technicianName: record.technicianName,
      year: record.year,
      slot,
      slotLabel:
        record.year === '2026'
          ? '2026 Service'
          : slot === 1
            ? '2025 · 1st Service'
            : '2025 · 2nd Service',
    };

    if (date === todayISO) {
      todayCompletedServices += 1;
      if (record.year === '2025') todayCompleted2025 += 1;
      else todayCompleted2026 += 1;
      todayCalls.push(item);
    }

    let entry = dateMap.get(date);
    if (!entry) {
      entry = {
        date,
        count2025S1: 0,
        count2025S2: 0,
        count2026S1: 0,
        totalCompleted: 0,
        customers: [],
      };
      dateMap.set(date, entry);
    }
    if (record.year === '2025') {
      if (slot === 1) entry.count2025S1 += 1;
      else entry.count2025S2 += 1;
    } else {
      entry.count2026S1 += 1;
    }
    entry.totalCompleted += 1;
    entry.customers.push(item);
  };

  for (const r of records) {
    if (r.year === '2025') {
      customers2025 += 1;
      if (r.service1Done) {
        service1Done2025 += 1;
        addDateEvent(r.service1Date, r, 1);
      }
      if (r.service2Done) {
        service2Done2025 += 1;
        addDateEvent(r.service2Date, r, 2);
      }
      const count = (r.service1Done ? 1 : 0) + (r.service2Done ? 1 : 0);
      if (count === 2) fullyCompletedCustomers2025 += 1;
      else if (count === 1) partialCustomers2025 += 1;
      else notStartedCustomers2025 += 1;
    } else {
      customers2026 += 1;
      if (r.service1Done) {
        completedServices2026 += 1;
        addDateEvent(r.service1Date, r, 1);
      }
    }
  }

  const totalServices2025 = customers2025 * 2;
  const completedServices2025 = service1Done2025 + service2Done2025;
  const pendingServices2025 = totalServices2025 - completedServices2025;

  const totalServices2026 = customers2026;
  const pendingServices2026 = totalServices2026 - completedServices2026;

  const totalServicesAll = totalServices2025 + totalServices2026;
  const completedServicesAll = completedServices2025 + completedServices2026;
  const pendingServicesAll = totalServicesAll - completedServicesAll;

  const overallCompletionRate =
    totalServicesAll > 0
      ? Math.round((completedServicesAll / totalServicesAll) * 100)
      : 0;

  const dateActivity = Array.from(dateMap.values()).sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  return {
    totalCustomers: records.length,
    customers2025,
    customers2026,
    totalServices2025,
    completedServices2025,
    pendingServices2025,
    service1Done2025,
    service2Done2025,
    fullyCompletedCustomers2025,
    partialCustomers2025,
    notStartedCustomers2025,
    totalServices2026,
    completedServices2026,
    pendingServices2026,
    totalServicesAll,
    completedServicesAll,
    pendingServicesAll,
    overallCompletionRate,
    todayCompletedServices,
    todayCompleted2025,
    todayCompleted2026,
    todayCalls,
    dateActivity,
  };
}

export function computeTechnicianPerformance(
  records: ServiceRecord[],
  targets: TechnicianTarget[],
  targetDateISO: string = getTodayISO()
): TechnicianPerformance[] {
  const map = new Map<string, TechnicianPerformance>();

  const getKey = (name: string) => name.trim().toLowerCase();

  for (const t of targets) {
    const key = getKey(t.technicianName);
    if (!key) continue;
    map.set(key, {
      key,
      technicianName: t.technicianName.trim(),
      targetDoc: t,
      phone: t.phone,
      dailyTarget: t.dailyTarget,
      cycleTarget: t.cycleTarget,
      assignedCustomers: 0,
      assignedCallsTotal: 0,
      callsDoneTotal: 0,
      callsLeftAssigned: 0,
      callsDoneToday: 0,
      dailyTargetLeft: t.dailyTarget,
      cycleTargetLeft: t.cycleTarget,
      done2025: 0,
      left2025: 0,
      done2026: 0,
      left2026: 0,
      customers: [],
    });
  }

  for (const r of records) {
    const rawName = (r.technicianName || '').trim();
    const key = rawName ? getKey(rawName) : '__unassigned__';
    let entry = map.get(key);
    if (!entry) {
      entry = {
        key,
        technicianName: rawName || 'Unassigned',
        targetDoc: null,
        phone: '',
        dailyTarget: 0,
        cycleTarget: 0,
        assignedCustomers: 0,
        assignedCallsTotal: 0,
        callsDoneTotal: 0,
        callsLeftAssigned: 0,
        callsDoneToday: 0,
        dailyTargetLeft: 0,
        cycleTargetLeft: 0,
        done2025: 0,
        left2025: 0,
        done2026: 0,
        left2026: 0,
        customers: [],
      };
      map.set(key, entry);
    }

    entry.assignedCustomers += 1;
    entry.assignedCallsTotal += r.requiredServices;
    entry.customers.push(r);

    const st = computeRecordStatus(r);
    entry.callsDoneTotal += st.completedCount;
    entry.callsLeftAssigned += st.pendingCount;

    if (r.year === '2025') {
      entry.done2025 += st.completedCount;
      entry.left2025 += st.pendingCount;
    } else {
      entry.done2026 += st.completedCount;
      entry.left2026 += st.pendingCount;
    }

    if (r.service1Done && r.service1Date === targetDateISO) {
      entry.callsDoneToday += 1;
    }
    if (r.year === '2025' && r.service2Done && r.service2Date === targetDateISO) {
      entry.callsDoneToday += 1;
    }
  }

  const results = Array.from(map.values()).map((entry) => ({
    ...entry,
    dailyTargetLeft:
      entry.dailyTarget > 0
        ? Math.max(0, entry.dailyTarget - entry.callsDoneToday)
        : 0,
    cycleTargetLeft:
      entry.cycleTarget > 0
        ? Math.max(0, entry.cycleTarget - entry.callsDoneTotal)
        : 0,
  }));

  results.sort((a, b) => {
    if (a.key === '__unassigned__') return 1;
    if (b.key === '__unassigned__') return -1;
    if (b.callsDoneToday !== a.callsDoneToday) {
      return b.callsDoneToday - a.callsDoneToday;
    }
    return a.technicianName.localeCompare(b.technicianName);
  });

  return results;
}
