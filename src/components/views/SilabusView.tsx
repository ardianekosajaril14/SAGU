import React, { useState } from 'react';
import { FileText, Trash2, Wand2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSaguData } from '../../context/SaguDataContext';
import type { PrintableDocumentPayload } from '../../lib/exportUtils';
import type { SyllabusItem } from '../../types/sagu';
import { DocumentPreviewModal } from '../common/DocumentPreviewModal';

export const SilabusView: React.FC = () => {
  const { profile } = useAuth();
  const { learningSequences, learningOutcomes, learningObjectives, syllabi, createRecord, deleteRecord } = useSaguData();

  const [title, setTitle] = useState(`Silabus ${profile?.subjectsTaught || 'Ilmu Pengetahuan Alam'}`);
  const [subjectName, setSubjectName] = useState(profile?.subjectsTaught || 'Ilmu Pengetahuan Alam');
  const [phase, setPhase] = useState('D');
  const [gradeLevel, setGradeLevel] = useState('VII');
  const [semester, setSemester] = useState(profile?.activeSemester || 'Ganjil');
  const [items, setItems] = useState<SyllabusItem[]>([]);
  const [previewPayload, setPreviewPayload] = useState<PrintableDocumentPayload | null>(null);

  const generateSilabus = () => {
    const seq = learningSequences[0];
    if (seq) {
      setItems(
        seq.items.map((it) => ({
          cp: it.cpText,
          tp: `${it.tpCode}: ${it.tpText}`,
          material: it.material,
          activities: 'Mengamati fenomena, berdiskusi kelompok, melakukan penyelidikan, dan mempresentasikan hasil.',
          assessment: 'Asesmen formatif (observasi & LKPD) dan sumatif lingkup materi',
          hoursAllocation: `${it.hoursAllocation} JP`,
          resources: 'Buku Paket Kemendikbudristek, LKPD, Lingkungan Sekitar',
        })),
      );
      return;
    }
    const cp = learningOutcomes[0]?.description || '-';
    setItems(
      learningObjectives.map((tp) => ({
        cp,
        tp: `${tp.code}: ${tp.description}`,
        material: tp.coreMaterial || '-',
        activities: 'Pembelajaran aktif berbasis masalah dan diskusi kolaboratif.',
        assessment: 'Tes tulis, penugasan, dan observasi kinerja',
        hoursAllocation: `${tp.hoursAllocation || 4} JP`,
        resources: 'Buku Teks Utama dan Sumber Digital Sekolah',
      })),
    );
  };

  const saveSilabus = async () => {
    if (items.length === 0) return;
    await createRecord(
      'syllabi',
      'sil',
      {
        title,
        schoolName: profile?.schoolName || 'Satuan Pendidikan',
        subjectName,
        phase,
        gradeLevel,
        semester,
        items,
      },
      { docType: 'Silabus', title, module: 'Silabus' },
    );
  };

  const openPrint = (t: string, rows: SyllabusItem[], subj: string, ph: string, gr: string, sem: string) => {
    setPreviewPayload({
      title: t,
      subtitle: `Silabus Pembelajaran — ${subj}`,
      metaLines: [
        `Sekolah: ${profile?.schoolName || '-'}`,
        `Kelas / Fase: ${gr} / ${ph} · Semester: ${sem}`,
      ],
      excelSheetName: 'Silabus',
      sections: [
        {
          heading: 'Matriks Silabus Pembelajaran',
          table: {
            headers: ['CP', 'TP', 'Materi', 'Kegiatan Pembelajaran', 'Asesmen', 'Alokasi Waktu', 'Sumber Belajar'],
            rows: rows.map((r) => [
              r.cp,
              r.tp,
              r.material,
              r.activities,
              r.assessment,
              r.hoursAllocation,
              r.resources,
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
            <h2 className="text-base font-bold">Silabus Pembelajaran</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Susun silabus otomatis dari data CP, TP, dan ATP lengkap dengan kegiatan, asesmen, dan sumber belajar.
            </p>
          </div>
          <button
            type="button"
            onClick={generateSilabus}
            disabled={learningSequences.length === 0 && learningObjectives.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Generate dari CP / TP / ATP
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul Silabus"
            className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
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
        </div>

        <div className="space-y-3">
          {items.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-500">
              Klik &ldquo;Generate dari CP / TP / ATP&rdquo; untuk membangun matriks silabus.
            </div>
          ) : (
            items.map((it, idx) => (
              <div key={idx} className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-xs">
                <div className="font-bold text-[#0F294A] dark:text-sky-400">
                  {idx + 1}. {it.tp} ({it.hoursAllocation})
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">Materi Pembelajaran</label>
                    <input
                      type="text"
                      value={it.material}
                      onChange={(e) => {
                        const v = e.target.value;
                        setItems((prev) => prev.map((r, i) => (i === idx ? { ...r, material: v } : r)));
                      }}
                      className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">Sumber Belajar</label>
                    <input
                      type="text"
                      value={it.resources}
                      onChange={(e) => {
                        const v = e.target.value;
                        setItems((prev) => prev.map((r, i) => (i === idx ? { ...r, resources: v } : r)));
                      }}
                      className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">Kegiatan Pembelajaran</label>
                    <textarea
                      rows={2}
                      value={it.activities}
                      onChange={(e) => {
                        const v = e.target.value;
                        setItems((prev) => prev.map((r, i) => (i === idx ? { ...r, activities: v } : r)));
                      }}
                      className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">Asesmen</label>
                    <textarea
                      rows={2}
                      value={it.assessment}
                      onChange={(e) => {
                        const v = e.target.value;
                        setItems((prev) => prev.map((r, i) => (i === idx ? { ...r, assessment: v } : r)));
                      }}
                      className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5"
                    />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            disabled={items.length === 0}
            onClick={() => openPrint(title, items, subjectName, phase, gradeLevel, semester)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium disabled:opacity-50"
          >
            <FileText className="w-3.5 h-3.5" />
            Pratinjau &amp; Cetak
          </button>
          <button
            type="button"
            disabled={items.length === 0}
            onClick={saveSilabus}
            className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173A67] disabled:opacity-50"
          >
            Simpan Silabus
          </button>
        </div>
      </section>

      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <h3 className="text-sm font-bold mb-3">Arsip Silabus ({syllabi.length})</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {syllabi.map((s) => (
            <div key={s.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold">{s.title}</div>
                <div className="text-[11px] text-slate-500">
                  {s.subjectName} · Kelas {s.gradeLevel || '-'} · {s.items.length} Unit
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openPrint(s.title, s.items, s.subjectName, s.phase || '-', s.gradeLevel || '-', s.semester || '-')}
                  className="rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Cetak / Ekspor
                </button>
                <button type="button" onClick={() => deleteRecord('syllabi', s.id)} className="p-1.5 text-rose-500">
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
