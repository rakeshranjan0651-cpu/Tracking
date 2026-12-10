import * as XLSX from 'xlsx';
import {
  DashboardStats,
  ServiceRecord,
  ServiceYear,
  TechnicianPerformance,
} from '../types/service';
import { computeRecordStatus, getTodayISO } from './analytics';

export type ExcelSheetLayout = 'master' | 'daily-log';

export interface ExcelColumnMapping {
  customerCode: string;
  customerName: string;
  contact: string;
  unitInfo: string;
  technicianName: string;
  year: string;
  // Wide / Master columns
  service1Status: string;
  service1Date: string;
  service2Status: string;
  service2Date: string;
  // Long / Daily Log columns
  serviceSlot: string;
  dailyStatus: string;
  dailyDate: string;
  notes: string;
}

export interface ParsedWorkbook {
  fileName: string;
  sheetNames: string[];
  selectedSheet: string;
  headers: string[];
  rawRows: Record<string, unknown>[];
  detectedLayout: ExcelSheetLayout;
  mapping: ExcelColumnMapping;
}

export interface NormalizedExcelRow {
  rowIndex: number;
  customerCode: string;
  customerName: string;
  contact: string;
  unitInfo: string;
  technicianName: string;
  year: ServiceYear;
  service1Done?: boolean;
  service1Date?: string;
  service2Done?: boolean;
  service2Date?: string;
  notes: string;
  warning?: string;
}

export interface MergedRecordDraft {
  action: 'insert' | 'update' | 'unchanged';
  existingId?: string;
  customerCode: string;
  customerName: string;
  contact: string;
  unitInfo: string;
  technicianName: string;
  year: ServiceYear;
  requiredServices: 1 | 2;
  service1Done: boolean;
  service1Date: string;
  service2Done: boolean;
  service2Date: string;
  notes: string;
  newlyCompletedSlots: number;
}

export interface ExcelMergePreview {
  drafts: MergedRecordDraft[];
  warnings: string[];
  totalInputRows: number;
  insertedCount: number;
  updatedCount: number;
  unchangedCount: number;
  servicesMarkedDone: number;
}

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

