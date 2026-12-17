import React, { useMemo, useState } from 'react';
import { CheckCheck, FileSpreadsheet, Save, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSaguData } from '../../context/SaguDataContext';
import type { PrintableDocumentPayload } from '../../lib/exportUtils';
import type { AttendanceStatus } from '../../types/sagu';
import { DocumentPreviewModal } from '../common/DocumentPreviewModal';

export const AttendanceView: React.FC = () => {
  const { profile } = useAuth();
  const { classes, students, attendances, createRecord, deleteRecord } = useSaguData();

  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id || '');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [subjectName, setSubjectName] = useState(profile?.subjectsTaught || 'Harian / Wali Kelas');
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [previewPayload, setPreviewPayload] = useState<PrintableDocumentPayload | null>(null);

  const classStudents = useMemo(
    () => students.filter((s) => !selectedClassId || s.classId === selectedClassId),
    [students, selectedClassId],
  );

  const markAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    for (const s of classStudents) next[s.id] = 'H';
    setStatuses(next);
  };

  const saveAttendance = async () => {
    if (classStudents.length === 0) return;
    const cls = classes.find((c) => c.id === selectedClassId) || classes[0];
    setSaving(true);
    setNotice(null);
    try {
      const records = classStudents.map((s) => ({
        studentId: s.id,
        studentName: s.fullName,
        status: statuses[s.id] || 'H',
      }));
      const summaryPresent = records.filter((r) => r.status === 'H').length;
      const summarySick = records.filter((r) => r.status === 'S').length;
      const summaryPermit = records.filter((r) => r.status === 'I').length;
      const summaryAbsent = records.filter((r) => r.status === 'A').length;

      await createRecord(
        'attendances',
        'att',
        {
          date,
          classId: cls?.id || 'ALL',
          className: cls?.name || 'Semua Kelas',
          subjectName,
          records,
          summaryPresent,
          summarySick,
          summaryPermit,
          summaryAbsent,
        },
        { docType: 'Presensi', title: `Presensi ${cls?.name || ''} (${date})`, module: 'Presensi' },
      );
      setNotice(`Presensi tanggal ${date} berhasil disimpan (${summaryPresent}/${records.length} hadir).`);
    } finally {
      setSaving(false);
    }
  };

  const studentRecap = useMemo(() => {
    return classStudents.map((st) => {
      let h = 0, s = 0, i = 0, a = 0;
      for (const att of attendances) {
        const entry = att.records?.find((r) => r.studentId === st.id);
        if (!entry) continue;
        if (entry.status === 'H') h++;
        else if (entry.status === 'S') s++;
        else if (entry.status === 'I') i++;
        else if (entry.status === 'A') a++;
      }
      const total = h + s + i + a;
      const pct = total > 0 ? Math.round((h / total) * 100) : 100;
      return { student: st, h, s, i, a, total, pct };
    });
  }, [classStudents, attendances]);

  const openMonthlyExport = () => {
    const clsName = classes.find((c) => c.id === selectedClassId)?.name || 'Semua Kelas';
    setPreviewPayload({
      title: `Laporan Rekap Presensi — ${clsName}`,
      subtitle: `${subjectName} · Semester ${profile?.activeSemester || 'Ganjil'}`,
      excelSheetName: 'Rekap_Presensi',
      sections: [
        {
          heading: 'Rekapitulasi Kehadiran Peserta Didik',
          table: {
            headers: ['No', 'Nama Peserta Didik', 'Hadir (H)', 'Sakit (S)', 'Izin (I)', 'Alpa (A)', 'Persentase Hadir'],
            rows: studentRecap.map((r, idx) => [
              idx + 1,
              r.student.fullName,
              r.h,
              r.s,
              r.i,
              r.a,
              `${r.pct}%`,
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
            <h2 className="text-base font-bold">Presensi Peserta Didik</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Input presensi harian/mapel secara massal dan pantau persentase kehadiran otomatis.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={markAllPresent}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium"
            >
              <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
              Hadir Semua
            </button>
            <button
              type="button"
              onClick={openMonthlyExport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Laporan Bulanan (Excel/PDF)
            </button>
            <button
              type="button"
              disabled={saving || classStudents.length === 0}
              onClick={saveAttendance}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#173A67] disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Menyimpan...' : 'Simpan Presensi'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          >
            <option value="">Semua Kelas</option>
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
            placeholder="Mata Pelajaran / Harian"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
        </div>

        {notice && (
          <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200">
            {notice}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                <th className="p-2.5 text-left">No</th>
                <th className="p-2.5 text-left">Nama Peserta Didik</th>
                <th className="p-2.5 text-center">Status Kehadiran</th>
                <th className="p-2.5 text-right">Rekap Hadir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {studentRecap.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-500">
                    Belum ada peserta didik untuk kelas ini.
                  </td>
                </tr>
              ) : (
                studentRecap.map((row, idx) => {
                  const current = statuses[row.student.id] || 'H';
                  return (
                    <tr key={row.student.id}>
                      <td className="p-2.5 font-mono-num">{idx + 1}</td>
                      <td className="p-2.5 font-medium">{row.student.fullName}</td>
                      <td className="p-2.5">
                        <div className="flex items-center justify-center gap-1.5">
                          {(
                            [
                              ['H', 'Hadir', 'bg-emerald-600 text-white'],
                              ['S', 'Sakit', 'bg-amber-400 text-slate-950'],
                              ['I', 'Izin', 'bg-sky-600 text-white'],
                              ['A', 'Alpa', 'bg-rose-600 text-white'],
                            ] as Array<[AttendanceStatus, string, string]>
                          ).map(([code, label, activeCls]) => (
                            <button
                              key={code}
                              type="button"
                              onClick={() =>
                                setStatuses((prev) => ({ ...prev, [row.student.id]: code }))
                              }
                              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                                current === code
                                  ? activeCls
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="p-2.5 text-right font-mono-num">
                        {row.pct}% ({row.h}H/{row.s}S/{row.i}I/{row.a}A)
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <h3 className="text-sm font-bold mb-3">Riwayat Presensi ({attendances.length})</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {attendances.map((a) => (
            <div key={a.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between text-xs">
              <div>
                <div className="font-bold">
                  {a.date} — {a.className || 'Kelas'} ({a.subjectName || 'Harian'})
                </div>
                <div className="text-[11px] text-slate-500 font-mono-num">
                  Hadir: {a.summaryPresent || 0} · Sakit: {a.summarySick || 0} · Izin: {a.summaryPermit || 0} · Alpa: {a.summaryAbsent || 0}
                </div>
              </div>
              <button
                type="button"
                onClick={() => deleteRecord('attendances', a.id)}
                className="p-1.5 text-rose-500"
              >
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
