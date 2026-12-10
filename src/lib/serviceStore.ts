import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ServiceRecord,
  ServiceYear,
  TechnicianTarget,
  UploadBatch,
} from '../types/service';
import { getTodayISO } from './analytics';
import { MergedRecordDraft } from './excelEngine';
import { db, handleFirestoreError, OperationType } from './firebase';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function ensureUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName: (user.displayName || 'Workspace Owner').slice(0, 120),
        email: (user.email || '').slice(0, 160),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName: (user.displayName || 'Workspace Owner').slice(0, 120),
        email: (user.email || '').slice(0, 160),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchServiceRecords(
  uid: string
): Promise<ServiceRecord[]> {
  const path = 'serviceRecords';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(1000)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        customerCode: String(data.customerCode ?? ''),
        customerName: String(data.customerName ?? ''),
        contact: String(data.contact ?? ''),
        unitInfo: String(data.unitInfo ?? ''),
        year: data.year === '2026' ? '2026' : '2025',
        requiredServices: data.year === '2026' ? 1 : 2,
        service1Done: Boolean(data.service1Done),
        service1Date: String(data.service1Date ?? ''),
        service2Done: data.year === '2026' ? false : Boolean(data.service2Done),
        service2Date: data.year === '2026' ? '' : String(data.service2Date ?? ''),
        notes: String(data.notes ?? ''),
        technicianName: String(data.technicianName ?? ''),
        lastUpdatedSource:
          data.lastUpdatedSource === 'excel' || data.lastUpdatedSource === 'sample'
            ? data.lastUpdatedSource
            : 'manual',
        lastExcelDate: String(data.lastExcelDate ?? ''),
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchTechnicianTargets(
  uid: string
): Promise<TechnicianTarget[]> {
  const path = 'technicianTargets';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        technicianName: String(data.technicianName ?? ''),
        phone: String(data.phone ?? ''),
        dailyTarget: Number(data.dailyTarget ?? 0),
        cycleTarget: Number(data.cycleTarget ?? 0),
        notes: String(data.notes ?? ''),
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchUploadBatches(uid: string): Promise<UploadBatch[]> {
  const path = 'uploadBatches';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        fileName: String(data.fileName ?? ''),
        uploadDate: String(data.uploadDate ?? ''),
        mode: (data.mode === 'replace' ? 'replace' : 'merge') as 'merge' | 'replace',
        totalRows: Number(data.totalRows ?? 0),
        insertedCount: Number(data.insertedCount ?? 0),
        updatedCount: Number(data.updatedCount ?? 0),
        servicesMarkedDone: Number(data.servicesMarkedDone ?? 0),
        createdAt: data.createdAt,
      };
    });
    return list.sort((a, b) => b.uploadDate.localeCompare(a.uploadDate));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface ManualRecordInput {
  customerCode: string;
  customerName: string;
  contact: string;
  unitInfo: string;
  technicianName: string;
  year: ServiceYear;
  service1Done: boolean;
  service1Date: string;
  service2Done: boolean;
  service2Date: string;
  notes: string;
}