export function parseExcelDate(val: unknown): string {
  if (val === null || val === undefined || val === '') return '';

  if (val instanceof Date && !isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  if (typeof val === 'number' && val > 20000 && val < 90000) {
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
  }

  const s = String(val).trim();
  if (!s) return '';

  let m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(s);
  if (m) {
    return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  }

  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/.exec(s);
  if (m) {
    const day = Number(m[1]);
    const month = Number(m[2]);
    let year = Number(m[3]);
    if (year < 100) year += 2000;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  m = /^(\d{1,2})[\s-]+([a-zA-Z]+)[\s,-]+(\d{2,4})$/.exec(s);
  if (m) {
    const day = Number(m[1]);
    const month = MONTH_MAP[m[2].toLowerCase()];
    let year = Number(m[3]);
    if (year < 100) year += 2000;
    if (month && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  return '';
}

function parseStatusFlag(val: unknown): boolean | undefined {
  if (val === null || val === undefined) return undefined;
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') {
    if (val > 20000) return true;
    return val === 1;
  }
  const s = String(val).trim().toLowerCase();
  if (!s) return undefined;
  if (parseExcelDate(s)) return true;
  if (
    [
      'done',
      'completed',
      'complete',
      'yes',
      'y',
      'ok',
      'true',
      '1',
      'ho gaya',
      'hogaya',
      'hua',
      'finished',
      'serviced',
    ].includes(s)
  ) {
    return true;
  }
  if (
    ['pending', 'due', 'no', 'n', 'false', '0', 'baki', 'bachi', 'not done', 'na'].includes(
      s
    )
  ) {
    return false;
  }
  return undefined;
}

function parseYearValue(
  val: unknown,
  defaultYear: ServiceYear
): ServiceYear {
  if (val === null || val === undefined || val === '') return defaultYear;
  const s = String(val).trim();
  if (s.includes('2026') || s === '26' || /^fy\s*26$/i.test(s)) return '2026';
  if (s.includes('2025') || s === '25' || /^fy\s*25$/i.test(s)) return '2025';
  return defaultYear;
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function findHeader(headers: string[], candidates: string[]): string {
  const normalized = headers.map((h) => ({ raw: h, norm: normalizeHeader(h) }));
  for (const cand of candidates) {
    const exact = normalized.find((h) => h.norm === cand);
    if (exact) return exact.raw;
  }
  for (const cand of candidates) {
    const partial = normalized.find((h) => h.norm.includes(cand));
    if (partial) return partial.raw;
  }
  return '';
}

export function detectColumns(headers: string[]): {
  layout: ExcelSheetLayout;
  mapping: ExcelColumnMapping;
} {
  const customerCode = findHeader(headers, [
    'customer code',
    'customer id',
    'cust id',
    'code',
    'unit no',
    'vehicle no',
    'serial no',
    'account no',
    'id',
  ]);
  const customerName = findHeader(headers, [
    'customer name',
    'party name',
    'client name',
    'name',
    'customer',
    'party',
    'client',
  ]);
  const contact = findHeader(headers, [
    'contact',
    'phone',
    'mobile',
    'mob',
    'tel',
    'number',
  ]);
  const unitInfo = findHeader(headers, [
    'unit info',
    'unit location',
    'location',
    'machine',
    'model',
    'vehicle',
    'unit',
    'city',
    'area',
    'address',
  ]);
  const technicianName = findHeader(headers, [
    'technician name',
    'technician',
    'tech name',
    'engineer',
    'staff',
    'assigned to',
    'mechanic',
    'executive',
    'tech',
  ]);
  const year = findHeader(headers, [
    'year',
    'service year',
    'batch',
    'cohort',
    'cycle',
    'fy',
  ]);

  const service1Date = findHeader(headers, [
    '1st service date',
    'first service date',
    'service 1 date',
    's1 date',
    '1st date',
  ]);
  const service1Status = findHeader(headers, [
    '1st service status',
    '1st service',
    'first service',
    'service 1',
    's1 status',
    's1',
  ]);
  const service2Date = findHeader(headers, [
    '2nd service date',
    'second service date',
    'service 2 date',
    's2 date',
    '2nd date',
  ]);
  const service2Status = findHeader(headers, [
    '2nd service status',
    '2nd service',
    'second service',
    'service 2',
    's2 status',
    's2',
  ]);

  const serviceSlot = findHeader(headers, [
    'service slot',
    'service no',
    'service type',
    'slot',
    'service number',
  ]);
  const dailyStatus = findHeader(headers, ['status', 'service status', 'state']);
  const dailyDate = findHeader(headers, [
    'service date',
    'completed date',
    'date',
    'done date',
  ]);
  const notes = findHeader(headers, ['notes', 'remarks', 'comment', 'comments']);

  const hasWideColumns = Boolean(
    service1Status || service1Date || service2Status || service2Date
  );
  const hasLongColumns = Boolean(serviceSlot || (dailyDate && !hasWideColumns));

  const layout: ExcelSheetLayout =
    hasLongColumns && !hasWideColumns ? 'daily-log' : 'master';

  return {
    layout,
    mapping: {
      customerCode,
      customerName,
      contact,
      unitInfo,
      technicianName,
      year,
      service1Status,
      service1Date,
      service2Status,
      service2Date,
      serviceSlot,
      dailyStatus,
      dailyDate,
      notes,
    },
  };
}

export async function readExcelFile(
  file: File,
  preferredSheet?: string
): Promise<ParsedWorkbook> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
  const sheetNames = workbook.SheetNames;
  const selectedSheet =
    preferredSheet && sheetNames.includes(preferredSheet)
      ? preferredSheet
      : sheetNames[0] || '';

  const worksheet = workbook.Sheets[selectedSheet];
  const rawRows = worksheet
    ? XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
        defval: '',
      })
    : [];

  const headerSet = new Set<string>();
  for (const row of rawRows.slice(0, 20)) {
    for (const k of Object.keys(row)) {
      if (k && !k.startsWith('__EMPTY')) headerSet.add(k);
    }
  }
  const headers = Array.from(headerSet);
  const { layout, mapping } = detectColumns(headers);

  return {
    fileName: file.name,
    sheetNames,
    selectedSheet,
    headers,
    rawRows,
    detectedLayout: layout,
    mapping,
  };
}

function makeFallbackCode(name: string, year: ServiceYear): string {
  const slug = name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 22);
  return `${year}-${slug || 'UNIT'}`;
}

