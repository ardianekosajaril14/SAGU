import React, { useMemo, useState } from 'react';
import { BarChart3, CheckCircle2, FileText, Sparkles, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSaguData } from '../../context/SaguDataContext';
import { requestAiGeneration } from '../../lib/aiService';
import type { PrintableDocumentPayload } from '../../lib/exportUtils';
import type { AssessmentCategory, QuestionType } from '../../types/sagu';
import { DocumentPreviewModal } from '../common/DocumentPreviewModal';

interface SummativeAndExamViewProps {
  mode: 'sumatif' | 'sts_sas';
}

export const SummativeAndExamView: React.FC<SummativeAndExamViewProps> = ({ mode }) => {
  const { profile } = useAuth();
  const {
    students,
    classes,
    questionBanks,
    assessments,
    assessmentResults,
    createRecord,
    deleteRecord,
  } = useSaguData();

  const [examType, setExamType] = useState<AssessmentCategory>(mode === 'sumatif' ? 'sumatif' : 'sts');
  const [title, setTitle] = useState(
    mode === 'sumatif' ? 'Asesmen Sumatif Lingkup Materi' : 'Sumatif Tengah Semester (STS)',
  );
  const [subjectName, setSubjectName] = useState(profile?.subjectsTaught || 'Ilmu Pengetahuan Alam');
  const [gradeLevel, setGradeLevel] = useState('VII');
  const [passingGrade, setPassingGrade] = useState(75);
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [selectedQIds, setSelectedQIds] = useState<string[]>([]);
  const [aiTopic, setAiTopic] = useState('');
  const [aiCount, setAiCount] = useState(5);
  const [aiBusy, setAiBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id || '');
  const [scoreInputs, setScoreInputs] = useState<Record<string, number>>({});
  const [activeAssessmentId, setActiveAssessmentId] = useState('');
  const [previewPayload, setPreviewPayload] = useState<PrintableDocumentPayload | null>(null);

  const filteredAssessments = useMemo(() => {
    if (mode === 'sumatif') return assessments.filter((a) => a.assessmentType === 'sumatif');
    return assessments.filter((a) => a.assessmentType === 'sts' || a.assessmentType === 'sas');
  }, [assessments, mode]);

  const classStudents = useMemo(
    () => students.filter((s) => !selectedClassId || s.classId === selectedClassId),
    [students, selectedClassId],
  );

  const generateExamQuestionsAi = async () => {
    setAiBusy(true);
    setNotice(null);
    const res = await requestAiGeneration<
      Array<{
        questionType: QuestionType;
        cognitiveLevel: string;
        difficulty: 'Mudah' | 'Sedang' | 'Sulit';
        indicator: string;
        questionText: string;
        options: string[];
        correctAnswer: string;
        scoreWeight: number;
        rubric: string;
      }>
    >({
      taskType: 'soal',
      params: {
        subjectName,
        gradeLevel,
        category: examType,
        questionType: 'PG',
        difficulty: 'Sedang',
        count: aiCount,
        topic: aiTopic || title,
      },
    });
    setAiBusy(false);

    if (!res.ok) {
      setNotice(res.error);
      return;
    }

    const ids: string[] = [];
    for (const item of res.data) {
      const created = await createRecord('questionBanks', 'qb', {
        subjectName,
        gradeLevel,
        semester: profile?.activeSemester || 'Ganjil',
        category: examType,
        cognitiveLevel: item.cognitiveLevel || 'C3',
        difficulty: item.difficulty || 'Sedang',
        questionType: item.questionType || 'PG',
        indicator: item.indicator || '',
        questionText: item.questionText,
        options: item.options || [],
        correctAnswer: item.correctAnswer || '',
        scoreWeight: item.scoreWeight || 10,
        rubric: item.rubric || '',
      });
      ids.push(created.id);
    }
    setSelectedQIds((prev) => [...prev, ...ids]);
    setNotice(`Berhasil menghasilkan ${ids.length} soal ${examType.toUpperCase()} beserta kisi-kisi.`);
  };

  const saveAssessment = async () => {
    if (selectedQIds.length === 0) return;
    const created = await createRecord(
      'assessments',
      'ass',
      {
        assessmentType: examType,
        title,
        subjectName,
        gradeLevel,
        semester: profile?.activeSemester || 'Ganjil',
        durationMinutes,
        passingGrade,
        questionIds: selectedQIds,
        scoringGuide: 'Skor Akhir = (Jumlah Skor Perolehan / Skor Maksimal) x 100',
      },
      { docType: examType.toUpperCase(), title, module: mode === 'sumatif' ? 'Asesmen Sumatif' : 'Soal STS & SAS' },
    );
    setActiveAssessmentId(created.id);
    setNotice(`Paket ${title} berhasil disimpan.`);
  };

  const saveStudentResults = async () => {
    const ass = filteredAssessments.find((a) => a.id === activeAssessmentId) || filteredAssessments[0];
    if (!ass) return;
    for (const st of classStudents) {
      const val = scoreInputs[st.id];
      if (val === undefined) continue;
      const pct = Math.min(100, Math.max(0, Number(val)));
      await createRecord('assessmentResults', 'ares', {
        assessmentId: ass.id,
        assessmentTitle: ass.title,
        assessmentType: ass.assessmentType,
        studentId: st.id,
        studentName: st.fullName,
        classId: st.classId,
        score: pct,
        maxScore: 100,
        percentage: pct,
        passed: pct >= (ass.passingGrade || passingGrade),
      });
    }
    setNotice('Hasil asesmen peserta didik berhasil disimpan & dianalisis.');
  };

  const activeResults = useMemo(
    () => assessmentResults.filter((r) => !activeAssessmentId || r.assessmentId === activeAssessmentId),
    [assessmentResults, activeAssessmentId],
  );

  const analysis = useMemo(() => {
    if (activeResults.length === 0) return { avg: 0, passed: 0, rate: 0 };
    const total = activeResults.reduce((a, b) => a + (b.percentage ?? b.score), 0);
    const passed = activeResults.filter((r) => r.passed).length;
    return {
      avg: Math.round((total / activeResults.length) * 10) / 10,
      passed,
      rate: Math.round((passed / activeResults.length) * 100),
    };
  }, [activeResults]);

  const openFullExamPrint = (qIds: string[], docTitle: string) => {
    const items = questionBanks.filter((q) => qIds.includes(q.id));
    setPreviewPayload({
      title: docTitle,
      subtitle: `Paket Lengkap ${examType.toUpperCase()} — ${subjectName} (Kelas ${gradeLevel})`,
      metaLines: [`Waktu: ${durationMinutes} Menit · KKTP: ${passingGrade}`],
      excelSheetName: 'Kisi_Kisi_Ujian',
      sections: [
        {
          heading: '1. Kisi-Kisi & Kartu Soal',
          table: {
            headers: ['No', 'Indikator Soal', 'Level Kognitif', 'Bentuk', 'Bobot', 'Kunci'],
            rows: items.map((q, i) => [
              i + 1,
              q.indicator || '-',
              q.cognitiveLevel || 'C2',
              q.questionType,
              q.scoreWeight || 10,
              q.correctAnswer || '-',
            ]),
          },
        },
        {
          heading: '2. Naskah Soal Siap Cetak',
          paragraphs: items.map((q, idx) => {
            const opts = q.options?.length ? '\n' + q.options.map((o, oi) => `   ${String.fromCharCode(65 + oi)}. ${o}`).join('\n') : '';
            return `${idx + 1}. ${q.questionText}${opts}`;
          }),
        },
        {
          heading: '3. Lembar Jawaban & Pedoman Penskoran',
          paragraphs: [
            'Lembar Jawaban: [ 1. A B C D ] [ 2. A B C D ] [ 3. A B C D ] [ 4. A B C D ] [ 5. A B C D ]',
            'Pedoman Penskoran: Nilai Akhir = (Total Skor Diperoleh / Skor Maksimal) × 100.',
          ],
        },
      ],
    });
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">
              {mode === 'sumatif' ? 'Asesmen Sumatif & Analisis Ketuntasan' : 'Penyusun Soal STS & SAS'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Susun kisi-kisi, kartu soal, pedoman penskoran, lembar jawaban, dan analisis ketuntasan belajar.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="number"
              min={1}
              max={15}
              value={aiCount}
              onChange={(e) => setAiCount(Number(e.target.value) || 5)}
              className="w-16 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs font-mono-num"
            />
            <input
              type="text"
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              placeholder="Materi ujian untuk AI..."
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
            />
            <button
              type="button"
              disabled={aiBusy}
              onClick={generateExamQuestionsAi}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {aiBusy ? 'Menyusun...' : 'Generate Soal AI'}
            </button>
          </div>
        </div>

        {notice && (
          <div className="rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 px-3 py-2 text-xs text-sky-900 dark:text-sky-200">
            {notice}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          {mode === 'sts_sas' && (
            <select
              value={examType}
              onChange={(e) => setExamType(e.target.value as AssessmentCategory)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            >
              <option value="sts">STS (Tengah Semester)</option>
              <option value="sas">SAS (Akhir Semester)</option>
            </select>
          )}
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul Asesmen / Ujian"
            className={`${mode === 'sumatif' ? 'lg:col-span-2' : ''} rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2`}
          />
          <input
            type="text"
            value={subjectName}
            onChange={(e) => setSubjectName(e.target.value)}
            placeholder="Mata Pelajaran"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <input
            type="number"
            value={passingGrade}
            onChange={(e) => setPassingGrade(Number(e.target.value) || 75)}
            placeholder="KKTP"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono-num"
          />
          <input
            type="number"
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value) || 90)}
            placeholder="Durasi (Menit)"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono-num"
          />
        </div>

        <div className="max-h-56 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg p-3 space-y-2">
          <div className="text-xs font-semibold text-slate-500">
            Pilih Soal dari Bank Soal ({selectedQIds.length} terpilih)
          </div>
          {questionBanks.map((q) => (
            <label key={q.id} className="flex items-start gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={selectedQIds.includes(q.id)}
                onChange={(e) =>
                  setSelectedQIds((prev) =>
                    e.target.checked ? [...prev, q.id] : prev.filter((id) => id !== q.id),
                  )
                }
                className="mt-0.5"
              />
              <span>
                <strong>[{q.questionType} · {q.cognitiveLevel || 'C2'}]</strong> {q.questionText}
              </span>
            </label>
          ))}
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            disabled={selectedQIds.length === 0}
            onClick={() => openFullExamPrint(selectedQIds, title)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium disabled:opacity-50"
          >
            <FileText className="w-3.5 h-3.5" />
            Pratinjau Kisi, Kartu &amp; Naskah Soal
          </button>
          <button
            type="button"
            disabled={selectedQIds.length === 0}
            onClick={saveAssessment}
            className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173A67] disabled:opacity-50"
          >
            Simpan Paket {examType.toUpperCase()}
          </button>
        </div>
      </section>

      {/* Saved Packages & Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h3 className="text-sm font-bold">Arsip Paket ({filteredAssessments.length})</h3>
          {filteredAssessments.map((a) => (
            <div key={a.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-bold">{a.title}</div>
                <div className="text-[11px] text-slate-500">
                  {a.assessmentType.toUpperCase()} · {a.questionIds.length} Soal · KKTP {a.passingGrade || 75}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openFullExamPrint(a.questionIds, a.title)}
                  className="rounded bg-[#0F294A] px-2.5 py-1 text-[11px] font-semibold text-white"
                >
                  Cetak
                </button>
                <button type="button" onClick={() => deleteRecord('assessments', a.id)} className="p-1 text-rose-500">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </section>

        <section className="lg:col-span-7 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#0F294A] dark:text-sky-400" />
              Input &amp; Analisis Ketuntasan Hasil Asesmen
            </h3>
            <div className="flex gap-2 text-xs">
              <select
                value={activeAssessmentId}
                onChange={(e) => setActiveAssessmentId(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5"
              >
                <option value="">-- Pilih Paket --</option>
                {filteredAssessments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5"
              >
                <option value="">Semua Kelas</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-lg bg-slate-50 dark:bg-slate-950 p-3 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Rata-Rata</div>
              <div className="text-lg font-bold font-mono-num">{analysis.avg}</div>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-slate-950 p-3 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Siswa Tuntas</div>
              <div className="text-lg font-bold font-mono-num text-emerald-600">{analysis.passed}</div>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-slate-950 p-3 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Ketuntasan Klasikal</div>
              <div className="text-lg font-bold font-mono-num text-[#0F294A] dark:text-sky-400">
                {analysis.rate}%
              </div>
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto space-y-2 text-xs">
            {classStudents.map((st) => (
              <div key={st.id} className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-2">
                <span>{st.fullName}</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={scoreInputs[st.id] ?? ''}
                  onChange={(e) =>
                    setScoreInputs((prev) => ({ ...prev, [st.id]: Number(e.target.value) }))
                  }
                  placeholder="Nilai (0-100)"
                  className="w-28 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 font-mono-num"
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            disabled={classStudents.length === 0 || filteredAssessments.length === 0}
            onClick={saveStudentResults}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173A67] disabled:opacity-50"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Simpan Hasil &amp; Analisis
          </button>
        </section>
      </div>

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
