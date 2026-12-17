import React, { useEffect, useMemo, useState } from 'react';
import { FileSpreadsheet, Save, Sparkles, Wand2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSaguData } from '../../context/SaguDataContext';
import { checkAiStatus, requestAiGeneration } from '../../lib/aiService';
import type { PrintableDocumentPayload } from '../../lib/exportUtils';
import { DocumentPreviewModal } from '../common/DocumentPreviewModal';

export const ReportDescView: React.FC = () => {
  const { profile } = useAuth();
  const {
    classes,
    students,
    grades,
    learningObjectives,
    reportDescriptions,
    createRecord,
    updateRecord,
  } = useSaguData();

  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id || 'ALL');
  const [subjectName, setSubjectName] = useState(profile?.subjectsTaught || 'Ilmu Pengetahuan Alam');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [masteredCompetencies, setMasteredCompetencies] = useState('');
  const [improvementCompetencies, setImprovementCompetencies] = useState('');
  const [descriptionText, setDescriptionText] = useState('');
  const [aiAvailable, setAiAvailable] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [previewPayload, setPreviewPayload] = useState<PrintableDocumentPayload | null>(null);

  useEffect(() => {
    checkAiStatus().then(setAiAvailable);
  }, []);

  const classStudents = useMemo(
    () => students.filter((s) => selectedClassId === 'ALL' || s.classId === selectedClassId),
    [students, selectedClassId],
  );

  useEffect(() => {
    if (!selectedStudentId && classStudents.length > 0) {
      setSelectedStudentId(classStudents[0].id);
    } else if (selectedStudentId && !classStudents.some((s) => s.id === selectedStudentId)) {
      setSelectedStudentId(classStudents[0]?.id || '');
    }
  }, [classStudents, selectedStudentId]);

  const activeStudent = useMemo(
    () => classStudents.find((s) => s.id === selectedStudentId) || null,
    [classStudents, selectedStudentId],
  );

  const studentGrade = useMemo(() => {
    if (!activeStudent) return null;
    return (
      grades.find(
        (g) =>
          g.studentId === activeStudent.id &&
          g.subjectName.toLowerCase() === subjectName.toLowerCase(),
      ) || null
    );
  }, [grades, activeStudent, subjectName]);

  const subjectTps = useMemo(
    () =>
      learningObjectives.filter(
        (tp) =>
          tp.subjectName.toLowerCase().includes(subjectName.toLowerCase()) ||
          subjectName.toLowerCase().includes(tp.subjectName.toLowerCase()),
      ),
    [learningObjectives, subjectName],
  );

  const existingDesc = useMemo(() => {
    if (!activeStudent) return null;
    return (
      reportDescriptions.find(
        (d) =>
          d.studentId === activeStudent.id &&
          d.subjectName.toLowerCase() === subjectName.toLowerCase(),
      ) || null
    );
  }, [reportDescriptions, activeStudent, subjectName]);

  useEffect(() => {
    if (existingDesc) {
      setMasteredCompetencies(existingDesc.masteredCompetencies || '');
      setImprovementCompetencies(existingDesc.improvementCompetencies || '');
      setDescriptionText(existingDesc.descriptionText || '');
    } else {
      setMasteredCompetencies('');
      setImprovementCompetencies('');
      setDescriptionText('');
    }
  }, [existingDesc, selectedStudentId, subjectName]);

  const handleRuleBasedCompose = () => {
    if (!activeStudent) return;
    if (studentGrade === null && subjectTps.length === 0) {
      setNotice('Data nilai atau Tujuan Pembelajaran (TP) belum tersedia. Tambahkan nilai di Daftar Nilai atau TP di menu CP & TP terlebih dahulu.');
      return;
    }

    const score = studentGrade?.finalScore;
    const kktp = studentGrade?.kktp ?? 75;
    const tpList = subjectTps.map((tp) => tp.description);

    const mastered = masteredCompetencies.trim() || tpList[0] || '';
    const needImprove = improvementCompetencies.trim() || (score !== undefined && score < kktp ? tpList[tpList.length - 1] || '' : '');

    if (!mastered && score === undefined) {
      setNotice('Silakan isi kompetensi yang dikuasai/perlu ditingkatkan secara manual sesuai hasil belajar aktual.');
      return;
    }

    setMasteredCompetencies(mastered);
    setImprovementCompetencies(needImprove);

    const parts: string[] = [];
    if (score !== undefined) {
      if (score >= 88) {
        parts.push(
          `Ananda ${activeStudent.fullName} menunjukkan penguasaan yang sangat baik pada mata pelajaran ${subjectName} dengan capaian nilai akhir ${score}${mastered ? `, terutama dalam ${mastered.charAt(0).toLowerCase() + mastered.slice(1)}` : ''}.`,
        );
      } else if (score >= kktp) {
        parts.push(
          `Ananda ${activeStudent.fullName} menunjukkan penguasaan yang baik pada mata pelajaran ${subjectName} dengan capaian nilai akhir ${score}${mastered ? `, khususnya pada kompetensi ${mastered.charAt(0).toLowerCase() + mastered.slice(1)}` : ''}.`,
        );
      } else {
        parts.push(
          `Ananda ${activeStudent.fullName} menunjukkan usaha belajar pada mata pelajaran ${subjectName} dengan capaian nilai akhir ${score}${mastered ? ` dan mulai memahami ${mastered.charAt(0).toLowerCase() + mastered.slice(1)}` : ''}.`,
        );
      }
    } else if (mastered) {
      parts.push(
        `Ananda ${activeStudent.fullName} menunjukkan capaian yang positif pada mata pelajaran ${subjectName}, khususnya dalam ${mastered.charAt(0).toLowerCase() + mastered.slice(1)}.`,
      );
    }

    if (needImprove) {
      parts.push(
        `Perlu pendampingan dan penguatan lebih lanjut pada kompetensi ${needImprove.charAt(0).toLowerCase() + needImprove.slice(1)} agar pemahaman semakin optimal.`,
      );
    } else {
      parts.push('Pertahankan ketekunan serta terus kembangkan rasa ingin tahu dalam pembelajaran.');
    }

    setDescriptionText(parts.join(' ').slice(0, 3000));
    setNotice('Narasi deskripsi rapor disusun berdasarkan data nilai dan TP aktual.');
  };

  const handleAiCompose = async () => {
    if (!activeStudent) return;
    setAiLoading(true);
    setNotice(null);
    try {
      const scoreText = studentGrade ? `Nilai Akhir: ${studentGrade.finalScore} (KKTP ${studentGrade.kktp ?? 75})` : 'Nilai Akhir: belum diinput';
      const tpText = subjectTps.length > 0 ? subjectTps.map((t) => `${t.code}: ${t.description}`).join('; ') : 'Belum ada daftar TP';
      const res = await requestAiGeneration<{ text: string }>({
        taskType: 'deskripsi_rapor',
        params: {
          documentType: 'Deskripsi Capaian Kompetensi Rapor Kurikulum Merdeka',
          educationLevel: profile?.educationLevel || 'SMP',
          gradeLevel: activeStudent.className || profile?.gradesTaught || '-',
          subjectName,
          learningObjective: tpText,
        },
        prompt: `Susun 1 paragraf narasi deskripsi rapor yang objektif, positif, dan santun untuk peserta didik berikut berdasarkan DATA AKTUAL saja (jangan mengarang nilai atau kompetensi yang tidak disebutkan):
- Nama: ${activeStudent.fullName}
- ${scoreText}
- Kompetensi yang dikuasai: ${masteredCompetencies || 'Sesuai TP yang dicapai'}
- Kompetensi yang perlu penguatan: ${improvementCompetencies || 'Tidak ada catatan khusus'}
- Daftar TP tersedia: ${tpText}`,
      });
      if (!res.ok) {
        setNotice(res.error);
        return;
      }
      setDescriptionText((res.data.text || '').trim().slice(0, 3000));
      setNotice('Deskripsi rapor berhasil disusun oleh AI Assistant. Silakan tinjau kembali sebelum menyimpan.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent || !descriptionText.trim()) return;
    setSaving(true);
    setNotice(null);
    try {
      const payload = {
        studentId: activeStudent.id,
        studentName: activeStudent.fullName.slice(0, 150),
        classId: activeStudent.classId,
        className: (activeStudent.className || '').slice(0, 80),
        subjectName: subjectName.slice(0, 150),
        semester: (profile?.activeSemester || 'Ganjil').slice(0, 30),
        academicYear: (profile?.activeAcademicYear || '2026/2027').slice(0, 30),
        finalScore: studentGrade?.finalScore ?? 0,
        masteredCompetencies: masteredCompetencies.trim().slice(0, 1500),
        improvementCompetencies: improvementCompetencies.trim().slice(0, 1500),
        descriptionText: descriptionText.trim().slice(0, 3000),
      };
      if (existingDesc) {
        await updateRecord('reportDescriptions', existingDesc.id, payload);
      } else {
        await createRecord('reportDescriptions', 'rdesc', payload, {
          docType: 'Deskripsi Rapor',
          title: `${activeStudent.fullName} (${subjectName})`,
          module: 'Deskripsi Rapor',
        });
      }
      setNotice(`Deskripsi rapor untuk ${activeStudent.fullName} berhasil disimpan.`);
    } finally {
      setSaving(false);
    }
  };

  const openExport = () => {
    const filtered = reportDescriptions.filter(
      (d) =>
        (selectedClassId === 'ALL' || d.classId === selectedClassId) &&
        (!subjectName || d.subjectName.toLowerCase() === subjectName.toLowerCase()),
    );
    const list = filtered.length > 0 ? filtered : reportDescriptions;
    setPreviewPayload({
      title: `Daftar Deskripsi Capaian Rapor — ${subjectName}`,
      subtitle: `Semester ${profile?.activeSemester || 'Ganjil'} · Tahun Pelajaran ${profile?.activeAcademicYear || '2026/2027'}`,
      excelSheetName: 'Deskripsi_Rapor',
      sections: [
        {
          heading: 'Rekap Narasi Capaian Kompetensi Peserta Didik',
          table: {
            headers: ['No', 'Nama Peserta Didik', 'Kelas', 'Nilai Akhir', 'Deskripsi Capaian Rapor'],
            rows: list.map((d, i) => [
              i + 1,
              d.studentName,
              d.className || '-',
              d.finalScore ?? '-',
              d.descriptionText,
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
            <h2 className="text-base font-bold">Deskripsi Rapor Peserta Didik</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Menyusun narasi rapor positif dan objektif berdasarkan Daftar Nilai & Tujuan Pembelajaran (TP) aktual.
            </p>
          </div>
          <button
            type="button"
            onClick={openExport}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-600"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Pratinjau & Ekspor ({reportDescriptions.length})
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Kelas</label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            >
              <option value="ALL">Semua Kelas</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  Kelas {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Mata Pelajaran</label>
            <input
              type="text"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Pilih Peserta Didik</label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            >
              {classStudents.length === 0 ? (
                <option value="">Belum ada peserta didik</option>
              ) : (
                classStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} {s.className ? `(${s.className})` : ''}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        {activeStudent && (
          <div className="rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="space-y-1">
              <div className="font-bold text-slate-900 dark:text-white">{activeStudent.fullName}</div>
              <div className="text-slate-500 dark:text-slate-400">
                Kelas {activeStudent.className || '-'} · Nilai Akhir {subjectName}:{' '}
                <strong className="font-mono-num text-[#0F294A] dark:text-sky-400">
                  {studentGrade ? studentGrade.finalScore : 'Belum ada nilai tersimpan'}
                </strong>{' '}
                · TP Tersedia: <strong className="font-mono-num">{subjectTps.length}</strong>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleRuleBasedCompose}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Wand2 className="w-3.5 h-3.5 text-sky-600" />
                Susun Otomatis dari Nilai & TP
              </button>
              <button
                type="button"
                disabled={!aiAvailable || aiLoading}
                onClick={handleAiCompose}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 font-semibold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
                title={aiAvailable ? 'Susun narasi dengan AI SAGU' : 'Mode Manual aktif (AI server belum aktif)'}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {aiLoading ? 'Menyusun...' : 'Bantu Narasi AI'}
              </button>
            </div>
          </div>
        )}

        {notice && (
          <div className="rounded-lg bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 px-3 py-2 text-xs text-sky-900 dark:text-sky-200">
            {notice}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-medium mb-1">Kompetensi yang Telah Dikuasai (Berdasarkan Data TP/Nilai)</label>
              <textarea
                rows={3}
                value={masteredCompetencies}
                onChange={(e) => setMasteredCompetencies(e.target.value)}
                placeholder="Pilih atau tulis TP yang sudah dicapai dengan baik oleh peserta didik..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
              {subjectTps.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {subjectTps.slice(0, 4).map((tp) => (
                    <button
                      key={tp.id}
                      type="button"
                      onClick={() =>
                        setMasteredCompetencies((prev) =>
                          prev ? `${prev}; ${tp.description}` : tp.description,
                        )
                      }
                      className="text-[11px] rounded border border-slate-200 dark:border-slate-700 px-2 py-0.5 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      + {tp.code}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block font-medium mb-1">Kompetensi yang Perlu Penguatan</label>
              <textarea
                rows={3}
                value={improvementCompetencies}
                onChange={(e) => setImprovementCompetencies(e.target.value)}
                placeholder="Tuliskan TP atau aspek yang masih memerlukan bimbingan lanjutan (opsional)..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
              {subjectTps.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {subjectTps.slice(0, 4).map((tp) => (
                    <button
                      key={tp.id}
                      type="button"
                      onClick={() =>
                        setImprovementCompetencies((prev) =>
                          prev ? `${prev}; ${tp.description}` : tp.description,
                        )
                      }
                      className="text-[11px] rounded border border-slate-200 dark:border-slate-700 px-2 py-0.5 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      + {tp.code}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block font-medium mb-1">Narasi Deskripsi Rapor (Dapat Disunting Manual)</label>
            <textarea
              required
              rows={4}
              value={descriptionText}
              onChange={(e) => setDescriptionText(e.target.value)}
              placeholder="Tuliskan atau susun narasi deskripsi capaian kompetensi untuk rapor peserta didik..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 leading-relaxed"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!activeStudent || saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-4 py-2 font-semibold text-white hover:bg-[#173A67] disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Menyimpan...' : 'Simpan Deskripsi Rapor'}
            </button>
          </div>
        </form>
      </section>

      {/* Saved List */}
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <h3 className="text-sm font-bold">Daftar Deskripsi Rapor Tersimpan ({reportDescriptions.length})</h3>
        {reportDescriptions.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">Belum ada deskripsi rapor yang disimpan.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                  <th className="p-2.5 text-left">Nama Siswa</th>
                  <th className="p-2.5 text-left">Mata Pelajaran</th>
                  <th className="p-2.5 text-center">Nilai</th>
                  <th className="p-2.5 text-left">Deskripsi Rapor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {reportDescriptions.map((d) => (
                  <tr
                    key={d.id}
                    onClick={() => {
                      setSelectedStudentId(d.studentId);
                      setSubjectName(d.subjectName);
                    }}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                  >
                    <td className="p-2.5 font-semibold whitespace-nowrap">{d.studentName}</td>
                    <td className="p-2.5 whitespace-nowrap">{d.subjectName}</td>
                    <td className="p-2.5 text-center font-mono-num font-bold">{d.finalScore ?? '-'}</td>
                    <td className="p-2.5 text-slate-600 dark:text-slate-300">{d.descriptionText}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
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
