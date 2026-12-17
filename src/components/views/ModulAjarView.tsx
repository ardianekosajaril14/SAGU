import React, { useState } from 'react';
import { FileText, Sparkles, Trash2, Wand2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSaguData } from '../../context/SaguDataContext';
import { requestAiGeneration } from '../../lib/aiService';
import type { PrintableDocumentPayload } from '../../lib/exportUtils';
import type { TeachingModule } from '../../types/sagu';
import { DocumentPreviewModal } from '../common/DocumentPreviewModal';

export const ModulAjarView: React.FC = () => {
  const { profile } = useAuth();
  const { learningObjectives, teachingModules, createRecord, deleteRecord } = useSaguData();

  const [form, setForm] = useState({
    formatType: 'Modul Ajar' as 'Modul Ajar' | 'RPP',
    title: '',
    subjectName: profile?.subjectsTaught || 'Ilmu Pengetahuan Alam',
    phase: 'D',
    gradeLevel: 'VII',
    semester: profile?.activeSemester || 'Ganjil',
    duration: '2 x 40 Menit',
    learningModel: 'Problem Based Learning (PBL)',
    learningMethods: 'Diskusi, Eksperimen, Presentasi',
    targetStudents: 'Peserta didik reguler',
    initialCompetency: '',
    profileDimensions: 'Bernalar Kritis, Gotong Royong, Mandiri, Kreatif',
    facilities: 'Ruang kelas, LCD Proyektor, LKPD, alat percobaan sederhana',
    meaningfulUnderstanding: '',
    triggerQuestions: '',
    learningObjectivesText: '',
    introActivity: '',
    coreActivity: '',
    closingActivity: '',
    diagnosticAssessment: '',
    formativeAssessment: '',
    summativeAssessment: '',
    enrichment: '',
    remedial: '',
    teacherReflection: '',
    studentReflection: '',
    materialsAttachment: '',
    assessmentInstrument: '',
  });

  const [aiBusy, setAiBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [previewPayload, setPreviewPayload] = useState<PrintableDocumentPayload | null>(null);

  const fillFromTp = (tpId: string) => {
    const tp = learningObjectives.find((t) => t.id === tpId);
    if (!tp) return;
    setForm((f) => ({
      ...f,
      title: `${f.formatType}: ${tp.coreMaterial || tp.code}`,
      subjectName: tp.subjectName,
      phase: tp.phase || f.phase,
      gradeLevel: tp.gradeLevel || f.gradeLevel,
      semester: tp.semester || f.semester,
      learningObjectivesText: `${tp.code} — ${tp.description}`,
      initialCompetency: `Peserta didik telah mengenal konsep dasar ${tp.coreMaterial || tp.subjectName}.`,
      meaningfulUnderstanding: `Memahami ${tp.coreMaterial || tp.subjectName} membantu peserta didik memecahkan persoalan nyata di kehidupan sehari-hari.`,
      triggerQuestions: `Bagaimana penerapan ${tp.coreMaterial || tp.subjectName} yang sering kalian temui di sekitar rumah atau sekolah?`,
      introActivity: '1. Guru memberi salam, berdoa, dan memeriksa kehadiran.\n2. Apersepsi mengaitkan pengalaman peserta didik dengan materi.\n3. Menyampaikan tujuan pembelajaran dan pertanyaan pemantik.',
      coreActivity: '1. Orientasi masalah kontekstual.\n2. Peserta didik berkelompok mengerjakan panduan LKPD.\n3. Penyelidikan dan pengumpulan data.\n4. Presentasi hasil dan diskusi kelas.\n5. Penguatan konsep oleh guru.',
      closingActivity: '1. Peserta didik bersama guru menyimpulkan pembelajaran.\n2. Refleksi singkat.\n3. Penyampaian umpan balik dan tugas pertemuan berikutnya.',
      diagnosticAssessment: 'Pertanyaan lisan awal mengenai pemahaman prasyarat.',
      formativeAssessment: 'Observasi keaktifan diskusi kelompok dan penilaian LKPD.',
      summativeAssessment: 'Kuis singkat 5 soal di akhir lingkup materi.',
      enrichment: 'Eksplorasi proyek terapan atau soal analisis tingkat lanjut.',
      remedial: 'Pendampingan terbimbing dan latihan terstruktur pada indikator yang belum tercapai.',
      teacherReflection: 'Apakah seluruh peserta didik terlibat aktif dan mencapai tujuan pembelajaran?',
      studentReflection: 'Hal baru apa yang dipahami hari ini dan bagian mana yang masih perlu diperdalam?',
    }));
  };

  const generateAiModul = async () => {
    setAiBusy(true);
    setNotice(null);
    const res = await requestAiGeneration<Record<string, string>>({
      taskType: 'modul_ajar',
      params: {
        formatType: form.formatType,
        educationLevel: profile?.educationLevel || 'SMP',
        gradeLevel: form.gradeLevel,
        phase: form.phase,
        subjectName: form.subjectName,
        topic: form.title || form.subjectName,
        learningObjectivesText: form.learningObjectivesText,
        learningModel: form.learningModel,
        duration: form.duration,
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
      initialCompetency: res.data.initialCompetency || f.initialCompetency,
      profileDimensions: res.data.profileDimensions || f.profileDimensions,
      facilities: res.data.facilities || f.facilities,
      meaningfulUnderstanding: res.data.meaningfulUnderstanding || f.meaningfulUnderstanding,
      triggerQuestions: res.data.triggerQuestions || f.triggerQuestions,
      introActivity: res.data.introActivity || f.introActivity,
      coreActivity: res.data.coreActivity || f.coreActivity,
      closingActivity: res.data.closingActivity || f.closingActivity,
      diagnosticAssessment: res.data.diagnosticAssessment || f.diagnosticAssessment,
      formativeAssessment: res.data.formativeAssessment || f.formativeAssessment,
      summativeAssessment: res.data.summativeAssessment || f.summativeAssessment,
      enrichment: res.data.enrichment || f.enrichment,
      remedial: res.data.remedial || f.remedial,
      teacherReflection: res.data.teacherReflection || f.teacherReflection,
      studentReflection: res.data.studentReflection || f.studentReflection,
      materialsAttachment: res.data.materialsAttachment || f.materialsAttachment,
      assessmentInstrument: res.data.assessmentInstrument || f.assessmentInstrument,
    }));
    setNotice('Perangkat ajar berhasil disusun oleh AI. Silakan tinjau atau sunting sebelum menyimpan.');
  };

  const saveModule = async (e: React.FormEvent) => {
    e.preventDefault();
    await createRecord(
      'teachingModules',
      'mod',
      {
        ...form,
        academicYear: profile?.activeAcademicYear || '2026/2027',
      },
      { docType: form.formatType, title: form.title, module: 'Modul Ajar / RPP' },
    );
    setNotice(`${form.formatType} "${form.title}" berhasil disimpan.`);
  };

  const openPrint = (m: Omit<TeachingModule, 'id' | 'ownerId'>) => {
    setPreviewPayload({
      title: m.title || `${m.formatType} ${m.subjectName}`,
      subtitle: `${m.formatType} — ${m.subjectName}`,
      metaLines: [
        `Kelas / Fase: ${m.gradeLevel || '-'} / ${m.phase || '-'} · Alokasi: ${m.duration || '-'}`,
        `Model: ${m.learningModel || '-'} · Metode: ${m.learningMethods || '-'}`,
      ],
      sections: [
        {
          heading: 'A. Informasi Umum & Komponen Inti',
          paragraphs: [
            `Kompetensi Awal: ${m.initialCompetency || '-'}`,
            `Dimensi Profil Lulusan / Pelajar Pancasila: ${m.profileDimensions || '-'}`,
            `Sarana & Prasarana: ${m.facilities || '-'}`,
            `Target Peserta Didik: ${m.targetStudents || '-'}`,
            `Tujuan Pembelajaran: ${m.learningObjectivesText || '-'}`,
            `Pemahaman Bermakna: ${m.meaningfulUnderstanding || '-'}`,
            `Pertanyaan Pemantik: ${m.triggerQuestions || '-'}`,
          ],
        },
        {
          heading: 'B. Langkah-Langkah Pembelajaran',
          paragraphs: [
            `1. Kegiatan Pendahuluan:\n${m.introActivity || '-'}`,
            `2. Kegiatan Inti:\n${m.coreActivity || '-'}`,
            `3. Kegiatan Penutup:\n${m.closingActivity || '-'}`,
          ],
        },
        {
          heading: 'C. Asesmen, Pengayaan, Remedial & Refleksi',
          paragraphs: [
            `Asesmen Diagnostik: ${m.diagnosticAssessment || '-'}`,
            `Asesmen Formatif: ${m.formativeAssessment || '-'}`,
            `Asesmen Sumatif: ${m.summativeAssessment || '-'}`,
            `Pengayaan: ${m.enrichment || '-'}`,
            `Remedial: ${m.remedial || '-'}`,
            `Refleksi Guru: ${m.teacherReflection || '-'}`,
            `Refleksi Peserta Didik: ${m.studentReflection || '-'}`,
          ],
        },
        {
          heading: 'D. Lampiran Bahan Ajar & Instrumen Penilaian',
          paragraphs: [
            `Bahan Ajar:\n${m.materialsAttachment || '-'}`,
            `Instrumen Penilaian:\n${m.assessmentInstrument || '-'}`,
          ],
        },
      ],
    });
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={saveModule}
        className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">Generator Modul Ajar / RPP</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pilih TP dari bank CP/TP atau susun otomatis dengan AI Assistant SAGU.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              onChange={(e) => fillFromTp(e.target.value)}
              defaultValue=""
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs max-w-[230px]"
            >
              <option value="" disabled>
                Ambil Referensi dari TP...
              </option>
              {learningObjectives.map((tp) => (
                <option key={tp.id} value={tp.id}>
                  {tp.code} — {tp.coreMaterial || tp.subjectName}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={aiBusy}
              onClick={generateAiModul}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {aiBusy ? 'Menyusun...' : 'Generate dengan AI'}
            </button>
          </div>
        </div>

        {notice && (
          <div className="rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 px-3 py-2 text-xs text-sky-900 dark:text-sky-200">
            {notice}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Format Perangkat</label>
            <select
              value={form.formatType}
              onChange={(e) => setForm((f) => ({ ...f, formatType: e.target.value as 'Modul Ajar' | 'RPP' }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            >
              <option value="Modul Ajar">Modul Ajar (Kurikulum Merdeka)</option>
              <option value="RPP">RPP (Rencana Pelaksanaan Pembelajaran)</option>
            </select>
          </div>
          <div className="lg:col-span-2">
            <label className="block font-medium mb-1">Judul / Topik Pembelajaran *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Contoh: Transformasi Energi dalam Kehidupan"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Alokasi Waktu</label>
            <input
              type="text"
              value={form.duration}
              onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Mata Pelajaran</label>
            <input
              type="text"
              required
              value={form.subjectName}
              onChange={(e) => setForm((f) => ({ ...f, subjectName: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Kelas / Fase</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={form.gradeLevel}
                onChange={(e) => setForm((f) => ({ ...f, gradeLevel: e.target.value }))}
                className="w-1/2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2"
              />
              <input
                type="text"
                value={form.phase}
                onChange={(e) => setForm((f) => ({ ...f, phase: e.target.value }))}
                className="w-1/2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2"
              />
            </div>
          </div>
          <div>
            <label className="block font-medium mb-1">Model Pembelajaran</label>
            <input
              type="text"
              value={form.learningModel}
              onChange={(e) => setForm((f) => ({ ...f, learningModel: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Metode Pembelajaran</label>
            <input
              type="text"
              value={form.learningMethods}
              onChange={(e) => setForm((f) => ({ ...f, learningMethods: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Tujuan Pembelajaran</label>
            <textarea
              rows={2}
              value={form.learningObjectivesText}
              onChange={(e) => setForm((f) => ({ ...f, learningObjectivesText: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Dimensi Profil Pelajar Pancasila / Lulusan</label>
            <textarea
              rows={2}
              value={form.profileDimensions}
              onChange={(e) => setForm((f) => ({ ...f, profileDimensions: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Kompetensi Awal</label>
            <textarea
              rows={2}
              value={form.initialCompetency}
              onChange={(e) => setForm((f) => ({ ...f, initialCompetency: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Sarana, Prasarana &amp; Target Peserta Didik</label>
            <textarea
              rows={2}
              value={form.facilities}
              onChange={(e) => setForm((f) => ({ ...f, facilities: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Pemahaman Bermakna</label>
            <textarea
              rows={2}
              value={form.meaningfulUnderstanding}
              onChange={(e) => setForm((f) => ({ ...f, meaningfulUnderstanding: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Pertanyaan Pemantik</label>
            <textarea
              rows={2}
              value={form.triggerQuestions}
              onChange={(e) => setForm((f) => ({ ...f, triggerQuestions: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Kegiatan Pendahuluan</label>
            <textarea
              rows={3}
              value={form.introActivity}
              onChange={(e) => setForm((f) => ({ ...f, introActivity: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Kegiatan Inti</label>
            <textarea
              rows={3}
              value={form.coreActivity}
              onChange={(e) => setForm((f) => ({ ...f, coreActivity: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Kegiatan Penutup</label>
            <textarea
              rows={3}
              value={form.closingActivity}
              onChange={(e) => setForm((f) => ({ ...f, closingActivity: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Asesmen (Diagnostik, Formatif, Sumatif)</label>
            <textarea
              rows={3}
              value={`Diagnostik: ${form.diagnosticAssessment}\nFormatif: ${form.formativeAssessment}\nSumatif: ${form.summativeAssessment}`}
              onChange={(e) => setForm((f) => ({ ...f, formativeAssessment: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Pengayaan &amp; Remedial</label>
            <textarea
              rows={2}
              value={`Pengayaan: ${form.enrichment}\nRemedial: ${form.remedial}`}
              onChange={(e) => setForm((f) => ({ ...f, enrichment: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Refleksi Guru &amp; Peserta Didik</label>
            <textarea
              rows={2}
              value={`Guru: ${form.teacherReflection}\nSiswa: ${form.studentReflection}`}
              onChange={(e) => setForm((f) => ({ ...f, teacherReflection: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Lampiran Bahan Ajar</label>
            <textarea
              rows={2}
              value={form.materialsAttachment}
              onChange={(e) => setForm((f) => ({ ...f, materialsAttachment: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Lampiran Instrumen Penilaian</label>
            <textarea
              rows={2}
              value={form.assessmentInstrument}
              onChange={(e) => setForm((f) => ({ ...f, assessmentInstrument: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => openPrint(form)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium"
          >
            <FileText className="w-3.5 h-3.5" />
            Pratinjau &amp; Ekspor PDF/Word
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173A67]"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Simpan {form.formatType}
          </button>
        </div>
      </form>

      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <h3 className="text-sm font-bold mb-3">Arsip Modul Ajar / RPP ({teachingModules.length})</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {teachingModules.map((m) => (
            <div key={m.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold">{m.title}</div>
                <div className="text-[11px] text-slate-500">
                  {m.formatType} · {m.subjectName} · Kelas {m.gradeLevel || '-'}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openPrint(m)}
                  className="rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Cetak / Ekspor
                </button>
                <button
                  type="button"
                  onClick={() => deleteRecord('teachingModules', m.id)}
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
          allowExcel={false}
        />
      )}
    </div>
  );
};
