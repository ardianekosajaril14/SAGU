import React, { useEffect, useState } from 'react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { ArrowLeft, CheckCircle2, Clock } from 'lucide-react';
import { db } from '../../lib/firebase';
import { makeId } from '../../lib/firestoreService';
import type { PublicQuiz } from '../../types/sagu';

interface PublicQuizRunnerProps {
  quizId: string;
  onExit: () => void;
}

export const PublicQuizRunner: React.FC<PublicQuizRunnerProps> = ({ quizId, onExit }) => {
  const [quiz, setQuiz] = useState<PublicQuiz | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [studentName, setStudentName] = useState('');
  const [studentNis, setStudentNis] = useState('');
  const [className, setClassName] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const snap = await getDoc(doc(db, 'publicQuizzes', quizId));
        if (!snap.exists()) {
          if (mounted) setError('Kuis tidak ditemukan atau sudah dinonaktifkan oleh guru.');
        } else {
          if (mounted) setQuiz({ ...(snap.data() as Omit<PublicQuiz, 'id'>), id: snap.id });
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Gagal memuat kuis.');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [quizId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quiz || !studentName.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const subId = makeId('qsub');
      await setDoc(doc(db, 'publicQuizSubmissions', subId), {
        quizId: quiz.id,
        ownerId: quiz.ownerId,
        studentName: studentName.trim(),
        studentNis: studentNis.trim(),
        className: className.trim(),
        answers: quiz.questions.map((q) => ({
          questionId: q.id,
          answer: answers[q.id] || '',
        })),
        createdAt: serverTimestamp(),
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim jawaban kuis.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 sm:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F294A] dark:text-sky-400 hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke SAGU
          </button>
          <span className="text-xs text-slate-500 font-mono-num">Kode Kuis: {quizId}</span>
        </div>

        {loading && (
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center text-sm">
            Memuat soal kuis...
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 p-6 text-sm text-rose-800 dark:text-rose-200">
            {error}
          </div>
        )}

        {submitted && (
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <h2 className="text-xl font-bold">Jawaban Berhasil Dikirim!</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Terima kasih, <strong>{studentName}</strong>. Jawaban kuis Anda telah tercatat untuk diperiksa dan dinilai oleh guru.
            </p>
            <button
              type="button"
              onClick={onExit}
              className="mt-4 rounded-lg bg-[#0F294A] px-5 py-2.5 text-xs font-semibold text-white"
            >
              Selesai
            </button>
          </div>
        )}

        {!loading && quiz && !submitted && (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="rounded-xl bg-[#0F294A] text-white p-6">
              <div className="text-xs text-amber-300 font-semibold">
                {quiz.subjectName || 'Kuis Pembelajaran'} · Kelas {quiz.gradeLevel || '-'}
              </div>
              <h1 className="text-xl font-bold mt-1">{quiz.title}</h1>
              <div className="mt-2 flex items-center gap-4 text-xs text-sky-200">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  Durasi: {quiz.durationMinutes || 30} Menit
                </span>
                <span>{quiz.questions.length} Soal</span>
              </div>
            </div>

            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Nama Lengkap Siswa *</label>
                <input
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">NIS / NISN</label>
                <input
                  type="text"
                  value={studentNis}
                  onChange={(e) => setStudentNis(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Kelas</label>
                <input
                  type="text"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="Contoh: VII-A"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
                />
              </div>
            </div>

            {quiz.questions.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3"
              >
                <div className="text-xs font-semibold text-slate-500">
                  Soal {idx + 1} · Bobot {q.scoreWeight || 10}
                </div>
                <p className="text-sm font-medium text-slate-900 dark:text-white whitespace-pre-line">
                  {q.questionText}
                </p>

                {q.options && q.options.length > 0 ? (
                  <div className="space-y-2">
                    {q.options.map((opt, oIdx) => (
                      <label
                        key={oIdx}
                        className={`flex items-center gap-3 rounded-lg border p-3 text-xs cursor-pointer transition-colors ${
                          answers[q.id] === opt
                            ? 'border-[#0F294A] bg-sky-50 dark:bg-slate-800 dark:border-sky-400'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`q_${q.id}`}
                          checked={answers[q.id] === opt}
                          onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <textarea
                    rows={3}
                    value={answers[q.id] || ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder="Tuliskan jawaban Anda di sini..."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-xs"
                  />
                )}
              </div>
            ))}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#0F294A] py-3 text-sm font-bold text-white hover:bg-[#173A67] disabled:opacity-60"
            >
              {submitting ? 'Mengirim Jawaban...' : 'Kirim Jawaban Kuis'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
