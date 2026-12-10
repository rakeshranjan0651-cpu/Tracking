export type ServiceYear = '2025' | '2026';

export type UpdateSource = 'excel' | 'manual' | 'sample';

export interface ServiceRecord {
  id: string;
  ownerId: string;
  customerCode: string;
  customerName: string;
  contact: string;
  unitInfo: string;
  year: ServiceYear;
  requiredServices: 1 | 2;
  service1Done: boolean;
  service1Date: string; // YYYY-MM-DD or ''
  service2Done: boolean;
  service2Date: string; // YYYY-MM-DD or ''
  notes: string;
  technicianName: string;
  lastUpdatedSource: UpdateSource;
  lastExcelDate: string; // YYYY-MM-DD or ''
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TechnicianTarget {
  id: string;
  ownerId: string;
  technicianName: string;
  phone: string;
  dailyTarget: number;
  cycleTarget: number;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TechnicianPerformance {
  key: string;
  technicianName: string;
  targetDoc: TechnicianTarget | null;
  phone: string;
  dailyTarget: number;
  cycleTarget: number;
  assignedCustomers: number;
  assignedCallsTotal: number;
  callsDoneTotal: number;
  callsLeftAssigned: number;
  callsDoneToday: number;
  dailyTargetLeft: number;
  cycleTargetLeft: number;
  done2025: number;
  left2025: number;
  done2026: number;
  left2026: number;
  customers: ServiceRecord[];
}

export interface UploadBatch {
  id: string;
  ownerId: string;
  fileName: string;
  uploadDate: string; // YYYY-MM-DD
  mode: 'merge' | 'replace';
  totalRows: number;
  insertedCount: number;
  updatedCount: number;
  servicesMarkedDone: number;
  createdAt?: unknown;
}

export interface ComputedRecordStatus {
  completedCount: number;
  pendingCount: number;
  statusCategory: 'completed' | 'partial' | 'pending';
  statusLabel: string;
  latestServiceDate: string;
}

export interface DateActivityCustomerItem {
  id: string;
  customerName: string;
  customerCode: string;
  contact: string;
  unitInfo: string;
  technicianName: string;
  year: ServiceYear;
  slot: 1 | 2;
  slotLabel: string;
}

export interface DateActivitySummary {
  date: string;
  count2025S1: number;
  count2025S2: number;
  count2026S1: number;
  totalCompleted: number;
  customers: DateActivityCustomerItem[];
}

export interface DashboardStats {
  totalCustomers: number;
  customers2025: number;
  customers2026: number;

  // 2025 metrics (2 services per customer)
  totalServices2025: number;
  completedServices2025: number;
  pendingServices2025: number;
  service1Done2025: number;
  service2Done2025: number;
  fullyCompletedCustomers2025: number; // 2/2
  partialCustomers2025: number; // 1/2
  notStartedCustomers2025: number; // 0/2

  // 2026 metrics (1 service per customer)
  totalServices2026: number;
  completedServices2026: number;
  pendingServices2026: number;

  // Combined 2025-26 totals
  totalServicesAll: number;
  completedServicesAll: number;
  pendingServicesAll: number;
  overallCompletionRate: number;

  // Daily activity
  todayCompletedServices: number;
  todayCompleted2025: number;
  todayCompleted2026: number;
  todayCalls: DateActivityCustomerItem[];
  dateActivity: DateActivitySummary[];
}

export type ActiveView =
  | 'overview'
  | 'cohort-2025'
  | 'cohort-2026'
  | 'technicians'
  | 'excel-feed';

export type StatusFilter = 'all' | 'pending' | 'partial' | 'completed';
