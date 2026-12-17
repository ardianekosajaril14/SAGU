import React, { useMemo, useState } from 'react';
import { Award, FileSpreadsheet, Printer, Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSaguData } from '../../context/SaguDataContext';
import type { PrintableDocumentPayload } from '../../lib/exportUtils';
import type { ReportCardSubjectGrade } from '../../types/sagu';
import { DocumentPreviewModal } from '../common/DocumentPreviewModal';

export const ReportCardsView: React.FC = () => {
  const { profile } = useAuth();
  const {
    classes,
    students,
    grades,
    reportDescriptions,
    attendances,
    reportCards,
    createRecord,
    updateRecord,
  } = useSaguData();

  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id || 'ALL');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [homeroomNote, setHomeroomNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [previewPayload, setPreviewPayload] = useState<PrintableDocumentPayload | null>(null);

  const classStudents = useMemo(
    () => students.filter((s) => selectedClassId === 'ALL' || s.classId === selectedClassId),
    [students, selectedClassId],
  );

  const activeClassName = useMemo(() => {
    if (selectedClassId === 'ALL') return 'Semua Kelas';
    return classes.find((c) => c.id === selectedClassId)?.name || '-';
  }, [classes, selectedClassId]);

  const studentSummaries = useMemo(() => {
    return classStudents.map((st) => {
      const studentGrades = grades.filter((g) => g.studentId === st.id);
      const subjectGrades: ReportCardSubjectGrade[] = studentGrades.map((g) => {
        const desc = reportDescriptions.find(
          (d) =>
            d.studentId === st.id &&
            d.subjectName.toLowerCase() === g.subjectName.toLowerCase(),
        );
        return {
          subjectName: g.subjectName,
          finalScore: g.finalScore,
          description:
            desc?.descriptionText ||
            `Capaian nilai akhir ${g.finalScore} (${g.achieved ? 'Tuntas KKTP' : 'Perlu penguatan'}).`,
        };
      });

      let sickDays = 0;
      let permitDays = 0;
      let absentDays = 0;
      attendances.forEach((att) => {
        const rec = att.records.find((r) => r.studentId === st.id);
        if (rec?.status === 'S') sickDays++;
        if (rec?.status === 'I') permitDays++;
        if (rec?.status === 'A') absentDays++;
      });

      const avg =
        subjectGrades.length > 0
          ? Math.round(
              (subjectGrades.reduce((sum, sg) => sum + sg.finalScore, 0) / subjectGrades.length) *
                10,
            ) / 10
          : 0;

      const savedCard = reportCards.find((rc) => rc.studentId === st.id);

      return {
        student: st,
        subjectGrades,
        averageScore: avg,
        sickDays,
        permitDays,
        absentDays,
        savedCard,
      };
    });
  }, [classStudents, grades, reportDescriptions, attendances, reportCards]);

  const selectedSummary = useMemo(() => {
    return (
      studentSummaries.find((s) => s.student.id === selectedStudentId) ||
      studentSummaries[0] ||
      null
    );
  }, [studentSummaries, selectedStudentId]);

  const allSubjects = useMemo(() => {
    const set = new Set<string>();
    grades.forEach((g) => set.add(g.subjectName));
    if (set.size === 0 && profile?.subjectsTaught) set.add(profile.subjectsTaught);
    return Array.from(set);
  }, [grades, profile?.subjectsTaught]);

  const saveStudentReportCard = async () => {
    if (!selectedSummary) return;
    setSaving(true);
    setNotice(null);
    try {
      const payload = {
        studentId: selectedSummary.student.id,
        studentName: selectedSummary.student.fullName.slice(0, 150),
        nisn: (selectedSummary.student.nisn || '').slice(0, 30),
        classId: selectedSummary.student.classId,
        className: (selectedSummary.student.className || '').slice(0, 80),
        semester: (profile?.activeSemester || 'Ganjil').slice(0, 30),
        academicYear: (profile?.activeAcademicYear || '2026/2027').slice(0, 30),
        subjectGrades: selectedSummary.subjectGrades.slice(0, 30),
        sickDays: selectedSummary.sickDays,
        permitDays: selectedSummary.permitDays,
        absentDays: selectedSummary.absentDays,
        homeroomNote: (homeroomNote || selectedSummary.savedCard?.homeroomNote || 'Terus tingkatkan semangat belajar dan kedisiplinan di sekolah.').slice(0, 1500),
      };

      if (selectedSummary.savedCard) {
        await updateRecord('reportCards', selectedSummary.savedCard.id, payload);
      } else {
        await createRecord('reportCards', 'rcard', payload, {
          docType: 'Rapor Siswa',
          title: `Rapor ${selectedSummary.student.fullName}`,
          module: 'Rekap Nilai Rapor',
        });
      }
      setNotice(`Rapor untuk ${selectedSummary.student.fullName} berhasil disimpan.`);
    } finally {
      setSaving(false);
    }
  };

  const printIndividualReport = () => {
    if (!selectedSummary) return;
    const st = selectedSummary.student;
    setPreviewPayload({
      title: `LAPORAN HASIL BELAJAR PESERTA DIDIK (${profile?.activeCurriculum || 'Kurikulum Merdeka'})`,
      subtitle: `${profile?.schoolName || 'Satuan Pendidikan'} · Semester ${profile?.activeSemester || 'Ganjil'} Tahun Pelajaran ${profile?.activeAcademicYear || '2026/2027'}`,
      metaLines: [
        `Nama Peserta Didik: ${st.fullName} · NIS/NISN: ${st.nis || '-'} / ${st.nisn || '-'}`,
        `Kelas: ${st.className || '-'} · Jenjang: ${profile?.educationLevel || '-'}`,
      ],
      excelSheetName: 'Rapor_Siswa',
      sections: [
        {
          heading: 'A. Capaian Nilai dan Kompetensi Mata Pelajaran',
          table: {
            headers: ['No', 'Mata Pelajaran', 'Nilai Akhir', 'Deskripsi Capaian Kompetensi'],
            rows:
              selectedSummary.subjectGrades.length > 0
                ? selectedSummary.subjectGrades.map((sg, i) => [
                    i + 1,
                    sg.subjectName,
                    sg.finalScore,
                    sg.description,
                  ])
                : [[1, profile?.subjectsTaught || '-', '-', 'Belum ada nilai mata pelajaran tersimpan.']],
          },
        },
        {
          heading: 'B. Rekapitulasi Ketidakhadiran',
          table: {
            headers: ['Keterangan', 'Jumlah Hari'],
            rows: [
              ['Sakit (S)', selectedSummary.sickDays],
              ['Izin (I)', selectedSummary.permitDays],
              ['Tanpa Keterangan / Alfa (A)', selectedSummary.absentDays],
            ],
          },
        },
        {
          heading: 'C. Catatan Wali Kelas',
          paragraphs: [
            homeroomNote ||
              selectedSummary.savedCard?.homeroomNote ||
              'Terus pertahankan sikap positif, keaktifan di kelas, dan ketekunan belajar.',
          ],
        },
      ],
    });
  };

  const printClassLedger = () => {
    setPreviewPayload({
      title: `LEGER NILAI RAPOR KELAS ${activeClassName}`,
      subtitle: `Semester ${profile?.activeSemester || 'Ganjil'} · Tahun Pelajaran ${profile?.activeAcademicYear || '2026/2027'}`,
      excelSheetName: 'Leger_Rapor',
      sections: [
        {
          heading: 'Rekapitulasi Leger Nilai & Kehadiran Kelas',
          table: {
            headers: [
              'No',
              'NISN',
              'Nama Peserta Didik',
              ...allSubjects,
              'Rata-rata',
              'S',
              'I',
              'A',
            ],
            rows: studentSummaries.map((s, idx) => [
              idx + 1,
              s.student.nisn || '-',
              s.student.fullName,
              ...allSubjects.map((sub) => {
                const found = s.subjectGrades.find(
                  (sg) => sg.subjectName.toLowerCase() === sub.toLowerCase(),
                );
                return found ? found.finalScore : '-';
              }),
              s.averageScore,
              s.sickDays,
              s.permitDays,
              s.absentDays,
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
            <h2 className="text-base font-bold">Rekap Nilai Rapor & Leger Kelas</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Menggabungkan Daftar Nilai, Deskripsi Rapor, dan rekap Presensi peserta didik secara otomatis.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={printClassLedger}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-600"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Cetak / Ekspor Leger Kelas
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Filter Kelas</label>
            <select
              value={selectedClassId}
              onChange={(e) => {
                setSelectedClassId(e.target.value);
                setSelectedStudentId('');
              }}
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
            <label className="block font-medium mb-1">Pilih Peserta Didik untuk Pratinjau Rapor</label>
            <select
              value={selectedSummary?.student.id || ''}
              onChange={(e) => {
                setSelectedStudentId(e.target.value);
                const found = studentSummaries.find((s) => s.student.id === e.target.value);
                setHomeroomNote(found?.savedCard?.homeroomNote || '');
              }}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            >
              {studentSummaries.length === 0 ? (
                <option value="">Belum ada peserta didik</option>
              ) : (
                studentSummaries.map((s) => (
                  <option key={s.student.id} value={s.student.id}>
                    {s.student.fullName} (Rata-rata: {s.averageScore})
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        {notice && (
          <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200">
            {notice}
          </div>
        )}

        {selectedSummary ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-500" />
                  <h3 className="text-sm font-bold">{selectedSummary.student.fullName}</h3>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  NISN: {selectedSummary.student.nisn || '-'} · Kelas: {selectedSummary.student.className || '-'} ·
                  Sakit: <span className="font-mono-num font-semibold">{selectedSummary.sickDays}</span> ·
                  Izin: <span className="font-mono-num font-semibold">{selectedSummary.permitDays}</span> ·
                  Alfa: <span className="font-mono-num font-semibold">{selectedSummary.absentDays}</span>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={printIndividualReport}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak Rapor Siswa
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={saveStudentReportCard}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#173A67] disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Menyimpan...' : 'Simpan Rekap Rapor'}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse bg-white dark:bg-slate-900 rounded-lg overflow-hidden">
                <thead>
                  <tr className="bg-[#0F294A] text-white">
                    <th className="p-2.5 text-left">No</th>
                    <th className="p-2.5 text-left">Mata Pelajaran</th>
                    <th className="p-2.5 text-center">Nilai Akhir</th>
                    <th className="p-2.5 text-left">Deskripsi Rapor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {selectedSummary.subjectGrades.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-4 text-center text-slate-500">
                        Belum ada nilai tersimpan untuk peserta didik ini. Isi nilai melalui menu Daftar Nilai.
                      </td>
                    </tr>
                  ) : (
                    selectedSummary.subjectGrades.map((sg, idx) => (
                      <tr key={idx}>
                        <td className="p-2.5 font-mono-num">{idx + 1}</td>
                        <td className="p-2.5 font-semibold">{sg.subjectName}</td>
                        <td className="p-2.5 text-center font-mono-num font-bold text-[#0F294A] dark:text-sky-400">
                          {sg.finalScore}
                        </td>
                        <td className="p-2.5 text-slate-700 dark:text-slate-300">{sg.description}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="text-xs">
              <label className="block font-medium mb-1">Catatan Wali Kelas</label>
              <textarea
                rows={2}
                value={homeroomNote || selectedSummary.savedCard?.homeroomNote || ''}
                onChange={(e) => setHomeroomNote(e.target.value)}
                placeholder="Tambahkan catatan pembinaan wali kelas untuk rapor peserta didik ini..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
              />
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500 py-8 text-center">
            Belum ada peserta didik. Silakan tambahkan peserta didik di menu Data Kelas Saya.
          </p>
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