export function buildMergePreview(
  rawRows: Record<string, unknown>[],
  mapping: ExcelColumnMapping,
  layout: ExcelSheetLayout,
  defaultYear: ServiceYear,
  feedDate: string,
  mode: 'merge' | 'replace',
  existingRecords: ServiceRecord[]
): ExcelMergePreview {
  const warnings: string[] = [];
  const normalizedRows: NormalizedExcelRow[] = [];

  rawRows.forEach((raw, idx) => {
    const rawName = mapping.customerName
      ? String(raw[mapping.customerName] ?? '').trim()
      : '';
    const rawCode = mapping.customerCode
      ? String(raw[mapping.customerCode] ?? '').trim()
      : '';

    if (!rawName && !rawCode) {
      return;
    }

    const customerName = (rawName || rawCode).slice(0, 140);
    const year = parseYearValue(
      mapping.year ? raw[mapping.year] : '',
      defaultYear
    );
    const customerCode = (rawCode || makeFallbackCode(customerName, year)).slice(
      0,
      60
    );
    const contact = mapping.contact
      ? String(raw[mapping.contact] ?? '').trim().slice(0, 40)
      : '';
    const unitInfo = mapping.unitInfo
      ? String(raw[mapping.unitInfo] ?? '').trim().slice(0, 140)
      : '';
    const technicianName = mapping.technicianName
      ? String(raw[mapping.technicianName] ?? '').trim().slice(0, 100)
      : '';
    const notes = mapping.notes
      ? String(raw[mapping.notes] ?? '').trim().slice(0, 300)
      : '';

    let service1Done: boolean | undefined;
    let service1Date: string | undefined;
    let service2Done: boolean | undefined;
    let service2Date: string | undefined;

    if (layout === 'master') {
      const s1DateParsed = mapping.service1Date
        ? parseExcelDate(raw[mapping.service1Date])
        : '';
      const s1StatusParsed = mapping.service1Status
        ? parseStatusFlag(raw[mapping.service1Status])
        : undefined;
      const s1DateFromStatus = mapping.service1Status
        ? parseExcelDate(raw[mapping.service1Status])
        : '';

      if (s1DateParsed) {
        service1Done = true;
        service1Date = s1DateParsed;
      } else if (s1StatusParsed === true) {
        service1Done = true;
        service1Date = s1DateFromStatus || feedDate;
      } else if (s1StatusParsed === false) {
        service1Done = false;
        service1Date = '';
      }

      if (year === '2025') {
        const s2DateParsed = mapping.service2Date
          ? parseExcelDate(raw[mapping.service2Date])
          : '';
        const s2StatusParsed = mapping.service2Status
          ? parseStatusFlag(raw[mapping.service2Status])
          : undefined;
        const s2DateFromStatus = mapping.service2Status
          ? parseExcelDate(raw[mapping.service2Status])
          : '';

        if (s2DateParsed) {
          service2Done = true;
          service2Date = s2DateParsed;
        } else if (s2StatusParsed === true) {
          service2Done = true;
          service2Date = s2DateFromStatus || feedDate;
        } else if (s2StatusParsed === false) {
          service2Done = false;
          service2Date = '';
        }
      }
    } else {
      const rawSlot = mapping.serviceSlot
        ? String(raw[mapping.serviceSlot] ?? '').trim().toLowerCase()
        : '1st';
      const isSecondSlot =
        year === '2025' &&
        (rawSlot.includes('2') || rawSlot.includes('second') || rawSlot === 's2');

      const parsedDate = mapping.dailyDate
        ? parseExcelDate(raw[mapping.dailyDate])
        : '';
      const parsedStatus = mapping.dailyStatus
        ? parseStatusFlag(raw[mapping.dailyStatus])
        : parsedDate
          ? true
          : true;

      if (isSecondSlot) {
        if (parsedStatus === false) {
          service2Done = false;
          service2Date = '';
        } else {
          service2Done = true;
          service2Date = parsedDate || feedDate;
        }
      } else {
        if (parsedStatus === false) {
          service1Done = false;
          service1Date = '';
        } else {
          service1Done = true;
          service1Date = parsedDate || feedDate;
        }
      }
    }

    normalizedRows.push({
      rowIndex: idx + 2,
      customerCode,
      customerName,
      contact,
      unitInfo,
      technicianName,
      year,
      service1Done,
      service1Date,
      service2Done,
      service2Date,
      notes,
    });
  });

  if (normalizedRows.length === 0) {
    warnings.push(
      'No valid customer rows were found. Check that Customer Name or Customer Code is mapped.'
    );
  }

  const existingByCodeYear = new Map<string, ServiceRecord>();
  const existingByNameYear = new Map<string, ServiceRecord>();
  for (const rec of existingRecords) {
    existingByCodeYear.set(
      `${rec.year}::${rec.customerCode.toLowerCase()}`,
      rec
    );
    existingByNameYear.set(
      `${rec.year}::${rec.customerName.toLowerCase()}`,
      rec
    );
  }

  const draftMap = new Map<string, MergedRecordDraft>();

  for (const row of normalizedRows) {
    const codeKey = `${row.year}::${row.customerCode.toLowerCase()}`;
    const nameKey = `${row.year}::${row.customerName.toLowerCase()}`;

    const matchedExisting =
      mode === 'merge'
        ? existingByCodeYear.get(codeKey) || existingByNameYear.get(nameKey)
        : undefined;

    const draftKey = matchedExisting ? `id::${matchedExisting.id}` : codeKey;
    let draft = draftMap.get(draftKey);

    if (!draft) {
      if (matchedExisting) {
        draft = {
          action: 'unchanged',
          existingId: matchedExisting.id,
          customerCode: row.customerCode || matchedExisting.customerCode,
          customerName: row.customerName || matchedExisting.customerName,
          contact: row.contact || matchedExisting.contact,
          unitInfo: row.unitInfo || matchedExisting.unitInfo,
          technicianName:
            row.technicianName || matchedExisting.technicianName || '',
          year: row.year,
          requiredServices: row.year === '2025' ? 2 : 1,
          service1Done: matchedExisting.service1Done,
          service1Date: matchedExisting.service1Date,
          service2Done:
            row.year === '2025' ? matchedExisting.service2Done : false,
          service2Date:
            row.year === '2025' ? matchedExisting.service2Date : '',
          notes: row.notes || matchedExisting.notes,
          newlyCompletedSlots: 0,
        };
      } else {
        draft = {
          action: 'insert',
          customerCode: row.customerCode,
          customerName: row.customerName,
          contact: row.contact,
          unitInfo: row.unitInfo,
          technicianName: row.technicianName,
          year: row.year,
          requiredServices: row.year === '2025' ? 2 : 1,
          service1Done: false,
          service1Date: '',
          service2Done: false,
          service2Date: '',
          notes: row.notes,
          newlyCompletedSlots: 0,
        };
      }
      draftMap.set(draftKey, draft);
    }

    if (row.contact) draft.contact = row.contact;
    if (row.unitInfo) draft.unitInfo = row.unitInfo;
    if (row.technicianName) draft.technicianName = row.technicianName;
    if (row.notes) draft.notes = row.notes;

    const prevS1 = draft.service1Done;
    const prevS2 = draft.service2Done;
    const prevS1Date = draft.service1Date;
    const prevS2Date = draft.service2Date;

    if (row.service1Done !== undefined) {
      draft.service1Done = row.service1Done;
      draft.service1Date = row.service1Done
        ? row.service1Date || draft.service1Date || feedDate
        : '';
    }
    if (draft.year === '2025' && row.service2Done !== undefined) {
      draft.service2Done = row.service2Done;
      draft.service2Date = row.service2Done
        ? row.service2Date || draft.service2Date || feedDate
        : '';
    }

    if (draft.year === '2026') {
      draft.service2Done = false;
      draft.service2Date = '';
    }

    if (!prevS1 && draft.service1Done) draft.newlyCompletedSlots += 1;
    if (!prevS2 && draft.service2Done) draft.newlyCompletedSlots += 1;

    if (draft.action !== 'insert') {
      const changed =
        prevS1 !== draft.service1Done ||
        prevS2 !== draft.service2Done ||
        prevS1Date !== draft.service1Date ||
        prevS2Date !== draft.service2Date ||
        (matchedExisting &&
          (draft.customerName !== matchedExisting.customerName ||
            draft.contact !== matchedExisting.contact ||
            draft.unitInfo !== matchedExisting.unitInfo ||
            draft.technicianName !== (matchedExisting.technicianName || '') ||
            draft.notes !== matchedExisting.notes));
      if (changed) {
        draft.action = 'update';
      }
    }
  }

  const drafts = Array.from(draftMap.values());
  let insertedCount = 0;
  let updatedCount = 0;
  let unchangedCount = 0;
  let servicesMarkedDone = 0;

  for (const d of drafts) {
    if (d.action === 'insert') insertedCount += 1;
    else if (d.action === 'update') updatedCount += 1;
    else unchangedCount += 1;
    servicesMarkedDone += d.newlyCompletedSlots;
  }

  return {
    drafts,
    warnings,
    totalInputRows: normalizedRows.length,
    insertedCount,
    updatedCount,
    unchangedCount,
    servicesMarkedDone,
  };
}

