import React, { useState } from 'react';
import { FileText, Trash2, Wand2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSaguData } from '../../context/SaguDataContext';
import type { PrintableDocumentPayload } from '../../lib/exportUtils';
import type { ProtaItem } from '../../types/sagu';
import { DocumentPreviewModal } from '../common/DocumentPreviewModal';

export const ProtaView: React.FC = () => {
  const { profile } = useAuth();
  const { learningSequences, annualPrograms, createRecord, deleteRecord } = useSaguData();

  const [title, setTitle] = useState(`Program Tahunan ${profile?.subjectsTaught || 'IPA'}`);
  const [subjectName, setSubjectName] = useState(profile?.subjectsTaught || 'Ilmu Pengetahuan Alam');
  const [gradeLevel, setGradeLevel] = useState('VII');
  const [effectiveWeeks, setEffectiveWeeks] = useState(36);
  const [hoursPerWeek, setHoursPerWeek] = useState(4);
  const [items, setItems] = useState<ProtaItem[]>([]);
  const [previewPayload, setPreviewPayload] = useState<PrintableDocumentPayload | null>(null);

  const generateFromAtp = () => {
    const seq = learningSequences[0];
    if (!seq) return;
    const generated: ProtaItem[] = seq.items.map((it, idx) => ({
      order: idx + 1,
      tpText: `${it.tpCode}: ${it.tpText}`,
      coreMaterial: it.material,
      semester: it.semester || (idx % 2 === 0 ? 'Ganjil' : 'Genap'),
      hoursAllocation: it.hoursAllocation || 4,
      notes: 'Sesuai kalender pendidikan',
    }));
    setItems(generated);
  };

  const saveProta = async () => {
    if (items.length === 0) return;
    const totalHours = items.reduce((a, b) => a + (Number(b.hoursAllocation) || 0), 0);
    await createRecord(
      'annualPrograms',
      'prota',
      {
        title,
        subjectName,
        gradeLevel,
        academicYear: profile?.activeAcademicYear || '2026/2027',
        effectiveWeeks,
        hoursPerWeek,
        items,
        totalHours,
      },
      { docType: 'Prota', title, module: 'Prota' },
    );
  };

  const openPrint = (t: string, rows: ProtaItem[], subj: string, gr: string, wk: number, jp: number) => {
    setPreviewPayload({
      title: t,
      subtitle: `Program Tahunan (Prota) — ${subj}`,
      metaLines: [
        `Kelas: ${gr}`,
        `Minggu Efektif: ${wk} Minggu · Jam Pelajaran: ${jp} JP/Minggu (Total ${wk * jp} JP/Tahun)`,
      ],
      excelSheetName: 'Prota',
      sections: [
        {
          heading: 'Distribusi Materi & Alokasi Waktu Tahunan',
          table: {
            headers: ['No', 'Tujuan Pembelajaran', 'Materi Pokok', 'Semester', 'Alokasi Waktu', 'Keterangan'],
            rows: rows.map((r, i) => [
              i + 1,
              r.tpText,
              r.coreMaterial,
              r.semester,
              `${r.hoursAllocation} JP`,
              r.notes,
            ]),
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
              Program Tahunan (Prota)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Generate otomatis dari data ATP dan atur alokasi minggu efektif serta jam pelajaran.
            </p>
          </div>
          <button
            type="button"
            onClick={generateFromAtp}
            disabled={learningSequences.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Generate dari ATP
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul Prota"
            className="lg:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={subjectName}
            onChange={(e) => setSubjectName(e.target.value)}
            placeholder="Mata Pelajaran"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <div>
            <label className="block text-[10px] text-slate-500">Minggu Efektif / Tahun</label>
            <input
              type="number"
              value={effectiveWeeks}
              onChange={(e) => setEffectiveWeeks(Number(e.target.value) || 36)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-mono-num"
            />
          </div>
          <div>
            <label className="block text-[10px] text-slate-500">JP / Minggu</label>
            <input
              type="number"
              value={hoursPerWeek}
              onChange={(e) => setHoursPerWeek(Number(e.target.value) || 4)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-mono-num"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                <th className="p-2 text-left">No</th>
                <th className="p-2 text-left">Tujuan Pembelajaran</th>
                <th className="p-2 text-left">Materi Pokok</th>
                <th className="p-2 text-left">Semester</th>
                <th className="p-2 text-left">Alokasi JP</th>
                <th className="p-2 text-left">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500">
                    Klik &ldquo;Generate dari ATP&rdquo; untuk mengisi tabel Prota otomatis.
                  </td>
                </tr>
              ) : (
                items.map((it, idx) => (
                  <tr key={idx}>
                    <td className="p-2 font-mono-num">{idx + 1}</td>
                    <td className="p-2">{it.tpText}</td>
                    <td className="p-2">{it.coreMaterial}</td>
                    <td className="p-2">
                      <select
                        value={it.semester}
                        onChange={(e) => {
                          const v = e.target.value;
                          setItems((prev) => prev.map((r, i) => (i === idx ? { ...r, semester: v } : r)));
                        }}
                        className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-1 text-xs"
                      >
                        <option value="Ganjil">Ganjil</option>
                        <option value="Genap">Genap</option>
                      </select>
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        value={it.hoursAllocation}
                        onChange={(e) => {
                          const v = Number(e.target.value) || 0;
                          setItems((prev) => prev.map((r, i) => (i === idx ? { ...r, hoursAllocation: v } : r)));
                        }}
                        className="w-16 rounded border border-slate-200 dark:border-slate-700 bg-transparent p-1 font-mono-num"
                      />
                    </td>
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
            onClick={() => openPrint(title, items, subjectName, gradeLevel, effectiveWeeks, hoursPerWeek)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium disabled:opacity-50"
          >
            <FileText className="w-3.5 h-3.5" />
            Pratinjau &amp; Cetak
          </button>
          <button
            type="button"
            disabled={items.length === 0}
            onClick={saveProta}
            className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173A67] disabled:opacity-50"
          >
            Simpan Prota
          </button>
        </div>
      </section>

      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <h3 className="text-sm font-bold mb-3">Arsip Prota Tersimpan ({annualPrograms.length})</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {annualPrograms.map((p) => (
            <div key={p.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold">{p.title}</div>
                <div className="text-[11px] text-slate-500">
                  {p.subjectName} · {p.effectiveWeeks || 36} Minggu Efektif · {p.totalHours || 0} JP
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    openPrint(
                      p.title,
                      p.items,
                      p.subjectName,
                      p.gradeLevel || '-',
                      p.effectiveWeeks || 36,
                      p.hoursPerWeek || 4,
                    )
                  }
                  className="rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Cetak / Ekspor
                </button>
                <button
                  type="button"
                  onClick={() => deleteRecord('annualPrograms', p.id)}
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
