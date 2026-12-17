import React, { useState } from 'react';
import { FileText, Trash2, Wand2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSaguData } from '../../context/SaguDataContext';
import type { PrintableDocumentPayload } from '../../lib/exportUtils';
import type { PromesItem } from '../../types/sagu';
import { DocumentPreviewModal } from '../common/DocumentPreviewModal';

export const PromesView: React.FC = () => {
  const { profile } = useAuth();
  const { annualPrograms, learningSequences, semesterPrograms, createRecord, deleteRecord } = useSaguData();

  const [title, setTitle] = useState(`Program Semester ${profile?.activeSemester || 'Ganjil'}`);
  const [subjectName, setSubjectName] = useState(profile?.subjectsTaught || 'Ilmu Pengetahuan Alam');
  const [semester, setSemester] = useState(profile?.activeSemester || 'Ganjil');
  const [effectiveWeeks, setEffectiveWeeks] = useState(18);
  const [assessmentNotes, setAssessmentNotes] = useState('STS dilaksanakan Minggu ke-10; SAS dilaksanakan Minggu ke-18.');
  const [items, setItems] = useState<PromesItem[]>([]);
  const [previewPayload, setPreviewPayload] = useState<PrintableDocumentPayload | null>(null);

  const generatePromes = () => {
    const months =
      semester === 'Ganjil'
        ? ['Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
        : ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni'];

    const sourceProta = annualPrograms[0];
    const sourceAtp = learningSequences[0];
    const rawItems = sourceProta
      ? sourceProta.items.filter((i) => !i.semester || i.semester === semester).map((i) => ({
          tpText: i.tpText,
          material: i.coreMaterial,
          jp: i.hoursAllocation,
        }))
      : sourceAtp
      ? sourceAtp.items.map((i) => ({
          tpText: `${i.tpCode}: ${i.tpText}`,
          material: i.material,
          jp: i.hoursAllocation,
        }))
      : [];

    const generated: PromesItem[] = rawItems.map((row, idx) => ({
      month: months[idx % months.length],
      week: `Minggu ${(idx % 4) + 1}`,
      tpText: row.tpText,
      material: row.material,
      hoursAllocation: row.jp || 4,
      notes: idx === rawItems.length - 1 ? 'Asesmen Sumatif / Persiapan STS-SAS' : 'Tatap Muka',
    }));
    setItems(generated);
  };

  const savePromes = async () => {
    if (items.length === 0) return;
    await createRecord(
      'semesterPrograms',
      'promes',
      {
        title,
        subjectName,
        gradeLevel: 'VII',
        academicYear: profile?.activeAcademicYear || '2026/2027',
        semester,
        effectiveWeeks,
        items,
        assessmentNotes,
      },
      { docType: 'Promes', title, module: 'Promes' },
    );
  };

  const openPrint = (t: string, rows: PromesItem[], subj: string, sem: string, notes: string) => {
    setPreviewPayload({
      title: t,
      subtitle: `Program Semester (Promes) — ${subj}`,
      metaLines: [`Semester: ${sem}`, `Catatan Asesmen: ${notes}`],
      excelSheetName: 'Promes',
      sections: [
        {
          heading: 'Jadwal & Pembagian Materi Per Bulan',
          table: {
            headers: ['Bulan', 'Minggu', 'Tujuan Pembelajaran', 'Materi', 'Alokasi Waktu', 'Keterangan'],
            rows: rows.map((r) => [r.month, r.week, r.tpText, r.material, `${r.hoursAllocation} JP`, r.notes]),
          },
        },
      ],
    });
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Program Semester (Promes)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Generate otomatis dari Prota dan ATP dengan pembagian bulan, minggu efektif, dan jadwal asesmen.
            </p>
          </div>
          <button
            type="button"
            onClick={generatePromes}
            disabled={annualPrograms.length === 0 && learningSequences.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Generate dari Prota / ATP
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul Promes"
            className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <select
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          >
            <option value="Ganjil">Semester Ganjil</option>
            <option value="Genap">Semester Genap</option>
          </select>
          <input
            type="number"
            value={effectiveWeeks}
            onChange={(e) => setEffectiveWeeks(Number(e.target.value) || 18)}
            placeholder="Minggu Efektif"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono-num"
          />
        </div>

        <input
          type="text"
          value={assessmentNotes}
          onChange={(e) => setAssessmentNotes(e.target.value)}
          placeholder="Jadwal kegiatan asesmen (STS, SAS, Sumatif Lingkup Materi)..."
          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
        />

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                <th className="p-2 text-left">Bulan</th>
                <th className="p-2 text-left">Minggu</th>
                <th className="p-2 text-left">Tujuan Pembelajaran</th>
                <th className="p-2 text-left">Materi</th>
                <th className="p-2 text-left">JP</th>
                <th className="p-2 text-left">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500">
                    Klik &ldquo;Generate dari Prota / ATP&rdquo; untuk menyusun Promes otomatis.
                  </td>
                </tr>
              ) : (
                items.map((it, idx) => (
                  <tr key={idx}>
                    <td className="p-2">
                      <input
                        type="text"
                        value={it.month}
                        onChange={(e) => {
                          const v = e.target.value;
                          setItems((prev) => prev.map((r, i) => (i === idx ? { ...r, month: v } : r)));
                        }}
                        className="w-24 rounded border border-slate-200 dark:border-slate-700 bg-transparent p-1"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="text"
                        value={it.week}
                        onChange={(e) => {
                          const v = e.target.value;
                          setItems((prev) => prev.map((r, i) => (i === idx ? { ...r, week: v } : r)));
                        }}
                        className="w-24 rounded border border-slate-200 dark:border-slate-700 bg-transparent p-1"
                      />
                    </td>
                    <td className="p-2">{it.tpText}</td>
                    <td className="p-2">{it.material}</td>
                    <td className="p-2 font-mono-num">{it.hoursAllocation} JP</td>
                    <td className="p-2">
                      <input
                        type="text"
                        value={it.notes}
                        onChange={(e) => {
                          const v = e.target.value;
                          setItems((prev) => prev.map((r, i) => (i === idx ? { ...r, notes: v } : r)));
                        }}
                        className="w-full rounded border border-slate-200 dark:border-slate-700 bg-transparent p-1"
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            disabled={items.length === 0}
            onClick={() => openPrint(title, items, subjectName, semester, assessmentNotes)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium disabled:opacity-50"
          >
            <FileText className="w-3.5 h-3.5" />
            Pratinjau &amp; Cetak
          </button>
          <button
            type="button"
            disabled={items.length === 0}
            onClick={savePromes}
            className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173A67] disabled:opacity-50"
          >
            Simpan Promes
          </button>
        </div>
      </section>

      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <h3 className="text-sm font-bold mb-3">Arsip Promes Tersimpan ({semesterPrograms.length})</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {semesterPrograms.map((p) => (
            <div key={p.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold">{p.title}</div>
                <div className="text-[11px] text-slate-500">
                  {p.subjectName} · Semester {p.semester} · {p.items.length} Baris
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openPrint(p.title, p.items, p.subjectName, p.semester, p.assessmentNotes || '')}
                  className="rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Cetak / Ekspor
                </button>
                <button
                  type="button"
                  onClick={() => deleteRecord('semesterPrograms', p.id)}
                  className="p-1.5 text-rose-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {previewPayload && (
        <DocumentPreviewModal
          isOpen={true}
          onClose={() => setPreviewPayload(null)}
          payload={previewPayload}
          profile={profile}
        />
      )}
    </div>
  );
};
