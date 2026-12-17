import React, { useMemo, useState } from 'react';
import { FileText, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSaguData } from '../../context/SaguDataContext';
import type { PrintableDocumentPayload } from '../../lib/exportUtils';
import { DocumentPreviewModal } from '../common/DocumentPreviewModal';

export const JournalView: React.FC = () => {
  const { profile } = useAuth();
  const { classes, students, attendances, learningObjectives, teachingJournals, createRecord, deleteRecord } = useSaguData();

  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    classId: classes[0]?.id || '',
    subjectName: profile?.subjectsTaught || 'Ilmu Pengetahuan Alam',
    material: '',
    learningObjective: '',
    activities: '',
    method: 'Diskusi & Tanya Jawab',
    presentCount: students.length,
    totalStudents: students.length,
    notes: '',
    obstacles: '',
    followUp: '',
    reflection: '',
  });
  const [filterMonth, setFilterMonth] = useState('ALL');
  const [previewPayload, setPreviewPayload] = useState<PrintableDocumentPayload | null>(null);

  const handleClassChange = (cid: string) => {
    const total = students.filter((s) => s.classId === cid).length;
    const latestAtt = attendances.find((a) => a.classId === cid && a.date === form.date);
    setForm((f) => ({
      ...f,
      classId: cid,
      totalStudents: total,
      presentCount: latestAtt?.summaryPresent ?? total,
    }));
  };

  const saveJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    const cls = classes.find((c) => c.id === form.classId);
    await createRecord(
      'teachingJournals',
      'jur',
      {
        ...form,
        classId: cls?.id || form.classId || 'default',
        className: cls?.name || '-',
        semester: profile?.activeSemester || 'Ganjil',
        academicYear: profile?.activeAcademicYear || '2026/2027',
      },
      { docType: 'Jurnal Mengajar', title: `Jurnal ${form.date} - ${form.material}`, module: 'Jurnal Mengajar' },
    );
    setForm((f) => ({ ...f, material: '', activities: '', notes: '', obstacles: '', followUp: '', reflection: '' }));
  };

  const filteredJournals = useMemo(() => {
    if (filterMonth === 'ALL') return teachingJournals;
    return teachingJournals.filter((j) => j.date.startsWith(filterMonth));
  }, [teachingJournals, filterMonth]);

  const openPrint = () => {
    setPreviewPayload({
      title: 'Rekapitulasi Jurnal Mengajar Guru',
      subtitle: `${profile?.activeSemester || 'Ganjil'} · Tahun Pelajaran ${profile?.activeAcademicYear || '2026/2027'}`,
      excelSheetName: 'Jurnal_Mengajar',
      sections: [
        {
          heading: 'Catatan Pelaksanaan Pembelajaran',
          table: {
            headers: ['Tanggal', 'Kelas', 'Mapel', 'Materi', 'Hadir', 'Kendala', 'Tindak Lanjut & Refleksi'],
            rows: filteredJournals.map((j) => [
              j.date,
              j.className || '-',
              j.subjectName,
              j.material,
              `${j.presentCount || 0}/${j.totalStudents || 0}`,
              j.obstacles || '-',
              [j.followUp, j.reflection].filter(Boolean).join(' | ') || '-',
            ]),
          },
        },
      ],
    });
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={saveJournal}
        className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">Jurnal Mengajar Harian</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Catat materi, TP, kehadiran siswa otomatis dari presensi, kendala, tindak lanjut, dan refleksi.
            </p>
          </div>
          <button
            type="button"
            onClick={openPrint}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-medium"
          >
            <FileText className="w-3.5 h-3.5" />
            Rekap &amp; Ekspor
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <input
            type="date"
            required
            value={form.date}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <select
            value={form.classId}
            onChange={(e) => handleClassChange(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          >
            <option value="">-- Pilih Kelas --</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                Kelas {c.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={form.subjectName}
            onChange={(e) => setForm((f) => ({ ...f, subjectName: e.target.value }))}
            placeholder="Mata Pelajaran"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <input
            type="text"
            value={form.method}
            onChange={(e) => setForm((f) => ({ ...f, method: e.target.value }))}
            placeholder="Metode Pembelajaran"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              value={form.presentCount}
              onChange={(e) => setForm((f) => ({ ...f, presentCount: Number(e.target.value) || 0 }))}
              className="w-1/2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 font-mono-num"
              title="Siswa Hadir"
            />
            <span className="text-slate-400">/</span>
            <input
              type="number"
              value={form.totalStudents}
              onChange={(e) => setForm((f) => ({ ...f, totalStudents: Number(e.target.value) || 0 }))}
              className="w-1/2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 font-mono-num"
              title="Total Siswa"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <input
            type="text"
            required
            value={form.material}
            onChange={(e) => setForm((f) => ({ ...f, material: e.target.value }))}
            placeholder="Materi Pokok Pembelajaran *"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <select
            value={form.learningObjective}
            onChange={(e) => setForm((f) => ({ ...f, learningObjective: e.target.value }))}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          >
            <option value="">-- Pilih Tujuan Pembelajaran (Opsional) --</option>
            {learningObjectives.map((tp) => (
              <option key={tp.id} value={`${tp.code}: ${tp.description}`}>
                {tp.code} — {tp.description.slice(0, 80)}
              </option>
            ))}
          </select>
          <textarea
            rows={2}
            value={form.activities}
            onChange={(e) => setForm((f) => ({ ...f, activities: e.target.value }))}
            placeholder="Ringkasan Kegiatan Pembelajaran..."
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
          />
          <textarea
            rows={2}
            value={form.obstacles}
            onChange={(e) => setForm((f) => ({ ...f, obstacles: e.target.value }))}
            placeholder="Kendala Pembelajaran..."
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
          />
          <textarea
            rows={2}
            value={form.followUp}
            onChange={(e) => setForm((f) => ({ ...f, followUp: e.target.value }))}
            placeholder="Tindak Lanjut..."
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
          />
          <textarea
            rows={2}
            value={form.reflection}
            onChange={(e) => setForm((f) => ({ ...f, reflection: e.target.value }))}
            placeholder="Refleksi Guru..."
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173A67]"
          >
            <Plus className="w-3.5 h-3.5" />
            Simpan Jurnal
          </button>
        </div>
      </form>

      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold">Riwayat Jurnal Mengajar ({filteredJournals.length})</h3>
          <input
            type="month"
            value={filterMonth === 'ALL' ? '' : filterMonth}
            onChange={(e) => setFilterMonth(e.target.value || 'ALL')}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
          />
        </div>

        <div className="space-y-2.5">
          {filteredJournals.map((j) => (
            <div key={j.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 flex items-start justify-between gap-3 text-xs">
              <div className="space-y-1">
                <div className="font-bold text-[#0F294A] dark:text-sky-400">
                  {j.date} · {j.className || 'Kelas'} · {j.subjectName} (Hadir: {j.presentCount}/{j.totalStudents})
                </div>
                <div className="font-semibold text-slate-900 dark:text-white">{j.material}</div>
                {j.reflection && <p className="text-slate-600 dark:text-slate-300">Refleksi: {j.reflection}</p>}
              </div>
              <button type="button" onClick={() => deleteRecord('teachingJournals', j.id)} className="text-rose-500 p-1">
                <Trash2 className="w-4 h-4" />
              </button>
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
