import React, { useEffect, useState } from 'react';
import { CalendarDays, UserCheck, X } from 'lucide-react';
import { getTodayISO } from '../lib/analytics';
import { ManualRecordInput } from '../lib/serviceStore';
import { ServiceRecord, ServiceYear } from '../types/service';

interface RecordModalProps {
  isOpen: boolean;
  editingRecord: ServiceRecord | null;
  defaultYear?: ServiceYear;
  knownTechnicians?: string[];
  onClose: () => void;
  onSave: (input: ManualRecordInput, existing?: ServiceRecord | null) => Promise<void>;
}

export function RecordModal({
  isOpen,
  editingRecord,
  defaultYear = '2025',
  knownTechnicians = [],
  onClose,
  onSave,
}: RecordModalProps) {
  const [customerCode, setCustomerCode] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [contact, setContact] = useState('');
  const [unitInfo, setUnitInfo] = useState('');
  const [technicianName, setTechnicianName] = useState('');
  const [year, setYear] = useState<ServiceYear>(defaultYear);
  const [service1Done, setService1Done] = useState(false);
  const [service1Date, setService1Date] = useState('');
  const [service2Done, setService2Done] = useState(false);
  const [service2Date, setService2Date] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingRecord) {
      setCustomerCode(editingRecord.customerCode);
      setCustomerName(editingRecord.customerName);
      setContact(editingRecord.contact);
      setUnitInfo(editingRecord.unitInfo);
      setTechnicianName(editingRecord.technicianName || '');
      setYear(editingRecord.year);
      setService1Done(editingRecord.service1Done);
      setService1Date(editingRecord.service1Date);
      setService2Done(editingRecord.service2Done);
      setService2Date(editingRecord.service2Date);
      setNotes(editingRecord.notes);
    } else {
      setCustomerCode('');
      setCustomerName('');
      setContact('');
      setUnitInfo('');
      setTechnicianName('');
      setYear(defaultYear);
      setService1Done(false);
      setService1Date('');
      setService2Done(false);
      setService2Date('');
      setNotes('');
    }
    setError(null);
  }, [isOpen, editingRecord, defaultYear]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setError('Customer name is required.');
      return;
    }
    const finalCode =
      customerCode.trim() ||
      `${year}-${customerName
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '-')
        .slice(0, 16)}`;

    setSaving(true);
    setError(null);
    try {
      await onSave(
        {
          customerCode: finalCode,
          customerName: customerName.trim(),
          contact: contact.trim(),
          unitInfo: unitInfo.trim(),
          technicianName: technicianName.trim(),
          year,
          service1Done,
          service1Date: service1Done ? service1Date || getTodayISO() : '',
          service2Done: year === '2025' ? service2Done : false,
          service2Date:
            year === '2025' && service2Done
              ? service2Date || getTodayISO()
              : '',
          notes: notes.trim(),
        },
        editingRecord
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg overflow-hidden max-h-[92vh] overflow-y-auto shadow-xl">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              {editingRecord
                ? 'Modify Customer Service Record'
                : 'Add Customer Service Record'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {year === '2025'
                ? '2025 schedule tracks 2 services (1st & 2nd)'
                : '2026 schedule tracks 1 annual service'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Service Year Cohort
              </label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setYear('2025')}
                  className={`py-2 text-xs font-medium rounded-md transition-colors ${
                    year === '2025'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  2025 (2x)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setYear('2026');
                    setService2Done(false);
                    setService2Date('');
                  }}
                  className={`py-2 text-xs font-medium rounded-md transition-colors ${
                    year === '2026'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  2026 (1x)
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Customer Code / ID
              </label>
              <input
                type="text"
                value={customerCode}
                onChange={(e) => setCustomerCode(e.target.value)}
                placeholder="e.g. SV-2501"
                maxLength={60}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700 font-mono-tabular"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Customer / Party Name *
            </label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. Ramesh Auto Works"
              maxLength={140}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Contact / Mobile
              </label>
              <input
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="9876543210"
                maxLength={40}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700 font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                <span className="inline-flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                  Assigned Technician
                </span>
              </label>
              <input
                type="text"
                list="known-technicians-list"
                value={technicianName}
                onChange={(e) => setTechnicianName(e.target.value)}
                placeholder="e.g. Suresh Verma"
                maxLength={100}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700"
              />
              <datalist id="known-technicians-list">
                {knownTechnicians.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Unit / Location / Machine
            </label>
            <input
              type="text"
              value={unitInfo}
              onChange={(e) => setUnitInfo(e.target.value)}
              placeholder="Jaipur · Unit A"
              maxLength={140}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
              <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
              Service Completion &amp; Dates
            </div>

            <div className="flex items-center justify-between gap-4 p-3 rounded-lg bg-slate-50 border border-slate-200/80">
              <label className="inline-flex items-center gap-2.5 text-xs font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={service1Done}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setService1Done(checked);
                    if (checked && !service1Date) setService1Date(getTodayISO());
                    if (!checked) setService1Date('');
                  }}
                  className="w-4 h-4 rounded border-slate-300 text-sky-700 focus:ring-sky-700"
                />
                {year === '2025' ? '1st Service Completed' : '2026 Service Completed'}
              </label>
              <input
                type="date"
                value={service1Date}
                disabled={!service1Done}
                onChange={(e) => setService1Date(e.target.value)}
                className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white disabled:bg-slate-100 disabled:text-slate-400 font-mono-tabular"
              />
            </div>

            {year === '2025' && (
              <div className="flex items-center justify-between gap-4 p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                <label className="inline-flex items-center gap-2.5 text-xs font-medium text-slate-800">
                  <input
                    type="checkbox"
                    checked={service2Done}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setService2Done(checked);
                      if (checked && !service2Date) setService2Date(getTodayISO());
                      if (!checked) setService2Date('');
                    }}
                    className="w-4 h-4 rounded border-slate-300 text-sky-700 focus:ring-sky-700"
                  />
                  2nd Service Completed
                </label>
                <input
                  type="date"
                  value={service2Date}
                  disabled={!service2Done}
                  onChange={(e) => setService2Date(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white disabled:bg-slate-100 disabled:text-slate-400 font-mono-tabular"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Notes / Remarks
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional remarks"
              maxLength={300}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#0B1220] rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors"
            >
              {saving ? 'Saving...' : editingRecord ? 'Save Changes' : 'Add Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
