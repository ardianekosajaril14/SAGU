import React, { useEffect, useState } from 'react';
import { AlertTriangle, FileSpreadsheet, Save, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSaguData } from '../../context/SaguDataContext';
import { checkAiStatus, requestAiGeneration } from '../../lib/aiService';
import type { PrintableDocumentPayload } from '../../lib/exportUtils';
import { logActivityDocument } from '../../lib/firestoreService';
import { DocumentPreviewModal } from '../common/DocumentPreviewModal';

const AI_TASK_OPTIONS = [
  { value: 'CP & TP', label: '1. Capaian & Tujuan Pembelajaran (CP & TP)', taskType: 'general' },
  { value: 'ATP', label: '2. Alur Tujuan Pembelajaran (ATP)', taskType: 'general' },
  { value: 'Prota & Promes', label: '3. Program Tahunan (Prota) & Program Semester (Promes)', taskType: 'general' },
  { value: 'Silabus', label: '4. Silabus Pembelajaran', taskType: 'general' },
  { value: 'Modul Ajar / RPP', label: '5. Modul Ajar / RPP Lengkap', taskType: 'general' },
  { value: 'LKPD', label: '6. Lembar Kerja Peserta Didik (LKPD)', taskType: 'general' },
  { value: 'Soal Harian & Kuis', label: '7. Soal Harian & Kuis Interaktif', taskType: 'general' },
  { value: 'Soal STS & SAS', label: '8. Soal STS & SAS beserta Kartu Soal', taskType: 'general' },
  { value: 'Kisi-kisi, Kunci & Rubrik', label: '9. Kisi-kisi, Kunci Jawaban & Rubrik Penskoran', taskType: 'general' },
  { value: 'Deskripsi Rapor', label: '10. Narasi Deskripsi Rapor Positif & Objektif', taskType: 'general' },
  { value: 'Refleksi Pembelajaran', label: '11. Refleksi Pembelajaran & Evaluasi Kelas', taskType: 'general' },
  { value: 'Program Remedial & Pengayaan', label: '12. Program Remedial & Pengayaan', taskType: 'general' },
];

