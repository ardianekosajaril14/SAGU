import React, { useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Printer,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  buildDefaultExportConfig,
  downloadExcelDocument,
  downloadPdfDocument,
  downloadWordDocument,
  type PrintableDocumentPayload,
} from '../../lib/exportUtils';
import type { DocumentExportConfig, UserProfile } from '../../types/sagu';

interface DocumentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  payload: PrintableDocumentPayload;
  profile: UserProfile | null;
  allowExcel?: boolean;
  onExportLogged?: (format: string, title: string) => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  isOpen,
  onClose,
  payload,
  profile,
  allowExcel = true,
  onExportLogged,
}) => {
  const [editablePayload, setEditablePayload] = useState<PrintableDocumentPayload>(payload);
  const [config, setConfig] = useState<DocumentExportConfig>(() =>
    buildDefaultExportConfig(profile),
  );
  const [showSettings, setShowSettings] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  React.useEffect(() => {
    setEditablePayload(payload);
  }, [payload]);

  if (!isOpen) return null;

  const handlePdf = async () => {
    setBusy('pdf');
    try {
      await downloadPdfDocument(editablePayload, profile, config);
      onExportLogged?.('PDF', editablePayload.title);
    } finally {
      setBusy(null);
    }
  };

  const handleWord = async () => {
    setBusy('word');
    try {
      await downloadWordDocument(editablePayload, profile, config);
      onExportLogged?.('Word', editablePayload.title);
    } finally {
      setBusy(null);
    }
  };

  const handleExcel = () => {
    setBusy('excel');
    try {
      downloadExcelDocument(editablePayload);
      onExportLogged?.('Excel', editablePayload.title);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-2 sm:p-4">
      <div className="flex flex-col w-full max-w-5xl max-h-[94vh] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 no-print">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Pratinjau & Ekspor Dokumen
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sunting judul atau bagian dokumen sebelum mencetak atau mengunduh
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSettings((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Pengaturan Halaman
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              Cetak Langsung
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={handlePdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#173A67] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5" />
              {busy === 'pdf' ? 'Memproses...' : 'Unduh PDF'}
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={handleWord}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-600 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5" />
              {busy === 'word' ? 'Memproses...' : 'Unduh Word'}
            </button>
            {allowExcel && (
              <button
                type="button"
                disabled={busy !== null}
                onClick={handleExcel}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Unduh Excel
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
              aria-label="Tutup pratinjau"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Page Config Drawer */}
        {showSettings && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-sky-50/70 dark:bg-slate-800/60 no-print">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Orientasi Kertas
              </label>
              <select
                value={config.orientation}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    orientation: e.target.value as 'portrait' | 'landscape',
                  }))
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="portrait">Portrait (Tegak)</option>
                <option value="landscape">Landscape (Mendatar)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Margin (mm)
              </label>
              <input
                type="number"
                min={10}
                max={30}
                value={config.marginMm}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, marginMm: Number(e.target.value) || 15 }))
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Tempat Pengesahan
              </label>
              <input
                type="text"
                value={config.approvalPlace}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, approvalPlace: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Tanggal Pengesahan
              </label>
              <input
                type="text"
                value={config.approvalDate}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, approvalDate: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="flex flex-col justify-center gap-1.5 pt-2">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showKopSekolah}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, showKopSekolah: e.target.checked }))
                  }
                />
                Tampilkan Kop Sekolah
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showSignatures}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, showSignatures: e.target.checked }))
                  }
                />
                Tampilkan Tanda Tangan
              </label>
            </div>
          </div>
        )}

        {/* Paper Sheet Canvas */}
        <div className="flex-1 overflow-y-auto bg-slate-200 dark:bg-slate-950 p-4 sm:p-8">
          <div
            className={`mx-auto bg-white text-slate-900 shadow-lg border border-slate-300 p-6 sm:p-10 ${
              config.orientation === 'landscape' ? 'max-w-4xl' : 'max-w-3xl'
            }`}
          >
            {config.showKopSekolah && (
              <div className="border-b-4 border-double border-slate-900 pb-3 mb-5 text-center">
                <div className="text-base font-bold uppercase tracking-wide">
                  {profile?.schoolName || 'SATUAN PENDIDIKAN'}
                </div>
                <div className="text-xs text-slate-700 mt-1">
                  {[
                    profile?.npsn ? `NPSN: ${profile.npsn}` : '',
                    profile?.educationLevel ? `Jenjang: ${profile.educationLevel}` : '',
                    profile?.schoolAddress || '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              </div>
            )}

            <div className="text-center mb-5">
              <input
                type="text"
                value={editablePayload.title}
                onChange={(e) =>
                  setEditablePayload((p) => ({ ...p, title: e.target.value }))
                }
                className="w-full text-center text-base font-bold uppercase tracking-wide bg-transparent border-b border-transparent hover:border-slate-300 focus:border-sky-600 focus:outline-none px-2 py-0.5"
              />
              {editablePayload.subtitle && (
                <p className="text-xs text-slate-600 mt-1">{editablePayload.subtitle}</p>
              )}
            </div>

            <div className="mb-5 text-xs text-slate-700 space-y-1 bg-slate-50 p-3 rounded border border-slate-200">
              {(editablePayload.metaLines || []).map((m, idx) => (
                <div key={idx}>{m}</div>
              ))}
              <div>
                Guru: <strong>{profile?.displayName || '-'}</strong>
                {profile?.nip ? ` (NIP. ${profile.nip})` : ''}
              </div>
              <div>
                Tahun Pelajaran: {profile?.activeAcademicYear || '-'} · Semester:{' '}
                {profile?.activeSemester || '-'}
              </div>
            </div>

            <div className="space-y-5">
              {editablePayload.sections.map((sec, sIdx) => (
                <div key={sIdx} className="space-y-2">
                  <h4 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-1">
                    {sec.heading}
                  </h4>
                  {sec.paragraphs?.map((para, pIdx) => (
                    <textarea
                      key={pIdx}
                      value={para}
                      rows={Math.min(8, Math.max(2, Math.ceil(para.length / 90)))}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditablePayload((prev) => {
                          const next = [...prev.sections];
                          const paras = [...(next[sIdx].paragraphs || [])];
                          paras[pIdx] = val;
                          next[sIdx] = { ...next[sIdx], paragraphs: paras };
                          return { ...prev, sections: next };
                        });
                      }}
                      className="w-full text-xs leading-relaxed text-slate-800 bg-transparent border border-transparent hover:border-slate-200 focus:border-sky-500 focus:outline-none rounded p-1 resize-y"
                    />
                  ))}
                  {sec.table && sec.table.headers.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#0F294A] text-white">
                            {sec.table.headers.map((h, hIdx) => (
                              <th
                                key={hIdx}
                                className="border border-slate-400 px-2.5 py-1.5 text-left font-semibold"
                              >
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {sec.table.rows.map((row, rIdx) => (
                            <tr key={rIdx} className="even:bg-slate-50">
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className="border border-slate-300 px-2.5 py-1.5 align-top"
                                >
                                  {String(cell ?? '')}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {config.showSignatures && (
              <div className="mt-10 grid grid-cols-2 gap-8 text-xs text-slate-800">
                <div>
                  <p>Mengetahui,</p>
                  <p>Kepala Sekolah</p>
                  <div className="h-16" />
                  <p className="font-bold underline">
                    {profile?.headmasterName || '_______________________'}
                  </p>
                  <p>{profile?.headmasterNip ? `NIP. ${profile.headmasterNip}` : 'NIP. -'}</p>
                </div>
                <div>
                  <p>
                    {config.approvalPlace || 'Indonesia'}, {config.approvalDate}
                  </p>
                  <p>Guru Mata Pelajaran / Kelas</p>
                  <div className="h-16" />
                  <p className="font-bold underline">
                    {profile?.displayName || '_______________________'}
                  </p>
                  <p>{profile?.nip ? `NIP. ${profile.nip}` : 'NIP. -'}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
