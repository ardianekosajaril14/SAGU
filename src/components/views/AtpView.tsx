import React, { useState } from 'react';
import { ArrowDown, ArrowUp, FileText, Plus, Trash2, Wand2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSaguData } from '../../context/SaguDataContext';
import type { PrintableDocumentPayload } from '../../lib/exportUtils';
import type { AtpItem } from '../../types/sagu';
import { DocumentPreviewModal } from '../common/DocumentPreviewModal';

export const AtpView: React.FC = () => {
  const { profile } = useAuth();
  const { learningOutcomes, learningObjectives, learningSequences, createRecord, deleteRecord } = useSaguData();

  const [title, setTitle] = useState(`ATP ${profile?.subjectsTaught || 'Ilmu Pengetahuan Alam'}`);
  const [subjectName, setSubjectName] = useState(profile?.subjectsTaught || 'Ilmu Pengetahuan Alam');
  const [phase, setPhase] = useState('D');
  const [gradeLevel, setGradeLevel] = useState('VII');
  const [semester, setSemester] = useState(profile?.activeSemester || 'Ganjil');
  const [items, setItems] = useState<AtpItem[]>([]);
  const [previewPayload, setPreviewPayload] = useState<PrintableDocumentPayload | null>(null);

  const generateFromCpTp = () => {
    const generated: AtpItem[] = learningObjectives.map((tp, idx) => {
      const cp = learningOutcomes.find((c) => c.id === tp.outcomeId) || learningOutcomes[0];
      return {
        order: idx + 1,
        cpText: cp?.description || '-',
        tpCode: tp.code,
        tpText: tp.description,
        material: tp.coreMaterial || '-',
        hoursAllocation: tp.hoursAllocation || 4,
        semester: tp.semester || semester,
      };
    });
    setItems(generated);
  };

  const addManualRow = () => {
    setItems((prev) => [
      ...prev,
      {
        order: prev.length + 1,
        cpText: learningOutcomes[0]?.description || '-',
        tpCode: `TP-${prev.length + 1}`,
        tpText: '',
        material: '',
        hoursAllocation: 4,
        semester,
      },
    ]);
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    setItems(copy.map((it, i) => ({ ...it, order: i + 1 })));
  };

  const saveAtp = async () => {
    if (items.length === 0) return;
    const totalHours = items.reduce((acc, it) => acc + (Number(it.hoursAllocation) || 0), 0);
    await createRecord(
      'learningSequences',
      'atp',
      {
        title,
        subjectName,
        phase,
        gradeLevel,
        semester,
        items,
        totalHours,
      },
      { docType: 'ATP', title, module: 'ATP' },
    );
  };

  const openPrintAtp = (seqTitle: string, seqItems: AtpItem[], subj: string, ph: string, gr: string, sem: string) => {
    setPreviewPayload({
      title: seqTitle,
      subtitle: `Alur Tujuan Pembelajaran (ATP) — ${subj}`,
      metaLines: [`Fase / Kelas: ${ph} / ${gr}`, `Semester: ${sem}`],
      excelSheetName: 'ATP',
      sections: [
        {
          heading: 'Tabel Alur Tujuan Pembelajaran',
          table: {
            headers: ['No', 'Capaian Pembelajaran', 'Tujuan Pembelajaran', 'Materi Pembelajaran', 'Alokasi Waktu', 'Semester'],
            rows: seqItems.map((it, idx) => [
              idx + 1,
              it.cpText,
              `${it.tpCode}: ${it.tpText}`,
              it.material,
              `${it.hoursAllocation} JP`,
              it.semester,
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
              Penyusun Alur Tujuan Pembelajaran (ATP)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Susun urutan ATP otomatis dari Bank CP &amp; TP atau tambahkan secara manual.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={generateFromCpTp}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
            >
              <Wand2 className="w-3.5 h-3.5" />
              Otomatis dari CP &amp; TP ({learningObjectives.length})
            </button>
            <button
              type="button"
              onClick={addManualRow}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Baris
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul ATP"
            className="lg:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={subjectName}
            onChange={(e) => setSubjectName(e.target.value)}
            placeholder="Mata Pelajaran"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={gradeLevel}
            onChange={(e) => setGradeLevel(e.target.value)}
            placeholder="Kelas"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <select
            value={phase}
            onChange={(e) => setPhase(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          >
            <option value="A">Fase A</option>
            <option value="B">Fase B</option>
            <option value="C">Fase C</option>
            <option value="D">Fase D</option>
            <option value="E">Fase E</option>
            <option value="F">Fase F</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                <th className="p-2 text-left">No</th>
                <th className="p-2 text-left">Capaian Pembelajaran</th>
                <th className="p-2 text-left">Tujuan Pembelajaran</th>
                <th className="p-2 text-left">Materi</th>
                <th className="p-2 text-left">JP</th>
                <th className="p-2 text-left">Semester</th>
                <th className="p-2 text-right">Urutan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-slate-500">
                    Klik &ldquo;Otomatis dari CP &amp; TP&rdquo; atau &ldquo;Tambah Baris&rdquo; untuk menyusun tabel ATP.
                  </td>
                </tr>
              ) : (
                items.map((it, idx) => (
                  <tr key={idx}>
                    <td className="p-2 font-mono-num">{idx + 1}</td>
                    <td className="p-2">
                      <textarea
                        rows={2}
                        value={it.cpText}
                        onChange={(e) => {
                          const v = e.target.value;
                          setItems((prev) => prev.map((r, i) => (i === idx ? { ...r, cpText: v } : r)));
                        }}
                        className="w-full min-w-[180px] rounded border border-slate-200 dark:border-slate-700 bg-transparent p-1.5 text-xs"
                      />
                    </td>
                    <td className="p-2">
                      <textarea
                        rows={2}
                        value={it.tpText}
                        onChange={(e) => {
                          const v = e.target.value;
                          setItems((prev) => prev.map((r, i) => (i === idx ? { ...r, tpText: v } : r)));
                        }}
                        className="w-full min-w-[180px] rounded border border-slate-200 dark:border-slate-700 bg-transparent p-1.5 text-xs"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="text"
                        value={it.material}
                        onChange={(e) => {
                          const v = e.target.value;
                          setItems((prev) => prev.map((r, i) => (i === idx ? { ...r, material: v } : r)));
                        }}
                        className="w-full min-w-[130px] rounded border border-slate-200 dark:border-slate-700 bg-transparent p-1.5 text-xs"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        value={it.hoursAllocation}
                        onChange={(e) => {
                          const v = Number(e.target.value) || 0;
                          setItems((prev) => prev.map((r, i) => (i === idx ? { ...r, hoursAllocation: v } : r)));
                        }}
                        className="w-16 rounded border border-slate-200 dark:border-slate-700 bg-transparent p-1.5 text-xs font-mono-num"
                      />
                    </td>
                    <td className="p-2">
                      <select
                        value={it.semester}
                        onChange={(e) => {
                          const v = e.target.value;
                          setItems((prev) => prev.map((r, i) => (i === idx ? { ...r, semester: v } : r)));
                        }}
                        className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-1.5 text-xs"
                      >
                        <option value="Ganjil">Ganjil</option>
                        <option value="Genap">Genap</option>
                      </select>
                    </td>
                    <td className="p-2 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => moveItem(idx, -1)} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800">
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => moveItem(idx, 1)} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800">
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1 text-rose-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            disabled={items.length === 0}
            onClick={() => openPrintAtp(title, items, subjectName, phase, gradeLevel, semester)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium disabled:opacity-50"
          >
            <FileText className="w-3.5 h-3.5" />
            Pratinjau &amp; Ekspor Word/PDF
          </button>
          <button
            type="button"
            disabled={items.length === 0}
            onClick={saveAtp}
            className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173A67] disabled:opacity-50"
          >
            Simpan ATP
          </button>
        </div>
      </section>

      {/* Saved ATP List */}
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <h3 className="text-sm font-bold mb-3">Arsip ATP Tersimpan ({learningSequences.length})</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {learningSequences.map((seq) => (
            <div key={seq.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">{seq.title}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {seq.subjectName} · Fase {seq.phase || '-'} · {seq.items.length} TP · {seq.totalHours || 0} JP
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    openPrintAtp(
                      seq.title,
                      seq.items,
                      seq.subjectName,
                      seq.phase || '-',
                      seq.gradeLevel || '-',
                      seq.semester || '-',
                    )
                  }
                  className="rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Cetak / Ekspor
                </button>
                <button
                  type="button"
                  onClick={() => deleteRecord('learningSequences', seq.id)}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 rounded"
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