export function downloadSampleTemplate(): void {
  const wb = XLSX.utils.book_new();

  const masterRows = [
    {
      'Customer Code': 'SV-2501',
      'Customer Name': 'Ramesh Auto Works',
      Contact: '9876543210',
      'Unit / Location': 'Jaipur · Unit A',
      Technician: 'Suresh Verma',
      Year: '2025',
      '1st Service Status': 'Done',
      '1st Service Date': '2025-07-14',
      '2nd Service Status': 'Done',
      '2nd Service Date': getTodayISO(),
      Notes: 'Both services complete',
    },
    {
      'Customer Code': 'SV-2502',
      'Customer Name': 'Mahavir Agro Traders',
      Contact: '9829011223',
      'Unit / Location': 'Kota · Sector 4',
      Technician: 'Anil Sharma',
      Year: '2025',
      '1st Service Status': 'Done',
      '1st Service Date': '2025-08-22',
      '2nd Service Status': 'Pending',
      '2nd Service Date': '',
      Notes: '2nd service scheduled this week',
    },
    {
      'Customer Code': 'SV-2601',
      'Customer Name': 'Surya Logistics Pvt Ltd',
      Contact: '9911223344',
      'Unit / Location': 'Delhi · Okhla',
      Technician: 'Manoj Patel',
      Year: '2026',
      '1st Service Status': 'Done',
      '1st Service Date': getTodayISO(),
      '2nd Service Status': '',
      '2nd Service Date': '',
      Notes: '2026 annual service done',
    },
    {
      'Customer Code': 'SV-2602',
      'Customer Name': 'Narmada Dairy Farm',
      Contact: '9755443322',
      'Unit / Location': 'Indore · Zone 2',
      Technician: 'Suresh Verma',
      Year: '2026',
      '1st Service Status': 'Pending',
      '1st Service Date': '',
      '2nd Service Status': '',
      '2nd Service Date': '',
      Notes: 'Due for 2026 service',
    },
  ];

  const dailyFeedRows = [
    {
      'Customer Code': 'SV-2502',
      'Customer Name': 'Mahavir Agro Traders',
      Technician: 'Anil Sharma',
      Year: '2025',
      'Service Slot': '2nd',
      Status: 'Done',
      'Service Date': getTodayISO(),
      Notes: 'Completed today by field team',
    },
    {
      'Customer Code': 'SV-2602',
      'Customer Name': 'Narmada Dairy Farm',
      Technician: 'Suresh Verma',
      Year: '2026',
      'Service Slot': '1st',
      Status: 'Done',
      'Service Date': getTodayISO(),
      Notes: 'Completed on site',
    },
  ];

  const wsMaster = XLSX.utils.json_to_sheet(masterRows);
  const wsDaily = XLSX.utils.json_to_sheet(dailyFeedRows);
  XLSX.utils.book_append_sheet(wb, wsMaster, 'Master_2025_26');
  XLSX.utils.book_append_sheet(wb, wsDaily, 'Daily_Log_Feed');
  XLSX.writeFile(wb, 'SevaTrack_2025_26_Template.xlsx');
}

