import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import { formatDisplayDate, getTodayISO } from '../lib/analytics';
import {
  buildMergePreview,
  downloadSampleTemplate,
  ExcelColumnMapping,
  ExcelSheetLayout,
  ParsedWorkbook,
  readExcelFile,
} from '../lib/excelEngine';
import { ServiceRecord, ServiceYear, UploadBatch } from '../types/service';

interface ExcelFeedPanelProps {
  existingRecords: ServiceRecord[];
  batches: UploadBatch[];
  onApplyBatch: (
    fileName: string,
    uploadDate: string,
    mode: 'merge' | 'replace',
    preview: ReturnType<typeof buildMergePreview>
  ) => Promise<void>;
}

export function ExcelFeedPanel({
  existingRecords,
  batches,
  onApplyBatch,
}: ExcelFeedPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsed, setParsed] = useState<ParsedWorkbook | null>(null);
  const [layout, setLayout] = useState<ExcelSheetLayout>('master');
  const [mapping, setMapping] = useState<ExcelColumnMapping | null>(null);
  const [defaultYear, setDefaultYear] = useState<ServiceYear>('2025');
  const [feedDate, setFeedDate] = useState<string>(getTodayISO());
  const [syncMode, setSyncMode] = useState<'merge' | 'replace'>('merge');
  const [showMapper, setShowMapper] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [parsingError, setParsingError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const handleFileSelected = async (file: File) => {
    setParsingError(null);
    setSuccessBanner(null);
    try {
      const wb = await readExcelFile(file);
      setSelectedFile(file);
      setParsed(wb);
      setLayout(wb.detectedLayout);
      setMapping(wb.mapping);
    } catch (err) {
      setParsingError(
        err instanceof Error
          ? err.message
          : 'Could not read Excel file. Please ensure it is a valid .xlsx, .xls, or .csv file.'
      );
    }
  };

  const handleSheetChange = async (sheetName: string) => {
    if (!selectedFile) return;
    try {
      const wb = await readExcelFile(selectedFile, sheetName);
      setParsed(wb);
      setLayout(wb.detectedLayout);
      setMapping(wb.mapping);
    } catch (err) {
      setParsingError(
        err instanceof Error ? err.message : 'Failed to switch sheet.'
      );
    }
  };

  const preview = useMemo(() => {
    if (!parsed || !mapping) return null;
    return buildMergePreview(
      parsed.rawRows,
      mapping,
      layout,
      defaultYear,
      feedDate,
      syncMode,
      existingRecords
    );
  }, [parsed, mapping, layout, defaultYear, feedDate, syncMode, existingRecords]);

  const handleCommit = async () => {
    if (!parsed || !preview) return;
    setApplying(true);
    setParsingError(null);
    try {
      await onApplyBatch(parsed.fileName, feedDate, syncMode, preview);
      setSuccessBanner(
        `Applied "${parsed.fileName}" (${formatDisplayDate(feedDate)}): ${preview.insertedCount} added, ${preview.updatedCount} updated, ${preview.servicesMarkedDone} services newly marked completed.`
      );
      setParsed(null);
      setSelectedFile(null);
      setMapping(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setParsingError(
        err instanceof Error
          ? err.message
          : 'Failed to save Excel feed to database.'
      );
    } finally {
      setApplying(false);
    }
  };

  const updateMapField = (key: keyof ExcelColumnMapping, value: string) => {
    setMapping((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  return (
    <div className="space-y-6">
      {/* Guided 3-Step Workflow Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="flex items-start gap-3">
          <span className="font-mono-tabular text-xs font-bold text-slate-900 bg-slate-100 w-6 h-6 rounded-md flex items-center justify-center shrink-0">
            01
          </span>
          <div>
            <div className="text-xs font-semibold text-slate-900">
              Upload Daily Excel Sheet
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Drop any .xlsx, .xls, or .csv sheet (Master or Daily Log format)
            </div>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <span className="font-mono-tabular text-xs font-bold text-slate-900 bg-slate-100 w-6 h-6 rounded-md flex items-center justify-center shrink-0">
            02
          </span>
          <div>
            <div className="text-xs font-semibold text-slate-900">
              Preview Auto-Merge Diff
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Verify new customers, updates, and 2025/2026 service dates
            </div>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <span className="font-mono-tabular text-xs font-bold text-slate-900 bg-slate-100 w-6 h-6 rounded-md flex items-center justify-center shrink-0">
            03
          </span>
          <div>
            <div className="text-xs font-semibold text-slate-900">
              Auto-Update Dashboard
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Pending counts, today&apos;s calls, and technician targets update instantly
            </div>
          </div>
        </div>
      </div>

      {/* Upload Dropzone Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Daily Excel Feed &amp; Auto-Reconciliation
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Existing completion dates stay intact when merging daily logs
            </p>
          </div>
          <button
            type="button"
            onClick={downloadSampleTemplate}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Download Excel Template
          </button>
        </div>

        {successBanner && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
            <span>{successBanner}</span>
          </div>
        )}

        {parsingError && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-700" />
            <span>{parsingError}</span>
          </div>
        )}

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const f = e.dataTransfer.files?.[0];
            if (f) handleFileSelected(f);
          }}
          className={`border-2 border-dashed rounded-2xl p-10 text-center transition-colors ${
            isDragging
              ? 'border-sky-600 bg-sky-50/70'
              : 'border-slate-300 bg-slate-50/60 hover:bg-slate-50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFileSelected(f);
            }}
            className="hidden"
            id="excel-file-input"
          />
          <div className="w-12 h-12 rounded-xl bg-[#0B1220] text-sky-400 flex items-center justify-center mx-auto mb-3.5">
            <Upload className="w-5 h-5" />
          </div>
          <div className="text-sm font-medium text-slate-900">
            Drop today&apos;s Excel file here, or{' '}
            <label
              htmlFor="excel-file-input"
              className="text-sky-700 hover:text-sky-900 underline cursor-pointer font-semibold"
            >
              browse from computer
            </label>
          </div>
          <p className="text-xs text-slate-500 mt-1.5">
            Supports Master sheets (1st/2nd Service columns) and Daily Log sheets (Service Slot + Date + Technician)
          </p>
        </div>

        {/* Parsed Workbook Preview & Controls */}
        {parsed && mapping && preview && (
          <div className="pt-5 border-t border-slate-200 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-xs">
                <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                <span className="font-semibold text-slate-900">
                  {parsed.fileName}
                </span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-600 font-mono-tabular">
                  {parsed.rawRows.length} rows detected
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowMapper((s) => !s)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {showMapper ? 'Hide Column Mapper' : 'Adjust Column Mapping'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {parsed.sheetNames.length > 1 && (
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Excel Sheet Tab
                  </label>
                  <select
                    value={parsed.selectedSheet}
                    onChange={(e) => handleSheetChange(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    {parsed.sheetNames.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Feed Date (Fallback Date)
                </label>
                <input
                  type="date"
                  value={feedDate}
                  onChange={(e) => setFeedDate(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg font-mono-tabular"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Default Year (If Missing)
                </label>
                <select
                  value={defaultYear}
                  onChange={(e) => setDefaultYear(e.target.value as ServiceYear)}
                  className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="2025">2025 (2 Services)</option>
                  <option value="2026">2026 (1 Service)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Sheet Format
                </label>
                <select
                  value={layout}
                  onChange={(e) => setLayout(e.target.value as ExcelSheetLayout)}
                  className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="master">Master Sheet (1st &amp; 2nd cols)</option>
                  <option value="daily-log">Daily Log (Slot + Date cols)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Update Mode
                </label>
                <select
                  value={syncMode}
                  onChange={(e) =>
                    setSyncMode(e.target.value as 'merge' | 'replace')
                  }
                  className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="merge">Daily Merge (Keep existing)</option>
                  <option value="replace">Full Replace (Overwrite all)</option>
                </select>
              </div>
            </div>

            {showMapper && (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {(
                  [
                    ['customerName', 'Customer Name *'],
                    ['customerCode', 'Customer Code / ID'],
                    ['technicianName', 'Technician Name'],
                    ['year', 'Year (2025 / 2026)'],
                    ['contact', 'Contact / Phone'],
                    ['unitInfo', 'Unit / Location'],
                    ...(layout === 'master'
                      ? [
                          ['service1Status', '1st Service Status'],
                          ['service1Date', '1st Service Date'],
                          ['service2Status', '2nd Service Status'],
                          ['service2Date', '2nd Service Date'],
                        ]
                      : [
                          ['serviceSlot', 'Service Slot (1st / 2nd)'],
                          ['dailyStatus', 'Status (Done / Pending)'],
                          ['dailyDate', 'Service Date'],
                        ]),
                    ['notes', 'Notes'],
                  ] as Array<[keyof ExcelColumnMapping, string]>
                ).map(([field, label]) => (
                  <div key={field}>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      {label}
                    </label>
                    <select
                      value={mapping[field]}
                      onChange={(e) => updateMapField(field, e.target.value)}
                      className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="">-- Not mapped --</option>
                      {parsed.headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            )}

            {/* Reconciliation Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 bg-slate-50/70 border border-slate-200 rounded-xl">
                <div className="text-[11px] text-slate-500">Rows Parsed</div>
                <div className="font-display text-xl font-bold text-slate-900 font-mono-tabular mt-0.5">
                  {preview.totalInputRows}
                </div>
              </div>
              <div className="p-3.5 bg-sky-50/50 border border-sky-200/80 rounded-xl">
                <div className="text-[11px] text-slate-600">New Customers</div>
                <div className="font-display text-xl font-bold text-sky-700 font-mono-tabular mt-0.5">
                  +{preview.insertedCount}
                </div>
              </div>
              <div className="p-3.5 bg-amber-50/50 border border-amber-200/80 rounded-xl">
                <div className="text-[11px] text-slate-600">Existing Updated</div>
                <div className="font-display text-xl font-bold text-amber-700 font-mono-tabular mt-0.5">
                  {preview.updatedCount}
                </div>
              </div>
              <div className="p-3.5 bg-emerald-50/50 border border-emerald-200/80 rounded-xl">
                <div className="text-[11px] text-slate-600">Newly Marked Done</div>
                <div className="font-display text-xl font-bold text-emerald-700 font-mono-tabular mt-0.5">
                  +{preview.servicesMarkedDone}
                </div>
              </div>
            </div>

            {preview.warnings.length > 0 && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                {preview.warnings.join(' ')}
              </div>
            )}

            {/* Preview Table */}
            {preview.drafts.length > 0 && (
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto max-h-72">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold sticky top-0">
                      <tr>
                        <th className="py-2.5 px-3">Action</th>
                        <th className="py-2.5 px-3">Customer</th>
                        <th className="py-2.5 px-3">Technician</th>
                        <th className="py-2.5 px-3">Year</th>
                        <th className="py-2.5 px-3">1st Service</th>
                        <th className="py-2.5 px-3">2nd Service</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {preview.drafts.slice(0, 20).map((d, i) => (
                        <tr key={`${d.customerCode}-${i}`}>
                          <td className="py-2.5 px-3 font-semibold">
                            {d.action === 'insert' ? (
                              <span className="text-sky-700">New</span>
                            ) : d.action === 'update' ? (
                              <span className="text-amber-700">Update</span>
                            ) : (
                              <span className="text-slate-400">No change</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-medium text-slate-900">
                              {d.customerName}
                            </span>
                            <span className="text-slate-400 mx-1.5">·</span>
                            <span className="text-slate-500 font-mono-tabular">
                              {d.customerCode}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-700">
                            {d.technicianName || '—'}
                          </td>
                          <td className="py-2.5 px-3 font-mono-tabular text-slate-700">
                            {d.year}
                          </td>
                          <td className="py-2.5 px-3 font-mono-tabular">
                            {d.service1Done ? (
                              <span className="text-emerald-700">
                                Done ({formatDisplayDate(d.service1Date)})
                              </span>
                            ) : (
                              <span className="text-rose-700">Pending</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 font-mono-tabular">
                            {d.year === '2026' ? (
                              <span className="text-slate-400">N/A (1-service)</span>
                            ) : d.service2Done ? (
                              <span className="text-emerald-700">
                                Done ({formatDisplayDate(d.service2Date)})
                              </span>
                            ) : (
                              <span className="text-rose-700">Pending</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {preview.drafts.length > 20 && (
                  <div className="px-3 py-2 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500">
                    Showing first 20 of {preview.drafts.length} processed customers.
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setParsed(null);
                  setSelectedFile(null);
                  setMapping(null);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={applying || preview.drafts.length === 0}
                onClick={handleCommit}
                className="px-5 py-2 text-xs font-semibold text-white bg-[#0B1220] rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors"
              >
                {applying
                  ? 'Updating Dashboard...'
                  : 'Apply Daily Excel Update'}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Daily Upload History */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Daily Excel Upload History
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Audit log of daily Excel feeds applied to your 2025–26 tracker
            </p>
          </div>
          <span className="text-xs text-slate-500 font-mono-tabular">
            {batches.length} uploads
          </span>
        </div>

        {batches.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No Excel uploads recorded yet. Upload your first daily sheet above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-3 px-4">Feed Date</th>
                  <th className="py-3 px-4">File Name</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4 text-right">Rows</th>
                  <th className="py-3 px-4 text-right">New</th>
                  <th className="py-3 px-4 text-right">Updated</th>
                  <th className="py-3 px-4 text-right">Services Marked Done</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {batches.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono-tabular text-slate-900 font-medium">
                      {formatDisplayDate(b.uploadDate)}
                    </td>
                    <td className="py-3 px-4 text-slate-700">{b.fileName}</td>
                    <td className="py-3 px-4 text-slate-600 capitalize">
                      {b.mode}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-slate-700">
                      {b.totalRows}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-sky-700">
                      +{b.insertedCount}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-amber-700">
                      {b.updatedCount}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular font-semibold text-emerald-700">
                      +{b.servicesMarkedDone}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