export async function createServiceRecord(
  uid: string,
  input: ManualRecordInput
): Promise<string> {
  const id = makeSafeId('srv');
  const path = `serviceRecords/${id}`;
  const is2025 = input.year === '2025';
  try {
    await setDoc(doc(db, 'serviceRecords', id), {
      ownerId: uid,
      customerCode: input.customerCode.trim().slice(0, 60),
      customerName: input.customerName.trim().slice(0, 140),
      contact: input.contact.trim().slice(0, 40),
      unitInfo: input.unitInfo.trim().slice(0, 140),
      technicianName: input.technicianName.trim().slice(0, 100),
      year: input.year,
      requiredServices: is2025 ? 2 : 1,
      service1Done: input.service1Done,
      service1Date: input.service1Done ? input.service1Date.slice(0, 20) : '',
      service2Done: is2025 ? input.service2Done : false,
      service2Date:
        is2025 && input.service2Done ? input.service2Date.slice(0, 20) : '',
      notes: input.notes.trim().slice(0, 300),
      lastUpdatedSource: 'manual',
      lastExcelDate: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleServiceSlot(
  record: ServiceRecord,
  slot: 1 | 2,
  done: boolean,
  date: string
): Promise<void> {
  const path = `serviceRecords/${record.id}`;
  const cleanDate = done ? (date || getTodayISO()).slice(0, 20) : '';
  const payload =
    slot === 1
      ? {
          service1Done: done,
          service1Date: cleanDate,
          lastUpdatedSource: 'manual',
          updatedAt: serverTimestamp(),
        }
      : {
          service2Done: record.year === '2025' ? done : false,
          service2Date: record.year === '2025' ? cleanDate : '',
          lastUpdatedSource: 'manual',
          updatedAt: serverTimestamp(),
        };

  try {
    await updateDoc(doc(db, 'serviceRecords', record.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCustomerDetails(
  record: ServiceRecord,
  input: ManualRecordInput
): Promise<void> {
  const path = `serviceRecords/${record.id}`;
  const is2025 = input.year === '2025';
  try {
    await updateDoc(doc(db, 'serviceRecords', record.id), {
      customerCode: input.customerCode.trim().slice(0, 60),
      customerName: input.customerName.trim().slice(0, 140),
      contact: input.contact.trim().slice(0, 40),
      unitInfo: input.unitInfo.trim().slice(0, 140),
      technicianName: input.technicianName.trim().slice(0, 100),
      year: input.year,
      requiredServices: is2025 ? 2 : 1,
      service1Done: input.service1Done,
      service1Date: input.service1Done ? input.service1Date.slice(0, 20) : '',
      service2Done: is2025 ? input.service2Done : false,
      service2Date:
        is2025 && input.service2Done ? input.service2Date.slice(0, 20) : '',
      notes: input.notes.trim().slice(0, 300),
      lastUpdatedSource: 'manual',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteServiceRecord(recordId: string): Promise<void> {
  const path = `serviceRecords/${recordId}`;
  try {
    await deleteDoc(doc(db, 'serviceRecords', recordId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAllServiceRecords(
  records: ServiceRecord[]
): Promise<void> {
  const CHUNK_SIZE = 400;
  try {
    for (let i = 0; i < records.length; i += CHUNK_SIZE) {
      const chunk = records.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const r of chunk) {
        batch.delete(doc(db, 'serviceRecords', r.id));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'serviceRecords');
  }
}

export interface TechnicianTargetInput {
  technicianName: string;
  phone: string;
  dailyTarget: number;
  cycleTarget: number;
  notes: string;
}

export async function createTechnicianTarget(
  uid: string,
  input: TechnicianTargetInput
): Promise<string> {
  const id = makeSafeId('tech');
  const path = `technicianTargets/${id}`;
  try {
    await setDoc(doc(db, 'technicianTargets', id), {
      ownerId: uid,
      technicianName: input.technicianName.trim().slice(0, 100),
      phone: input.phone.trim().slice(0, 40),
      dailyTarget: Math.min(1000, Math.max(0, Math.round(input.dailyTarget))),
      cycleTarget: Math.min(10000, Math.max(0, Math.round(input.cycleTarget))),
      notes: input.notes.trim().slice(0, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTechnicianTarget(
  target: TechnicianTarget,
  input: TechnicianTargetInput
): Promise<void> {
  const path = `technicianTargets/${target.id}`;
  try {
    await updateDoc(doc(db, 'technicianTargets', target.id), {
      technicianName: input.technicianName.trim().slice(0, 100),
      phone: input.phone.trim().slice(0, 40),
      dailyTarget: Math.min(1000, Math.max(0, Math.round(input.dailyTarget))),
      cycleTarget: Math.min(10000, Math.max(0, Math.round(input.cycleTarget))),
      notes: input.notes.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTechnicianTarget(targetId: string): Promise<void> {
  const path = `technicianTargets/${targetId}`;
  try {
    await deleteDoc(doc(db, 'technicianTargets', targetId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function applyExcelBatch(
  uid: string,
  drafts: MergedRecordDraft[],
  fileName: string,
  uploadDate: string,
  mode: 'merge' | 'replace',
  existingRecords: ServiceRecord[],
  totalInputRows: number,
  insertedCount: number,
  updatedCount: number,
  servicesMarkedDone: number
): Promise<void> {
  const ops: Array<() => Promise<void>> = [];

  type BatchItem =
    | { type: 'delete'; id: string }
    | { type: 'insert'; draft: MergedRecordDraft }
    | { type: 'update'; draft: MergedRecordDraft }
    | { type: 'log'; id: string };

  const items: BatchItem[] = [];

  if (mode === 'replace') {
    for (const oldRec of existingRecords) {
      items.push({ type: 'delete', id: oldRec.id });
    }
  }

  for (const d of drafts) {
    if (d.action === 'insert') {
      items.push({ type: 'insert', draft: d });
    } else if (d.action === 'update' && d.existingId) {
      items.push({ type: 'update', draft: d });
    }
  }

  const batchLogId = makeSafeId('batch');
  items.push({ type: 'log', id: batchLogId });

  const CHUNK_SIZE = 400;
  for (let i = 0; i < items.length; i += CHUNK_SIZE) {
    const chunk = items.slice(i, i + CHUNK_SIZE);
    ops.push(async () => {
      const batch = writeBatch(db);
      for (const item of chunk) {
        if (item.type === 'delete') {
          batch.delete(doc(db, 'serviceRecords', item.id));
        } else if (item.type === 'insert') {
          const id = makeSafeId('srv');
          const d = item.draft;
          batch.set(doc(db, 'serviceRecords', id), {
            ownerId: uid,
            customerCode: d.customerCode.slice(0, 60),
            customerName: d.customerName.slice(0, 140),
            contact: d.contact.slice(0, 40),
            unitInfo: d.unitInfo.slice(0, 140),
            technicianName: d.technicianName.slice(0, 100),
            year: d.year,
            requiredServices: d.year === '2025' ? 2 : 1,
            service1Done: d.service1Done,
            service1Date: d.service1Done ? d.service1Date.slice(0, 20) : '',
            service2Done: d.year === '2025' ? d.service2Done : false,
            service2Date:
              d.year === '2025' && d.service2Done
                ? d.service2Date.slice(0, 20)
                : '',
            notes: d.notes.slice(0, 300),
            lastUpdatedSource: 'excel',
            lastExcelDate: uploadDate.slice(0, 20),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else if (item.type === 'update' && item.draft.existingId) {
          const d = item.draft;
          batch.update(doc(db, 'serviceRecords', d.existingId!), {
            customerCode: d.customerCode.slice(0, 60),
            customerName: d.customerName.slice(0, 140),
            contact: d.contact.slice(0, 40),
            unitInfo: d.unitInfo.slice(0, 140),
            technicianName: d.technicianName.slice(0, 100),
            year: d.year,
            requiredServices: d.year === '2025' ? 2 : 1,
            service1Done: d.service1Done,
            service1Date: d.service1Done ? d.service1Date.slice(0, 20) : '',
            service2Done: d.year === '2025' ? d.service2Done : false,
            service2Date:
              d.year === '2025' && d.service2Done
                ? d.service2Date.slice(0, 20)
                : '',
            notes: d.notes.slice(0, 300),
            lastUpdatedSource: 'excel',
            lastExcelDate: uploadDate.slice(0, 20),
            updatedAt: serverTimestamp(),
          });
        } else if (item.type === 'log') {
          batch.set(doc(db, 'uploadBatches', item.id), {
            ownerId: uid,
            fileName: fileName.slice(0, 160),
            uploadDate: uploadDate.slice(0, 20),
            mode,
            totalRows: Math.min(10000, Math.max(0, Math.round(totalInputRows))),
            insertedCount: Math.min(10000, Math.max(0, Math.round(insertedCount))),
            updatedCount: Math.min(10000, Math.max(0, Math.round(updatedCount))),
            servicesMarkedDone: Math.min(
              20000,
              Math.max(0, Math.round(servicesMarkedDone))
            ),
            createdAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
    });
  }

  try {
    for (const runChunk of ops) {
      await runChunk();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'serviceRecords');
  }
}

export async function seedSampleRecords(uid: string): Promise<void> {
  const today = getTodayISO();
  const sampleData: Array<{
    customerCode: string;
    customerName: string;
    contact: string;
    unitInfo: string;
    technicianName: string;
    year: ServiceYear;
    service1Done: boolean;
    service1Date: string;
    service2Done: boolean;
    service2Date: string;
    notes: string;
  }> = [
    {
      customerCode: 'SV-2501',
      customerName: 'Ramesh Auto Works',
      contact: '9876543210',
      unitInfo: 'Jaipur · Unit A',
      technicianName: 'Suresh Verma',
      year: '2025',
      service1Done: true,
      service1Date: '2025-07-12',
      service2Done: true,
      service2Date: today,
      notes: 'Both 2025 services completed',
    },
    {
      customerCode: 'SV-2502',
      customerName: 'Mahavir Agro Traders',
      contact: '9829011223',
      unitInfo: 'Kota · Sector 4',
      technicianName: 'Anil Sharma',
      year: '2025',
      service1Done: true,
      service1Date: '2025-09-05',
      service2Done: false,
      service2Date: '',
      notes: '1st service done, 2nd pending',
    },
    {
      customerCode: 'SV-2503',
      customerName: 'Apex Cold Storage',
      contact: '9811022334',
      unitInfo: 'Bhopal · Industrial Area',
      technicianName: 'Suresh Verma',
      year: '2025',
      service1Done: true,
      service1Date: '2025-06-21',
      service2Done: true,
      service2Date: '2026-11-18',
      notes: 'Both cycles verified',
    },
    {
      customerCode: 'SV-2504',
      customerName: 'Kisan Flour Mill',
      contact: '9765432109',
      unitInfo: 'Udaipur · NH-8',
      technicianName: 'Manoj Patel',
      year: '2025',
      service1Done: false,
      service1Date: '',
      service2Done: false,
      service2Date: '',
      notes: 'Awaiting 1st & 2nd service',
    },
    {
      customerCode: 'SV-2505',
      customerName: 'Vardhman Textiles',
      contact: '9898112233',
      unitInfo: 'Surat · Ring Road',
      technicianName: 'Anil Sharma',
      year: '2025',
      service1Done: true,
      service1Date: '2025-10-08',
      service2Done: false,
      service2Date: '',
      notes: '2nd service scheduled',
    },
    {
      customerCode: 'SV-2601',
      customerName: 'Surya Logistics Pvt Ltd',
      contact: '9911223344',
      unitInfo: 'Delhi · Okhla Phase 2',
      technicianName: 'Manoj Patel',
      year: '2026',
      service1Done: true,
      service1Date: today,
      service2Done: false,
      service2Date: '',
      notes: '2026 service completed today',
    },
    {
      customerCode: 'SV-2602',
      customerName: 'Narmada Dairy Farm',
      contact: '9755443322',
      unitInfo: 'Indore · Zone 2',
      technicianName: 'Suresh Verma',
      year: '2026',
      service1Done: false,
      service1Date: '',
      service2Done: false,
      service2Date: '',
      notes: '2026 service pending',
    },
    {
      customerCode: 'SV-2603',
      customerName: 'Bharat Steel Fabricators',
      contact: '9833221100',
      unitInfo: 'Pune · Chakan MIDC',
      technicianName: 'Anil Sharma',
      year: '2026',
      service1Done: true,
      service1Date: '2026-12-03',
      service2Done: false,
      service2Date: '',
      notes: 'Completed on 03 Dec',
    },
    {
      customerCode: 'SV-2604',
      customerName: 'Shree Ganesh Motors',
      contact: '9822334455',
      unitInfo: 'Nagpur · Hingna',
      technicianName: 'Manoj Patel',
      year: '2026',
      service1Done: false,
      service1Date: '',
      service2Done: false,
      service2Date: '',
      notes: 'Pending follow-up',
    },
  ];

  const sampleTargets = [
    {
      technicianName: 'Suresh Verma',
      phone: '9810011220',
      dailyTarget: 3,
      cycleTarget: 6,
      notes: 'North & Central Zone',
    },
    {
      technicianName: 'Anil Sharma',
      phone: '9820033440',
      dailyTarget: 2,
      cycleTarget: 5,
      notes: 'West Zone',
    },
    {
      technicianName: 'Manoj Patel',
      phone: '9830055660',
      dailyTarget: 2,
      cycleTarget: 4,
      notes: 'Metro & South Zone',
    },
  ];

  const batch = writeBatch(db);
  for (const row of sampleData) {
    const id = makeSafeId('smp');
    batch.set(doc(db, 'serviceRecords', id), {
      ownerId: uid,
      customerCode: row.customerCode,
      customerName: row.customerName,
      contact: row.contact,
      unitInfo: row.unitInfo,
      technicianName: row.technicianName,
      year: row.year,
      requiredServices: row.year === '2025' ? 2 : 1,
      service1Done: row.service1Done,
      service1Date: row.service1Date,
      service2Done: row.year === '2025' ? row.service2Done : false,
      service2Date: row.year === '2025' ? row.service2Date : '',
      notes: row.notes,
      lastUpdatedSource: 'sample',
      lastExcelDate: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const t of sampleTargets) {
    const id = makeSafeId('tchs');
    batch.set(doc(db, 'technicianTargets', id), {
      ownerId: uid,
      technicianName: t.technicianName,
      phone: t.phone,
      dailyTarget: t.dailyTarget,
      cycleTarget: t.cycleTarget,
      notes: t.notes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'serviceRecords');
  }
}
