import React, { useState } from 'react';
import { FileText, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSaguData } from '../../context/SaguDataContext';
import { requestAiGeneration } from '../../lib/aiService';
import type { PrintableDocumentPayload } from '../../lib/exportUtils';
import type { Worksheet } from '../../types/sagu';
import { DocumentPreviewModal } from '../common/DocumentPreviewModal';

export const LkpdView: React.FC = () => {
  const { profile } = useAuth();
  const { teachingModules, worksheets, createRecord, deleteRecord } = useSaguData();

  const [form, setForm] = useState({
    moduleId: '',
    title: '',
    subjectName: profile?.subjectsTaught || 'Ilmu Pengetahuan Alam',
    gradeLevel: 'VII',
    semester: profile?.activeSemester || 'Ganjil',
    activityGoal: '',
    instructions: '1. Bacalah materi singkat dengan cermat.\n2. Lakukan pengamatan bersama kelompok.\n3. Catat hasil pada tabel pengamatan dan jawab pertanyaan.',
    briefMaterial: '',
    imageNote: 'Gambar/Diagram ilustrasi fenomena pembelajaran (disertakan pada lembar cetak).',
    observationHeaders: ['No', 'Objek Pengamatan', 'Hasil Pengamatan', 'Keterangan'],
    observationRows: 4,
    questions: ['Apa yang terjadi pada pengamatan pertama?', 'Jelaskan kesimpulan dari kegiatan ini!'],
    individualActivity: 'Tuliskan 2 contoh penerapan materi ini dalam kehidupan sehari-hari.',
    groupActivity: 'Diskusikan hasil pengamatan bersama kelompok dan presentasikan di depan kelas.',
    reflectionPrompt: 'Bagaimana perasaanmu selama mengerjakan LKPD ini dan bagian mana yang paling menarik?',
  });

  const [aiBusy, setAiBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [previewPayload, setPreviewPayload] = useState<PrintableDocumentPayload | null>(null);

  const generateFromModule = (modId: string) => {
    const mod = teachingModules.find((m) => m.id === modId);
    if (!mod) return;
    setForm((f) => ({
      ...f,
      moduleId: mod.id,
      title: `LKPD: ${mod.title}`,
      subjectName: mod.subjectName,
      gradeLevel: mod.gradeLevel || f.gradeLevel,
      semester: mod.semester || f.semester,
      activityGoal: mod.learningObjectivesText || 'Memahami konsep inti melalui aktivitas pengamatan terstruktur.',
      briefMaterial: mod.meaningfulUnderstanding || mod.materialsAttachment || 'Ringkasan materi sesuai Modul Ajar.',
    }));
  };

  const generateAiLkpd = async () => {
    setAiBusy(true);
    setNotice(null);
    const res = await requestAiGeneration<{
      title: string;
      activityGoal: string;
      instructions: string;
      briefMaterial: string;
      observationHeaders: string[];
      questions: string[];
      individualActivity: string;
      groupActivity: string;
      reflectionPrompt: string;
    }>({
      taskType: 'lkpd',
      params: {
        subjectName: form.subjectName,
        gradeLevel: form.gradeLevel,
        topic: form.title || form.subjectName,
        activityGoal: form.activityGoal,
      },
    });
    setAiBusy(false);

    if (!res.ok) {
      setNotice(res.error);
      return;
    }

    setForm((f) => ({
      ...f,
      title: res.data.title || f.title,
      activityGoal: res.data.activityGoal || f.activityGoal,
      instructions: res.data.instructions || f.instructions,
      briefMaterial: res.data.briefMaterial || f.briefMaterial,
      observationHeaders: res.data.observationHeaders?.length ? res.data.observationHeaders : f.observationHeaders,
      questions: res.data.questions?.length ? res.data.questions : f.questions,
      individualActivity: res.data.individualActivity || f.individualActivity,
      groupActivity: res.data.groupActivity || f.groupActivity,
      reflectionPrompt: res.data.reflectionPrompt || f.reflectionPrompt,
    }));
    setNotice('LKPD berhasil disusun oleh AI. Silakan tinjau sebelum mencetak atau menyimpan.');
  };

  const saveLkpd = async (e: React.FormEvent) => {
    e.preventDefault();
    await createRecord('worksheets', 'lkpd', form, {
      docType: 'LKPD',
      title: form.title,
      module: 'LKPD',
    });
    setNotice(`LKPD "${form.title}" berhasil disimpan.`);
  };

  const openPrint = (w: Omit<Worksheet, 'id' | 'ownerId'>) => {
    const obsHeaders = w.observationHeaders || ['No', 'Aspek', 'Hasil', 'Catatan'];
    const blankRows = Array.from({ length: w.observationRows || 4 }, (_, i) =>
      obsHeaders.map((_, cIdx) => (cIdx === 0 ? i + 1 : '')),
    );
    setPreviewPayload({
      title: w.title || 'Lembar Kerja Peserta Didik (LKPD)',
      subtitle: `${w.subjectName} · Kelas ${w.gradeLevel || '-'} · Semester ${w.semester || '-'}`,
      metaLines: ['Nama Peserta Didik / Kelompok: __________________________', 'Kelas / Tanggal: __________________________'],
      sections: [
        {
          heading: 'A. Tujuan Kegiatan & Petunjuk Pengerjaan',
          paragraphs: [
            `Tujuan Kegiatan: ${w.activityGoal || '-'}`,
            `Petunjuk Pengerjaan:\n${w.instructions || '-'}`,
          ],
        },
        {
          heading: 'B. Materi Singkat & Ilustrasi',
          paragraphs: [w.briefMaterial || '-', `Catatan Gambar/Media: ${w.imageNote || '-'}`],
        },
        {
          heading: 'C. Tabel Pengamatan',
          table: {
            headers: obsHeaders,
            rows: blankRows,
          },
        },
        {
          heading: 'D. Aktivitas Individu, Kelompok & Pertanyaan',
          paragraphs: [
            `Aktivitas Individu: ${w.individualActivity || '-'}`,
            `Aktivitas Kelompok: ${w.groupActivity || '-'}`,
            ...(w.questions || []).map((q, i) => `${i + 1}. ${q}\nJawaban: ........................................................................`),
          ],
        },
        {
          heading: 'E. Refleksi Peserta Didik',
          paragraphs: [w.reflectionPrompt || '-'],
        },
      ],
    });
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={saveLkpd}
        className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">Penyusun LKPD (Lembar Kerja Peserta Didik)</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Buat LKPD otomatis dari Modul Ajar atau susun dengan AI agar ramah anak dan siap dicetak.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              defaultValue=""
              onChange={(e) => generateFromModule(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs max-w-[220px]"
            >
              <option value="" disabled>
                Ambil dari Modul Ajar...
              </option>
              {teachingModules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={aiBusy}
              onClick={generateAiLkpd}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {aiBusy ? 'Menyusun...' : 'Generate AI'}
            </button>
          </div>
        </div>

        {notice && (
          <div className="rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 px-3 py-2 text-xs text-sky-900 dark:text-sky-200">
            {notice}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="Judul Kegiatan LKPD *"
            className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <input
            type="text"
            required
            value={form.subjectName}
            onChange={(e) => setForm((f) => ({ ...f, subjectName: e.target.value }))}
            placeholder="Mata Pelajaran"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Tujuan Kegiatan</label>
            <textarea
              rows={2}
              value={form.activityGoal}
              onChange={(e) => setForm((f) => ({ ...f, activityGoal: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Petunjuk Pengerjaan</label>
            <textarea
              rows={2}
              value={form.instructions}
              onChange={(e) => setForm((f) => ({ ...f, instructions: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Materi Singkat</label>
            <textarea
              rows={3}
              value={form.briefMaterial}
              onChange={(e) => setForm((f) => ({ ...f, briefMaterial: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Catatan Gambar / Ilustrasi</label>
            <textarea
              rows={3}
              value={form.imageNote}
              onChange={(e) => setForm((f) => ({ ...f, imageNote: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Aktivitas Individu</label>
            <textarea
              rows={2}
              value={form.individualActivity}
              onChange={(e) => setForm((f) => ({ ...f, individualActivity: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Aktivitas Kelompok</label>
            <textarea
              rows={2}
              value={form.groupActivity}
              onChange={(e) => setForm((f) => ({ ...f, groupActivity: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
            />
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <label className="font-medium">Daftar Pertanyaan LKPD</label>
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, questions: [...f.questions, ''] }))}
              className="inline-flex items-center gap-1 text-[#0F294A] dark:text-sky-400 font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Pertanyaan
            </button>
          </div>
          {form.questions.map((q, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                type="text"
                value={q}
                onChange={(e) => {
                  const v = e.target.value;
                  setForm((f) => ({
                    ...f,
                    questions: f.questions.map((item, i) => (i === idx ? v : item)),
                  }));
                }}
                placeholder={`Pertanyaan ${idx + 1}`}
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
              />
              <button
                type="button"
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    questions: f.questions.filter((_, i) => i !== idx),
                  }))
                }
                className="p-1.5 text-rose-500"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => openPrint(form)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium"
          >
            <FileText className="w-3.5 h-3.5" />
            Pratinjau Siap Cetak
          </button>
          <button
            type="submit"
            className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173A67]"
          >
            Simpan LKPD
          </button>
        </div>
      </form>

      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <h3 className="text-sm font-bold mb-3">Arsip LKPD ({worksheets.length})</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {worksheets.map((w) => (
            <div key={w.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold">{w.title}</div>
                <div className="text-[11px] text-slate-500">
                  {w.subjectName} · Kelas {w.gradeLevel || '-'} · {w.questions?.length || 0} Pertanyaan
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openPrint(w)}
                  className="rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Cetak / Ekspor
                </button>
                <button type="button" onClick={() => deleteRecord('worksheets', w.id)} className="p-1.5 text-rose-500">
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
          allowExcel={false}
        />
      )}
    </div>
  );
};