export const AiAssistantView: React.FC = () => {
  const { profile } = useAuth();
  const { refreshAll } = useSaguData();

  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [documentType, setDocumentType] = useState(AI_TASK_OPTIONS[0].value);
  const [educationLevel, setEducationLevel] = useState(profile?.educationLevel || 'SMP');
  const [gradeLevel, setGradeLevel] = useState(profile?.gradesTaught || 'VII');
  const [phase, setPhase] = useState('D');
  const [subjectName, setSubjectName] = useState(profile?.subjectsTaught || 'Ilmu Pengetahuan Alam');
  const [curriculum, setCurriculum] = useState(profile?.activeCurriculum || 'Kurikulum Merdeka');
  const [topic, setTopic] = useState('');
  const [learningObjective, setLearningObjective] = useState('');
  const [learningModel, setLearningModel] = useState('Problem Based Learning (PBL)');
  const [difficulty, setDifficulty] = useState('Sedang');
  const [customPrompt, setCustomPrompt] = useState('');

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [outputText, setOutputText] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [previewPayload, setPreviewPayload] = useState<PrintableDocumentPayload | null>(null);

  useEffect(() => {
    checkAiStatus().then(setAiAvailable);
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setNotice(null);
    try {
      const res = await requestAiGeneration<{ text: string }>({
        taskType: 'general',
        params: {
          documentType,
          educationLevel,
          gradeLevel,
          phase,
          subjectName,
          curriculum,
          topic,
          learningObjective,
          learningModel,
          difficulty,
        },
        prompt: customPrompt,
      });

      if (!res.ok) {
        setNotice(res.error);
        return;
      }
      setOutputText(res.data.text || '');
      setNotice(`Draf "${documentType}" berhasil disusun. Silakan sunting sesuai kebutuhan sebelum disimpan atau diekspor.`);
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveArchive = async () => {
    if (!outputText.trim()) return;
    setSaving(true);
    try {
      await logActivityDocument(
        documentType,
        `${documentType} - ${subjectName} (${topic || gradeLevel})`,
        'AI SAGU',
        'AI Assistant',
        outputText.slice(0, 480),
      );
      await refreshAll();
      setNotice('Hasil dokumen berhasil disimpan ke Arsip Dokumen & Aktivitas Terakhir.');
    } finally {
      setSaving(false);
    }
  };

  const openExport = () => {
    setPreviewPayload({
      title: `${documentType} — ${subjectName}`,
      subtitle: `${educationLevel} Kelas ${gradeLevel} (Fase ${phase}) · ${curriculum}`,
      metaLines: [
        `Materi Pokok: ${topic || '-'}`,
        `Model Pembelajaran: ${learningModel} · Tingkat Kesulitan: ${difficulty}`,
      ],
      sections: [
        {
          heading: `Dokumen ${documentType}`,
          paragraphs: outputText.split('\n').filter((line) => line.trim().length > 0),
        },
      ],
    });
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              AI Assistant Terintegrasi SAGU
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Susun draf perangkat ajar, soal, rubrik, refleksi, deskripsi rapor, hingga program remedial berdasarkan parameter kurikulum Anda.
            </p>
          </div>
          {aiAvailable === false && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
              <AlertTriangle className="w-3.5 h-3.5" />
              Mode Manual Aktif (GEMINI_API_KEY belum dikonfigurasi)
            </span>
          )}
        </div>

        <form onSubmit={handleGenerate} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-medium mb-1">Bentuk Dokumen Administrasi</label>
              <select
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              >
                {AI_TASK_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Jenjang</label>
              <select
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              >
                <option value="PAUD/TK">PAUD / TK</option>
                <option value="SD/MI">SD / MI</option>
                <option value="SMP/MTs">SMP / MTs</option>
                <option value="SMA/MA">SMA / MA</option>
                <option value="SMK">SMK</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Kurikulum</label>
              <select
                value={curriculum}
                onChange={(e) => setCurriculum(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              >
                <option value="Kurikulum Merdeka">Kurikulum Merdeka</option>
                <option value="Kurikulum 2013">Kurikulum 2013</option>
                <option value="Kurikulum Satuan Pendidikan">Kurikulum Satuan Pendidikan</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block font-medium mb-1">Mata Pelajaran</label>
              <input
                type="text"
                required
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Kelas</label>
              <input
                type="text"
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Fase</label>
              <input
                type="text"
                value={phase}
                onChange={(e) => setPhase(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Tingkat Kesulitan / HOTS</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              >
                <option value="Mudah (L1)">Mudah (L1 / Pemahaman)</option>
                <option value="Sedang (L2)">Sedang (L2 / Aplikasi)</option>
                <option value="Sulit (L3 HOTS)">Sulit (L3 / Penalaran HOTS)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Materi Pokok / Topik</label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Contoh: Perubahan Energi, Teks Eksplanasi, Sistem Persamaan Linear"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Model Pembelajaran</label>
              <input
                type="text"
                value={learningModel}
                onChange={(e) => setLearningModel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium mb-1">Tujuan Pembelajaran (Opsional)</label>
            <input
              type="text"
              value={learningObjective}
              onChange={(e) => setLearningObjective(e.target.value)}
              placeholder="Tuliskan TP spesifik jika ingin draf selaras dengan TP tertentu..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-medium mb-1">Instruksi Tambahan Guru</label>
            <textarea
              rows={2}
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="Contoh: Sertakan rubrik penilaian sikap dan 5 soal evaluasi berbasis studi kasus lokal..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!aiAvailable || generating}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2 font-semibold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {generating ? 'Menyusun Draf...' : 'Buat Draf dengan AI SAGU'}
            </button>
          </div>
        </form>

        {notice && (
          <div className="rounded-lg bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 px-3 py-2 text-xs text-sky-900 dark:text-sky-200">
            {notice}
          </div>
        )}
      </section>

      {/* Editable Output Editor (always usable for Manual Mode as well) */}
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold">Editor Hasil Dokumen (Dapat Disunting Langsung)</h3>
            <p className="text-xs text-slate-500">
              Anda tetap dapat mengetik atau menempel draf secara manual dan mengekspornya ke PDF, Word, atau Excel.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!outputText.trim() || saving}
              onClick={handleSaveArchive}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Menyimpan...' : 'Simpan ke Arsip'}
            </button>
            <button
              type="button"
              disabled={!outputText.trim()}
              onClick={openExport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#173A67] disabled:opacity-50"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Pratinjau & Unduh Dokumen
            </button>
          </div>
        </div>

        <textarea
          rows={14}
          value={outputText}
          onChange={(e) => setOutputText(e.target.value)}
          placeholder="Hasil generasi AI atau draf dokumen administrasi manual Anda akan tampil di sini..."
          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-xs leading-relaxed font-sans"
        />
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
