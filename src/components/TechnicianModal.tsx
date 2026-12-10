import React, { useEffect, useState } from 'react';
import { Target, X } from 'lucide-react';
import { TechnicianTargetInput } from '../lib/serviceStore';
import { TechnicianTarget } from '../types/service';

interface TechnicianModalProps {
  isOpen: boolean;
  editingTarget: TechnicianTarget | null;
  presetName?: string;
  onClose: () => void;
  onSave: (
    input: TechnicianTargetInput,
    existing?: TechnicianTarget | null
  ) => Promise<void>;
}

export function TechnicianModal({
  isOpen,
  editingTarget,
  presetName = '',
  onClose,
  onSave,
}: TechnicianModalProps) {
  const [technicianName, setTechnicianName] = useState('');
  const [phone, setPhone] = useState('');
  const [dailyTarget, setDailyTarget] = useState('5');
  const [cycleTarget, setCycleTarget] = useState('30');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingTarget) {
      setTechnicianName(editingTarget.technicianName);
      setPhone(editingTarget.phone);
      setDailyTarget(String(editingTarget.dailyTarget));
      setCycleTarget(String(editingTarget.cycleTarget));
      setNotes(editingTarget.notes);
    } else {
      setTechnicianName(presetName);
      setPhone('');
      setDailyTarget('5');
      setCycleTarget('30');
      setNotes('');
    }
    setError(null);
  }, [isOpen, editingTarget, presetName]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!technicianName.trim()) {
      setError('Technician name is required.');
      return;
    }
    const daily = Math.max(0, Math.min(1000, Number(dailyTarget) || 0));
    const cycle = Math.max(0, Math.min(10000, Number(cycleTarget) || 0));

    setSaving(true);
    setError(null);
    try {
      await onSave(
        {
          technicianName: technicianName.trim(),
          phone: phone.trim(),
          dailyTarget: daily,
          cycleTarget: cycle,
          notes: notes.trim(),
        },
        editingTarget
      );
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save technician target.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center">
              <Target className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                {editingTarget ? 'Modify Technician Target' : 'Set Technician Target'}
              </h3>
              <p className="text-xs text-slate-500">
                Track daily &amp; 2025–26 cycle targets by name
              </p>
            </div>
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

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Technician Name *
            </label>
            <input
              type="text"
              required
              value={technicianName}
              onChange={(e) => setTechnicianName(e.target.value)}
              placeholder="e.g. Suresh Verma"
              maxLength={100}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Phone / Contact
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9810011220"
              maxLength={40}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700 font-mono-tabular"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Daily Call Target
              </label>
              <input
                type="number"
                min={0}
                max={1000}
                value={dailyTarget}
                onChange={(e) => setDailyTarget(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700 font-mono-tabular"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                2025–26 Cycle Target
              </label>
              <input
                type="number"
                min={0}
                max={10000}
                value={cycleTarget}
                onChange={(e) => setCycleTarget(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700 font-mono-tabular"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Zone / Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. North Zone field technician"
              maxLength={300}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#0B1220] rounded-lg hover:bg-slate-800 disabled:opacity-60"
            >
              {saving
                ? 'Saving...'
                : editingTarget
                  ? 'Save Changes'
                  : 'Save Target'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