export function exportDashboardWorkbook(
  records: ServiceRecord[],
  stats: DashboardStats,
  technicians: TechnicianPerformance[] = []
): void {
  const wb = XLSX.utils.book_new();
  const today = getTodayISO();

  const summaryRows = [
    { Metric: 'Report Date', Value: today },
    { Metric: 'Service Calls Done Today', Value: stats.todayCompletedServices },
    { Metric: 'Total Customers (2025 + 2026)', Value: stats.totalCustomers },
    { Metric: 'Overall Services Required', Value: stats.totalServicesAll },
    { Metric: 'Overall Services Completed', Value: stats.completedServicesAll },
    { Metric: 'Overall Services Pending', Value: stats.pendingServicesAll },
    { Metric: 'Overall Completion %', Value: `${stats.overallCompletionRate}%` },
    { Metric: '2025 Customers (2 Services Each)', Value: stats.customers2025 },
    { Metric: '2025 Total Services Required', Value: stats.totalServices2025 },
    { Metric: '2025 Services Completed', Value: stats.completedServices2025 },
    { Metric: '2025 Services Pending', Value: stats.pendingServices2025 },
    { Metric: '2025 Customers Completed (2/2)', Value: stats.fullyCompletedCustomers2025 },
    { Metric: '2025 Customers Partial (1/2)', Value: stats.partialCustomers2025 },
    { Metric: '2025 Customers Not Started (0/2)', Value: stats.notStartedCustomers2025 },
    { Metric: '2026 Customers (1 Service Each)', Value: stats.customers2026 },
    { Metric: '2026 Services Completed', Value: stats.completedServices2026 },
    { Metric: '2026 Services Pending', Value: stats.pendingServices2026 },
  ];

  const rows2025 = records
    .filter((r) => r.year === '2025')
    .map((r) => {
      const st = computeRecordStatus(r);
      return {
        'Customer Code': r.customerCode,
        'Customer Name': r.customerName,
        Contact: r.contact,
        'Unit / Location': r.unitInfo,
        Technician: r.technicianName || 'Unassigned',
        '1st Service': r.service1Done ? 'Done' : 'Pending',
        '1st Service Date': r.service1Date || '-',
        '2nd Service': r.service2Done ? 'Done' : 'Pending',
        '2nd Service Date': r.service2Date || '-',
        'Done / Total': `${st.completedCount}/2`,
        'Remaining Pending': st.pendingCount,
        Status: st.statusLabel,
        Notes: r.notes,
      };
    });

  const rows2026 = records
    .filter((r) => r.year === '2026')
    .map((r) => {
      const st = computeRecordStatus(r);
      return {
        'Customer Code': r.customerCode,
        'Customer Name': r.customerName,
        Contact: r.contact,
        'Unit / Location': r.unitInfo,
        Technician: r.technicianName || 'Unassigned',
        Status: r.service1Done ? 'Completed' : 'Pending',
        'Service Date': r.service1Date || '-',
        'Remaining Pending': st.pendingCount,
        Notes: r.notes,
      };
    });

  const pendingActionRows = records
    .filter((r) => computeRecordStatus(r).pendingCount > 0)
    .map((r) => {
      const st = computeRecordStatus(r);
      return {
        Year: r.year,
        'Customer Code': r.customerCode,
        'Customer Name': r.customerName,
        Contact: r.contact,
        'Unit / Location': r.unitInfo,
        Technician: r.technicianName || 'Unassigned',
        'Services Done': `${st.completedCount}/${r.requiredServices}`,
        'Services Pending': st.pendingCount,
        'Last Done Date': st.latestServiceDate || 'None yet',
        Status: st.statusLabel,
      };
    });

  const techRows = technicians.map((t) => ({
    'Technician Name': t.technicianName,
    Phone: t.phone || '-',
    'Done Today': t.callsDoneToday,
    'Daily Target': t.dailyTarget,
    'Daily Target Left': t.dailyTargetLeft,
    'Total Calls Done': t.callsDoneTotal,
    'Cycle Target': t.cycleTarget,
    'Cycle Target Left': t.cycleTargetLeft,
    'Assigned Customers': t.assignedCustomers,
    'Assigned Calls Pending': t.callsLeftAssigned,
  }));

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), 'Summary_2025_26');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows2025), '2025_Tracker_2Services');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows2026), '2026_Tracker_1Service');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(pendingActionRows), 'Pending_Action_List');
  if (techRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(techRows), 'Technician_Summary');
  }

  XLSX.writeFile(wb, `SevaTrack_AutoReport_${today}.xlsx`);
}
