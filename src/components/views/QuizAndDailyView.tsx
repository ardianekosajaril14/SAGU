import React, { useMemo, useState } from 'react';
import { collection, doc, getDocs, limit, query, serverTimestamp, setDoc, where } from 'firebase/firestore';
import { CheckCircle2, Copy, Eye, FileText, Play, Plus, Shuffle, Sparkles, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSaguData } from '../../context/SaguDataContext';
import { requestAiGeneration } from '../../lib/aiService';
import { db } from '../../lib/firebase';
import { makeId } from '../../lib/firestoreService';
import type { PrintableDocumentPayload } from '../../lib/exportUtils';
import type { PublicQuizSubmission, QuestionBankItem, QuestionType } from '../../types/sagu';
import { DocumentPreviewModal } from '../common/DocumentPreviewModal';

interface QuizAndDailyViewProps {
  onLaunchStudentQuiz: (quizId: string) => void;
}

export const QuizAndDailyView: React.FC<QuizAndDailyViewProps> = ({ onLaunchStudentQuiz }) => {
  const { profile, firebaseUser } = useAuth();
  const { questionBanks, assessments, createRecord, deleteRecord } = useSaguData();

  const [qForm, setQForm] = useState({
    subjectName: profile?.subjectsTaught || 'Ilmu Pengetahuan Alam',
    gradeLevel: 'VII',
    semester: profile?.activeSemester || 'Ganjil',
    category: 'harian' as 'harian' | 'kuis',
    cognitiveLevel: 'C2',
    difficulty: 'Sedang' as 'Mudah' | 'Sedang' | 'Sulit',
    questionType: 'PG' as QuestionType,
    indicator: '',
    questionText: '',
    optA: '',
    optB: '',
    optC: '',
    optD: '',
    correctAnswer: '',
    scoreWeight: 10,
    rubric: 'Skor penuh jika jawaban tepat sesuai kunci.',
  });

  const [aiCount, setAiCount] = useState(5);
  const [aiTopic, setAiTopic] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [pkgTitle, setPkgTitle] = useState(`Kuis Harian ${profile?.subjectsTaught || 'IPA'}`);
  const [pkgType, setPkgType] = useState<'harian' | 'kuis'>('kuis');
  const [selectedQIds, setSelectedQIds] = useState<string[]>([]);
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [publishedQuizId, setPublishedQuizId] = useState<string | null>(null);
  const [submissions, setSubmissions] = useState<PublicQuizSubmission[]>([]);
  const [previewPayload, setPreviewPayload] = useState<PrintableDocumentPayload | null>(null);

  const dailyAssessments = useMemo(
    () => assessments.filter((a) => a.assessmentType === 'harian' || a.assessmentType === 'kuis'),
    [assessments],
  );

  const saveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const options =
      qForm.questionType === 'PG' || qForm.questionType === 'PG_KOMPLEKS'
        ? [qForm.optA, qForm.optB, qForm.optC, qForm.optD].filter((x) => x.trim())
        : qForm.questionType === 'BENAR_SALAH'
        ? ['Benar', 'Salah']
        : [];

    const created = await createRecord(
      'questionBanks',
      'qb',
      {
        subjectName: qForm.subjectName,
        gradeLevel: qForm.gradeLevel,
        semester: qForm.semester,
        category: qForm.category,
        cognitiveLevel: qForm.cognitiveLevel,
        difficulty: qForm.difficulty,
        questionType: qForm.questionType,
        indicator: qForm.indicator,
        questionText: qForm.questionText,
        options,
        correctAnswer: qForm.correctAnswer,
        scoreWeight: qForm.scoreWeight,
        rubric: qForm.rubric,
      },
      { docType: 'Bank Soal', title: qForm.questionText.slice(0, 60), module: 'Soal Harian & Kuis' },
    );
    setSelectedQIds((prev) => [...prev, created.id]);
    setQForm((f) => ({ ...f, questionText: '', optA: '', optB: '', optC: '', optD: '', correctAnswer: '' }));
  };

  const generateAiQuestions = async () => {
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
        subjectName: qForm.subjectName,
        gradeLevel: qForm.gradeLevel,
        category: qForm.category,
        questionType: qForm.questionType,
        difficulty: qForm.difficulty,
        count: aiCount,
        topic: aiTopic || qForm.indicator || qForm.subjectName,
      },
    });
    setAiBusy(false);

    if (!res.ok) {
      setNotice(res.error);
      return;
    }

    const newIds: string[] = [];
    for (const item of res.data) {
      const created = await createRecord('questionBanks', 'qb', {
        subjectName: qForm.subjectName,
        gradeLevel: qForm.gradeLevel,
        semester: qForm.semester,
        category: qForm.category,
        cognitiveLevel: item.cognitiveLevel || 'C2',
        difficulty: (['Mudah', 'Sedang', 'Sulit'].includes(item.difficulty) ? item.difficulty : 'Sedang') as 'Mudah' | 'Sedang' | 'Sulit',
        questionType: (['PG', 'PG_KOMPLEKS', 'BENAR_SALAH', 'MENJODOHKAN', 'ISIAN', 'URAIAN'].includes(item.questionType)
          ? item.questionType
          : qForm.questionType) as QuestionType,
        indicator: item.indicator || '',
        questionText: item.questionText,
        options: Array.isArray(item.options) ? item.options.slice(0, 8) : [],
        correctAnswer: item.correctAnswer || '',
        scoreWeight: Number(item.scoreWeight) || 10,
        rubric: item.rubric || '',
      });
      newIds.push(created.id);
    }
    setSelectedQIds((prev) => [...prev, ...newIds]);
    setNotice(`Berhasil membuat ${newIds.length} soal dan menambahkannya ke Bank Soal.`);
  };

  const shuffleArray = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const savePackageAndPublish = async (publishInteractive: boolean) => {
    if (selectedQIds.length === 0) return;
    const ass = await createRecord(
      'assessments',
      'ass',
      {
        assessmentType: pkgType,
        title: pkgTitle,
        subjectName: qForm.subjectName,
        gradeLevel: qForm.gradeLevel,
        semester: qForm.semester,
        durationMinutes,
        passingGrade: 75,
        questionIds: selectedQIds,
        shuffleQuestions,
        shuffleOptions,
        isPublishedQuiz: publishInteractive,
      },
      { docType: pkgType === 'kuis' ? 'Kuis' : 'Soal Harian', title: pkgTitle, module: 'Soal Harian & Kuis' },
    );

    if (publishInteractive && firebaseUser) {
      let chosen = questionBanks.filter((q) => selectedQIds.includes(q.id));
      if (shuffleQuestions) chosen = shuffleArray(chosen);
      const quizId = makeId('quiz');
      await setDoc(doc(db, 'publicQuizzes', quizId), {
        ownerId: firebaseUser.uid,
        assessmentId: ass.id,
        title: pkgTitle,
        subjectName: qForm.subjectName,
        gradeLevel: qForm.gradeLevel,
        durationMinutes,
        active: true,
        questions: chosen.map((q) => ({
          id: q.id,
          questionType: q.questionType,
          questionText: q.questionText,
          options: shuffleOptions && q.options ? shuffleArray(q.options) : q.options || [],
          scoreWeight: q.scoreWeight || 10,
        })),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setPublishedQuizId(quizId);
      setNotice(`Kuis digital interaktif dipublikasikan dengan kode: ${quizId}`);
    }
  };

  const loadQuizSubmissions = async () => {
    if (!firebaseUser) return;
    const q = query(
      collection(db, 'publicQuizSubmissions'),
      where('ownerId', '==', firebaseUser.uid),
      limit(50),
    );
    const snap = await getDocs(q);
    setSubmissions(snap.docs.map((d) => ({ ...(d.data() as Omit<PublicQuizSubmission, 'id'>), id: d.id })));
  };

  const gradeSubmission = (sub: PublicQuizSubmission) => {
    let earned = 0;
    let maxScore = 0;
    for (const ans of sub.answers) {
      const q = questionBanks.find((item) => item.id === ans.questionId);
      if (!q) continue;
      const weight = q.scoreWeight || 10;
      maxScore += weight;
      if (q.correctAnswer && ans.answer.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase()) {
        earned += weight;
      }
    }
    return { earned, maxScore, pct: maxScore > 0 ? Math.round((earned / maxScore) * 100) : 0 };
  };

  const printQuestionsOnly = (qIds: string[], titleStr: string) => {
    let items: QuestionBankItem[] = questionBanks.filter((q) => qIds.includes(q.id));
    if (shuffleQuestions) items = shuffleArray(items);

    setPreviewPayload({
      title: titleStr,
      subtitle: `Naskah Soal (${qForm.subjectName} · Kelas ${qForm.gradeLevel})`,
      metaLines: [`Durasi: ${durationMinutes} Menit`, 'Nama Siswa: ________________________ Kelas: ______'],
      sections: [
        {
          heading: 'Daftar Pertanyaan',
          paragraphs: items.map((q, idx) => {
            const opts = shuffleOptions && q.options ? shuffleArray(q.options) : q.options || [];
            const optText = opts.length > 0 ? '\n' + opts.map((o, oi) => `   ${String.fromCharCode(65 + oi)}. ${o}`).join('\n') : '\n   Jawaban: ............................................';
            return `${idx + 1}. [${q.questionType}] ${q.questionText}${optText}`;
          }),
        },
      ],
    });
  };

  const printAnswerKeyAndBlueprint = (qIds: string[], titleStr: string) => {
    const items = questionBanks.filter((q) => qIds.includes(q.id));
    setPreviewPayload({
      title: `Kunci Jawaban, Kisi-Kisi & Rubrik — ${titleStr}`,
      subtitle: `${qForm.subjectName} · Kelas ${qForm.gradeLevel}`,
      excelSheetName: 'Kisi_Kisi_Soal',
      sections: [
        {
          heading: 'Kisi-Kisi, Kunci Jawaban & Rubrik Penilaian',
          table: {
            headers: ['No', 'Tipe', 'Level', 'Indikator', 'Kunci Jawaban', 'Skor', 'Rubrik'],
            rows: items.map((q, idx) => [
              idx + 1,
              q.questionType,
              q.cognitiveLevel || '-',
              q.indicator || '-',
              q.correctAnswer || '-',
              q.scoreWeight || 10,
              q.rubric || '-',
            ]),
          },
        },
      ],
    });
  };

  return (
    <div className="space-y-6">
      {/* AI Generator */}
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">Soal Harian, Kuis &amp; Bank Soal</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Mendukung 6 bentuk soal, acak soal &amp; opsi, cetak terpisah soal/kunci, dan kuis digital interaktif siswa.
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
              title="Jumlah soal AI"
            />
            <input
              type="text"
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              placeholder="Topik soal AI..."
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
            />
            <button
              type="button"
              disabled={aiBusy}
              onClick={generateAiQuestions}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {aiBusy ? 'Membuat Soal...' : 'Generate Soal AI'}
            </button>
          </div>
        </div>

        {notice && (
          <div className="rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 px-3 py-2 text-xs text-sky-900 dark:text-sky-200">
            {notice}
          </div>
        )}

        {/* Manual Question Input */}
        <form onSubmit={saveQuestion} className="grid grid-cols-1 md:grid-cols-6 gap-3 text-xs pt-3 border-t border-slate-100 dark:border-slate-800">
          <select
            value={qForm.questionType}
            onChange={(e) => setQForm((f) => ({ ...f, questionType: e.target.value as QuestionType }))}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2"
          >
            <option value="PG">Pilihan Ganda</option>
            <option value="PG_KOMPLEKS">PG Kompleks</option>
            <option value="BENAR_SALAH">Benar / Salah</option>
            <option value="MENJODOHKAN">Menjodohkan</option>
            <option value="ISIAN">Isian Singkat</option>
            <option value="URAIAN">Uraian</option>
          </select>
          <select
            value={qForm.difficulty}
            onChange={(e) => setQForm((f) => ({ ...f, difficulty: e.target.value as 'Mudah' | 'Sedang' | 'Sulit' }))}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2"
          >
            <option value="Mudah">Mudah</option>
            <option value="Sedang">Sedang</option>
            <option value="Sulit">Sulit</option>
          </select>
          <input
            type="text"
            value={qForm.cognitiveLevel}
            onChange={(e) => setQForm((f) => ({ ...f, cognitiveLevel: e.target.value }))}
            placeholder="Level (C1-C6)"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2"
          />
          <input
            type="number"
            value={qForm.scoreWeight}
            onChange={(e) => setQForm((f) => ({ ...f, scoreWeight: Number(e.target.value) || 10 }))}
            placeholder="Bobot Skor"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 font-mono-num"
          />
          <input
            type="text"
            value={qForm.indicator}
            onChange={(e) => setQForm((f) => ({ ...f, indicator: e.target.value }))}
            placeholder="Indikator Soal (Kisi-Kisi)"
            className="md:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2"
          />

          <textarea
            required
            rows={2}
            value={qForm.questionText}
            onChange={(e) => setQForm((f) => ({ ...f, questionText: e.target.value }))}
            placeholder="Tuliskan teks pertanyaan di sini..."
            className="md:col-span-6 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
          />

          {(qForm.questionType === 'PG' || qForm.questionType === 'PG_KOMPLEKS') && (
            <>
              <input type="text" value={qForm.optA} onChange={(e) => setQForm((f) => ({ ...f, optA: e.target.value }))} placeholder="Opsi A" className="md:col-span-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5" />
              <input type="text" value={qForm.optB} onChange={(e) => setQForm((f) => ({ ...f, optB: e.target.value }))} placeholder="Opsi B" className="md:col-span-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5" />
              <input type="text" value={qForm.optC} onChange={(e) => setQForm((f) => ({ ...f, optC: e.target.value }))} placeholder="Opsi C" className="md:col-span-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5" />
              <input type="text" value={qForm.optD} onChange={(e) => setQForm((f) => ({ ...f, optD: e.target.value }))} placeholder="Opsi D" className="md:col-span-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5" />
            </>
          )}

          <input
            type="text"
            required
            value={qForm.correctAnswer}
            onChange={(e) => setQForm((f) => ({ ...f, correctAnswer: e.target.value }))}
            placeholder="Kunci Jawaban"
            className="md:col-span-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <input
            type="text"
            value={qForm.rubric}
            onChange={(e) => setQForm((f) => ({ ...f, rubric: e.target.value }))}
            placeholder="Rubrik Penilaian"
            className="md:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F294A] px-3 py-2 font-semibold text-white hover:bg-[#173A67]"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah ke Bank Soal
          </button>
        </form>
      </section>

      {/* Bank Soal Selection & Package Builder */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">Bank Soal ({questionBanks.length})</h3>
            <button
              type="button"
              onClick={() => setSelectedQIds(questionBanks.map((q) => q.id))}
              className="text-xs font-semibold text-[#0F294A] dark:text-sky-400 hover:underline"
            >
              Pilih Semua
            </button>
          </div>
          <div className="max-h-96 overflow-y-auto space-y-2">
            {questionBanks.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada soal. Tambahkan manual atau gunakan Generator Soal AI.</p>
            ) : (
              questionBanks.map((q) => {
                const checked = selectedQIds.includes(q.id);
                return (
                  <div
                    key={q.id}
                    className={`rounded-lg border p-3 text-xs flex items-start justify-between gap-2 ${
                      checked
                        ? 'border-[#0F294A] bg-sky-50/60 dark:bg-slate-800/80'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <label className="flex items-start gap-2.5 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setSelectedQIds((prev) =>
                            e.target.checked ? [...prev, q.id] : prev.filter((id) => id !== q.id),
                          )
                        }
                        className="mt-1"
                      />
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">
                          [{q.questionType} · {q.difficulty || 'Sedang'} · {q.scoreWeight || 10} poin]
                        </div>
                        <p className="mt-0.5 text-slate-700 dark:text-slate-300">{q.questionText}</p>
                        <div className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                          Kunci: {q.correctAnswer || '-'}
                        </div>
                      </div>
                    </label>
                    <button
                      type="button"
                      onClick={() => deleteRecord('questionBanks', q.id)}
                      className="text-rose-500 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <h3 className="text-sm font-bold">Rakit Paket Soal / Kuis Digital</h3>
          <div className="space-y-3 text-xs">
            <input
              type="text"
              value={pkgTitle}
              onChange={(e) => setPkgTitle(e.target.value)}
              placeholder="Judul Paket Soal / Kuis"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={pkgType}
                onChange={(e) => setPkgType(e.target.value as 'harian' | 'kuis')}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              >
                <option value="kuis">Kuis Interaktif</option>
                <option value="harian">Soal Harian</option>
              </select>
              <input
                type="number"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value) || 30)}
                placeholder="Durasi (Menit)"
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono-num"
              />
            </div>

            <div className="flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={shuffleQuestions}
                  onChange={(e) => setShuffleQuestions(e.target.checked)}
                />
                <Shuffle className="w-3.5 h-3.5" /> Acak Soal
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={shuffleOptions}
                  onChange={(e) => setShuffleOptions(e.target.checked)}
                />
                Acak Pilihan Jawaban
              </label>
            </div>

            <div className="text-xs text-slate-500">
              Terpilih: <strong className="font-mono-num">{selectedQIds.length}</strong> butir soal
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={selectedQIds.length === 0}
                onClick={() => printQuestionsOnly(selectedQIds, pkgTitle)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 py-2 font-medium disabled:opacity-50"
              >
                <FileText className="w-3.5 h-3.5" />
                Cetak Soal Saja
              </button>
              <button
                type="button"
                disabled={selectedQIds.length === 0}
                onClick={() => printAnswerKeyAndBlueprint(selectedQIds, pkgTitle)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 py-2 font-medium disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Cetak Kunci &amp; Kisi
              </button>
            </div>

            <button
              type="button"
              disabled={selectedQIds.length === 0}
              onClick={() => savePackageAndPublish(true)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F294A] py-2.5 text-xs font-semibold text-white hover:bg-[#173A67] disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 text-amber-400" />
              Simpan &amp; Terbitkan Kuis Digital Siswa
            </button>

            {publishedQuizId && (
              <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3 space-y-2">
                <div className="font-bold text-slate-900 dark:text-white">
                  Kode Kuis Digital: <span className="font-mono-num">{publishedQuizId}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const url = `${window.location.origin}/#/kuis/${publishedQuizId}`;
                      navigator.clipboard?.writeText(url);
                      setNotice(`Tautan kuis disalin: ${url}`);
                    }}
                    className="inline-flex items-center gap-1 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] font-medium"
                  >
                    <Copy className="w-3 h-3" /> Salin Tautan Siswa
                  </button>
                  <button
                    type="button"
                    onClick={() => onLaunchStudentQuiz(publishedQuizId)}
                    className="inline-flex items-center gap-1 rounded bg-[#0F294A] px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    <Eye className="w-3 h-3" /> Buka Mode Siswa
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Saved Packages & Quiz Submissions */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="text-sm font-bold mb-3">Arsip Paket Soal Harian &amp; Kuis ({dailyAssessments.length})</h3>
          <div className="space-y-2.5">
            {dailyAssessments.map((a) => (
              <div key={a.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-bold">{a.title}</div>
                  <div className="text-[11px] text-slate-500">
                    {a.assessmentType.toUpperCase()} · {a.questionIds.length} Soal · {a.durationMinutes || 30} Menit
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => printQuestionsOnly(a.questionIds, a.title)}
                    className="rounded bg-[#0F294A] px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    Soal
                  </button>
                  <button
                    type="button"
                    onClick={() => printAnswerKeyAndBlueprint(a.questionIds, a.title)}
                    className="rounded border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] font-medium"
                  >
                    Kunci
                  </button>
                  <button type="button" onClick={() => deleteRecord('assessments', a.id)} className="p-1 text-rose-500">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">Kiriman Kuis Digital Siswa</h3>
            <button
              type="button"
              onClick={loadQuizSubmissions}
              className="rounded-lg bg-sky-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-[#0F294A] dark:text-sky-400"
            >
              Muat Hasil Siswa
            </button>
          </div>
          {submissions.length === 0 ? (
            <p className="text-xs text-slate-500">
              Klik &ldquo;Muat Hasil Siswa&rdquo; untuk melihat jawaban kuis yang dikirim peserta didik.
            </p>
          ) : (
            <div className="space-y-2">
              {submissions.map((sub) => {
                const graded = gradeSubmission(sub);
                return (
                  <div key={sub.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold">{sub.studentName}</div>
                      <div className="text-[11px] text-slate-500">
                        Kelas: {sub.className || '-'} · NIS: {sub.studentNis || '-'}
                      </div>
                    </div>
                    <div className="text-right font-mono-num">
                      <div className="font-bold text-[#0F294A] dark:text-sky-400">
                        {graded.pct} ({graded.earned}/{graded.maxScore})
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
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
