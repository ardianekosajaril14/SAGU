import React, { useMemo, useState } from 'react';
import { Award, FileSpreadsheet, Save, SlidersHorizontal } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSaguData } from '../../context/SaguDataContext';
import type { PrintableDocumentPayload } from '../../lib/exportUtils';
import type { GradeWeights } from '../../types/sagu';
import { DocumentPreviewModal } from '../common/DocumentPreviewModal';

interface EditableScores {
  taskScore: number;
  quizScore: number;
  practiceScore: number;
  projectScore: number;
  formativeScore: number;
  summativeScore: number;
  stsScore: number;
  sasScore: number;
}

export const GradesView: React.FC = () => {
  const { profile } = useAuth();
  const {
    classes,
    students,
    grades,
    gradeWeights,
    setGradeWeights,
    createRecord,
    updateRecord,
  } = useSaguData();

  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id || 'ALL');
  const [subjectName, setSubjectName] = useState(profile?.subjectsTaught || 'Ilmu Pengetahuan Alam');
  const [kktp, setKktp] = useState(75);
  const [showRank, setShowRank] = useState(true);
  const [showWeights, setShowWeights] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, EditableScores>>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [previewPayload, setPreviewPayload] = useState<PrintableDocumentPayload | null>(null);

  const totalWeight = useMemo(
    () =>
      gradeWeights.task +
      gradeWeights.quiz +
      gradeWeights.practice +
      gradeWeights.project +
      gradeWeights.formative +
      gradeWeights.summative +
      gradeWeights.sts +
      gradeWeights.sas,
    [gradeWeights],
  );

  const computeFinal = (s: EditableScores) => {
    const denom = totalWeight > 0 ? totalWeight : 100;
    const weighted =
      s.taskScore * gradeWeights.task +
      s.quizScore * gradeWeights.quiz +
      s.practiceScore * gradeWeights.practice +
      s.projectScore * gradeWeights.project +
      s.formativeScore * gradeWeights.formative +
      s.summativeScore * gradeWeights.summative +
      s.stsScore * gradeWeights.sts +
      s.sasScore * gradeWeights.sas;
    return Math.round((weighted / denom) * 10) / 10;
  };

  const classStudents = useMemo(
    () => students.filter((st) => selectedClassId === 'ALL' || st.classId === selectedClassId),
    [students, selectedClassId],
  );

  const rows = useMemo(() => {
    const list = classStudents.map((st) => {
      const existing = grades.find(
        (g) => g.studentId === st.id && g.subjectName.toLowerCase() === subjectName.toLowerCase(),
      );
      const scores: EditableScores = drafts[st.id] || {
        taskScore: existing?.taskScore ?? 0,
        quizScore: existing?.quizScore ?? 0,
        practiceScore: existing?.practiceScore ?? 0,
        projectScore: existing?.projectScore ?? 0,
        formativeScore: existing?.formativeScore ?? 0,
        summativeScore: existing?.summativeScore ?? 0,
        stsScore: existing?.stsScore ?? 0,
        sasScore: existing?.sasScore ?? 0,
      };
      const finalScore = computeFinal(scores);
      return {
        student: st,
        existingId: existing?.id,
        scores,
        finalScore,
        achieved: finalScore >= kktp,
      };
    });

    const sorted = [...list].sort((a, b) => b.finalScore - a.finalScore);
    return list.map((row) => ({
      ...row,
      rank: sorted.findIndex((x) => x.student.id === row.student.id) + 1,
    }));
  }, [classStudents, grades, subjectName, drafts, gradeWeights, kktp]);

  const updateCell = (studentId: string, field: keyof EditableScores, val: number, base: EditableScores) => {
    const clamped = Math.min(100, Math.max(0, Number(val) || 0));
    setDrafts((prev) => ({
      ...prev,
      [studentId]: { ...base, [field]: clamped },
    }));
  };

  const saveAllGrades = async () => {
    setSaving(true);
    setNotice(null);
    try {
      for (const r of rows) {
        const payload = {
          studentId: r.student.id,
          studentName: r.student.fullName,
          classId: r.student.classId,
          className: r.student.className || '',
          subjectName,
          semester: profile?.activeSemester || 'Ganjil',
          academicYear: profile?.activeAcademicYear || '2026/2027',
          ...r.scores,
          finalScore: r.finalScore,
          kktp,
          achieved: r.achieved,
        };
        if (r.existingId) {
          await updateRecord('grades', r.existingId, payload);
        } else {
          await createRecord('grades', 'grd', payload);
        }
      }
      setNotice(`Berhasil menyimpan ${rows.length} daftar nilai untuk mata pelajaran ${subjectName}.`);
    } finally {
      setSaving(false);
    }
  };

  const openExport = () => {
    const clsLabel =
      selectedClassId === 'ALL'
        ? 'Semua Kelas'
        : classes.find((c) => c.id === selectedClassId)?.name || 'Kelas';
    setPreviewPayload({
      title: `Daftar Nilai — ${subjectName} (${clsLabel})`,
      subtitle: `KKTP: ${kktp} · Semester ${profile?.activeSemester || 'Ganjil'}`,
      metaLines: [
        `Bobot: Tugas ${gradeWeights.task}%, Kuis ${gradeWeights.quiz}%, Praktik ${gradeWeights.practice}%, Proyek ${gradeWeights.project}%, Formatif ${gradeWeights.formative}%, Sumatif ${gradeWeights.summative}%, STS ${gradeWeights.sts}%, SAS ${gradeWeights.sas}%`,
      ],
      excelSheetName: 'Daftar_Nilai',
      sections: [
        {
          heading: 'Rekapitulasi Nilai Peserta Didik',
          table: {
            headers: [
              'No',
              'Nama Peserta Didik',
              'Tugas',
              'Kuis',
              'Praktik',
              'Proyek',
              'Formatif',
              'Sumatif',
              'STS',
              'SAS',
              'Nilai Akhir',
              'Ketuntasan',
              ...(showRank ? ['Peringkat'] : []),
            ],
            rows: rows.map((r, i) => [
              i + 1,
              r.student.fullName,
              r.scores.taskScore,
              r.scores.quizScore,
              r.scores.practiceScore,
              r.scores.projectScore,
              r.scores.formativeScore,
              r.scores.summativeScore,
              r.scores.stsScore,
              r.scores.sasScore,
              r.finalScore,
              r.achieved ? 'Tuntas' : 'Belum Tuntas',
              ...(showRank ? [r.rank] : []),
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
            <h2 className="text-base font-bold">Daftar Nilai Peserta Didik</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Terhubung dengan Data Kelas Saya. Atur bobot penilaian dan KKTP sesuai kebijakan satuan pendidikan.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowWeights((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Konfigurasi Bobot ({totalWeight}%)
            </button>
            <button
              type="button"
              onClick={openExport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Ekspor Excel / PDF
            </button>
            <button
              type="button"
              disabled={saving || rows.length === 0}
              onClick={saveAllGrades}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#173A67] disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Menyimpan...' : 'Simpan Semua Nilai'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          >
            <option value="ALL">Semua Kelas</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                Kelas {c.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={subjectName}
            onChange={(e) => setSubjectName(e.target.value)}
            placeholder="Mata Pelajaran"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <div className="flex items-center gap-2">
            <label className="font-medium shrink-0">KKTP:</label>
            <input
              type="number"
              min={0}
              max={100}
              value={kktp}
              onChange={(e) => setKktp(Number(e.target.value) || 75)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono-num"
            />
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showRank}
              onChange={(e) => setShowRank(e.target.checked)}
            />
            <Award className="w-3.5 h-3.5 text-amber-500" />
            Tampilkan Peringkat
          </label>
        </div>

        {showWeights && (
          <div className="rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 text-xs">
            {(
              [
                ['task', 'Tugas (%)'],
                ['quiz', 'Kuis (%)'],
                ['practice', 'Praktik (%)'],
                ['project', 'Proyek (%)'],
                ['formative', 'Formatif (%)'],
                ['summative', 'Sumatif (%)'],
                ['sts', 'STS (%)'],
                ['sas', 'SAS (%)'],
              ] as Array<[keyof GradeWeights, string]>
            ).map(([key, label]) => (
              <div key={key}>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">{label}</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={gradeWeights[key]}
                  onChange={(e) =>
                    setGradeWeights({ ...gradeWeights, [key]: Number(e.target.value) || 0 })
                  }
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono-num"
                />
              </div>
            ))}
          </div>
        )}

        {notice && (
          <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200">
            {notice}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                <th className="p-2 text-left">Nama Siswa</th>
                <th className="p-2 text-center">Tugas</th>
                <th className="p-2 text-center">Kuis</th>
                <th className="p-2 text-center">Praktik</th>
                <th className="p-2 text-center">Proyek</th>
                <th className="p-2 text-center">Formatif</th>
                <th className="p-2 text-center">Sumatif</th>
                <th className="p-2 text-center">STS</th>
                <th className="p-2 text-center">SAS</th>
                <th className="p-2 text-right">Akhir</th>
                <th className="p-2 text-center">Status</th>
                {showRank && <th className="p-2 text-center">Rank</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-8 text-center text-slate-500">
                    Belum ada peserta didik. Tambahkan siswa di menu Data Kelas Saya terlebih dahulu.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.student.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="p-2 font-medium min-w-[160px]">{r.student.fullName}</td>
                    {(
                      [
                        'taskScore',
                        'quizScore',
                        'practiceScore',
                        'projectScore',
                        'formativeScore',
                        'summativeScore',
                        'stsScore',
                        'sasScore',
                      ] as Array<keyof EditableScores>
                    ).map((field) => (
                      <td key={field} className="p-1.5 text-center">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={r.scores[field]}
                          onChange={(e) =>
                            updateCell(r.student.id, field, Number(e.target.value), r.scores)
                          }
                          className="w-14 text-center rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 py-1 font-mono-num"
                        />
                      </td>
                    ))}
                    <td className="p-2 text-right font-bold font-mono-num text-[#0F294A] dark:text-sky-400">
                      {r.finalScore}
                    </td>
                    <td className="p-2 text-center">
                      <span
                        className={`text-[11px] font-semibold ${
                          r.achieved ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {r.achieved ? 'Tuntas' : 'Bimbingan'}
                      </span>
                    </td>
                    {showRank && (
                      <td className="p-2 text-center font-mono-num font-bold">#{r.rank}</td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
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
