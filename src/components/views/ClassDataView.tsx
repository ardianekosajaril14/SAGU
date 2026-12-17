import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  Search,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { useAuth } from '../../context/AuthContext';
import { useSaguData } from '../../context/SaguDataContext';
import {
  parseStudentsFromExcel,
  triggerBlobDownload,
  type PrintableDocumentPayload,
} from '../../lib/exportUtils';
import type { ClassRoom, Student } from '../../types/sagu';
import { DocumentPreviewModal } from '../common/DocumentPreviewModal';

export const ClassDataView: React.FC = () => {
  const { profile } = useAuth();
  const { classes, students, createRecord, updateRecord, deleteRecord } = useSaguData();

  const [selectedClassId, setSelectedClassId] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [showClassModal, setShowClassModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassRoom | null>(null);
  const [classForm, setClassForm] = useState({
    name: '',
    gradeLevel: 'VII',
    phase: 'D',
    homeroomTeacher: profile?.displayName || '',
  });

  const [showStudentModal, setShowStudentModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [studentForm, setStudentForm] = useState({
    classId: '',
    nisn: '',
    nis: '',
    fullName: '',
    gender: 'L' as 'L' | 'P',
    birthPlace: '',
    birthDate: '',
    address: '',
    phone: '',
    parentName: '',
    parentPhone: '',
    photoUrl: '',
    status: 'aktif' as 'aktif' | 'mutasi' | 'lulus',
  });

  const [previewPayload, setPreviewPayload] = useState<PrintableDocumentPayload | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      if (selectedClassId !== 'ALL' && s.classId !== selectedClassId) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          s.fullName.toLowerCase().includes(q) ||
          (s.nisn || '').toLowerCase().includes(q) ||
          (s.nis || '').toLowerCase().includes(q) ||
          (s.parentName || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [students, selectedClassId, search]);

  const openNewClass = () => {
    setEditingClass(null);
    setClassForm({
      name: '',
      gradeLevel: 'VII',
      phase: 'D',
      homeroomTeacher: profile?.displayName || '',
    });
    setShowClassModal(true);
  };

  const openEditClass = (cls: ClassRoom) => {
    setEditingClass(cls);
    setClassForm({
      name: cls.name,
      gradeLevel: cls.gradeLevel,
      phase: cls.phase || 'D',
      homeroomTeacher: cls.homeroomTeacher || '',
    });
    setShowClassModal(true);
  };

  const saveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editingClass) {
        await updateRecord('classes', editingClass.id, {
          ...classForm,
          academicYear: profile?.activeAcademicYear || '2026/2027',
          semester: profile?.activeSemester || 'Ganjil',
        });
      } else {
        await createRecord(
          'classes',
          'cls',
          {
            ...classForm,
            academicYear: profile?.activeAcademicYear || '2026/2027',
            semester: profile?.activeSemester || 'Ganjil',
          },
          { docType: 'Data Kelas', title: `Kelas ${classForm.name}`, module: 'Data Kelas Saya' },
        );
      }
      setShowClassModal(false);
    } finally {
      setBusy(false);
    }
  };

  const openNewStudent = () => {
    const defaultCid =
      selectedClassId !== 'ALL' ? selectedClassId : classes[0]?.id || '';
    setEditingStudent(null);
    setStudentForm({
      classId: defaultCid,
      nisn: '',
      nis: '',
      fullName: '',
      gender: 'L',
      birthPlace: '',
      birthDate: '',
      address: '',
      phone: '',
      parentName: '',
      parentPhone: '',
      photoUrl: '',
      status: 'aktif',
    });
    setShowStudentModal(true);
  };

  const openEditStudent = (st: Student) => {
    setEditingStudent(st);
    setStudentForm({
      classId: st.classId,
      nisn: st.nisn || '',
      nis: st.nis || '',
      fullName: st.fullName,
      gender: st.gender,
      birthPlace: st.birthPlace || '',
      birthDate: st.birthDate || '',
      address: st.address || '',
      phone: st.phone || '',
      parentName: st.parentName || '',
      parentPhone: st.parentPhone || '',
      photoUrl: st.photoUrl || '',
      status: st.status || 'aktif',
    });
    setShowStudentModal(true);
  };

  const saveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const cls = classes.find((c) => c.id === studentForm.classId);
    setBusy(true);
    try {
      const payload = {
        ...studentForm,
        className: cls?.name || '',
      };
      if (editingStudent) {
        await updateRecord('students', editingStudent.id, payload);
      } else {
        await createRecord('students', 'std', payload, {
          docType: 'Data Peserta Didik',
          title: `Siswa ${payload.fullName}`,
          module: 'Data Kelas Saya',
        });
      }
      setShowStudentModal(false);
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadTemplateExcel = () => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([
      ['NISN', 'NIS', 'Nama Lengkap', 'Jenis Kelamin', 'Tempat Lahir', 'Tanggal Lahir', 'Alamat', 'No Telepon', 'Wali Murid', 'Telepon Wali'],
      ['0123456789', '202601', 'Contoh Nama Siswa', 'L', 'Bandung', '2013-02-10', 'Jl. Pendidikan No. 5', '08123456789', 'Nama Orang Tua', '08129876543'],
    ]);
    XLSX.utils.book_append_sheet(wb, ws, 'Template_Siswa');
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    triggerBlobDownload(
      new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      'template-impor-siswa-sagu.xlsx',
    );
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const targetClass =
      selectedClassId !== 'ALL'
        ? classes.find((c) => c.id === selectedClassId)
        : classes[0];
    if (!targetClass) {
      setNotice('Buat kelas terlebih dahulu sebelum mengimpor peserta didik.');
      return;
    }

    setBusy(true);
    try {
      const parsed = await parseStudentsFromExcel(file, targetClass.id, targetClass.name);
      for (const st of parsed) {
        await createRecord('students', 'std', st);
      }
      setNotice(`Berhasil mengimpor ${parsed.length} peserta didik ke kelas ${targetClass.name}.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal membaca file Excel.');
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const openExportPreview = () => {
    const clsName =
      selectedClassId === 'ALL'
        ? 'Semua Kelas'
        : classes.find((c) => c.id === selectedClassId)?.name || 'Kelas';
    setPreviewPayload({
      title: `Daftar Peserta Didik — ${clsName}`,
      subtitle: `Satuan Pendidikan: ${profile?.schoolName || '-'}`,
      metaLines: [`Kelas: ${clsName}`, `Jumlah Peserta Didik: ${filteredStudents.length}`],
      excelSheetName: 'Data_Peserta_Didik',
      sections: [
        {
          heading: 'Data Identitas Peserta Didik & Wali Murid',
          table: {
            headers: ['No', 'NISN', 'NIS', 'Nama Lengkap', 'L/P', 'Kelas', 'TTL', 'Wali Murid', 'Telepon'],
            rows: filteredStudents.map((s, idx) => [
              idx + 1,
              s.nisn || '-',
              s.nis || '-',
              s.fullName,
              s.gender,
              s.className || '-',
              [s.birthPlace, s.birthDate].filter(Boolean).join(', ') || '-',
              s.parentName || '-',
              s.parentPhone || s.phone || '-',
            ]),
          },
        },
      ],
    });
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div className="rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 px-4 py-3 text-xs text-sky-900 dark:text-sky-200 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="font-semibold underline">
            Tutup
          </button>
        </div>
      )}

      {/* Class Cards Section */}
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Daftar Kelas Saya
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Kelola kelas yang diampu. Data peserta didik otomatis terhubung ke presensi, daftar nilai, dan rapor.
            </p>
          </div>
          <button
            type="button"
            onClick={openNewClass}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#173A67]"
          >
            <Plus className="w-4 h-4" />
            Tambah Kelas
          </button>
        </div>

        {classes.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-500">
            Belum ada kelas. Klik &ldquo;Tambah Kelas&rdquo; untuk memulai.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => setSelectedClassId('ALL')}
              className={`text-left rounded-xl border p-4 transition-colors ${
                selectedClassId === 'ALL'
                  ? 'border-[#0F294A] bg-sky-50/70 dark:bg-slate-800 dark:border-sky-500'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <div className="text-xs font-bold text-slate-900 dark:text-white">Semua Kelas</div>
              <div className="mt-1 text-lg font-bold font-mono-num text-[#0F294A] dark:text-sky-400">
                {students.length} Siswa
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">{classes.length} Rombel</div>
            </button>

            {classes.map((cls) => {
              const count = students.filter((s) => s.classId === cls.id).length;
              const active = selectedClassId === cls.id;
              return (
                <div
                  key={cls.id}
                  onClick={() => setSelectedClassId(cls.id)}
                  className={`cursor-pointer rounded-xl border p-4 transition-colors ${
                    active
                      ? 'border-[#0F294A] bg-sky-50/70 dark:bg-slate-800 dark:border-sky-500'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        Kelas {cls.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Tingkat {cls.gradeLevel} · Fase {cls.phase || '-'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => openEditClass(cls)}
                        className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white"
                        title="Edit Kelas"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteRecord('classes', cls.id)}
                        className="p-1 rounded text-rose-500 hover:text-rose-700"
                        title="Hapus Kelas"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 text-lg font-bold font-mono-num text-[#0F294A] dark:text-sky-400">
                    {count} Siswa
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Students Table Section */}
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, NISN, NIS, atau wali murid..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleImportExcel}
              className="hidden"
            />
            <button
              type="button"
              onClick={handleDownloadTemplateExcel}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Download className="w-3.5 h-3.5" />
              Template Excel
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Upload className="w-3.5 h-3.5" />
              Impor Excel
            </button>
            <button
              type="button"
              onClick={openExportPreview}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-600"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Ekspor PDF / Excel
            </button>
            <button
              type="button"
              disabled={classes.length === 0}
              onClick={openNewStudent}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#173A67] disabled:opacity-50"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Tambah Siswa
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400">
                <th className="py-2.5 px-3 font-semibold">No</th>
                <th className="py-2.5 px-3 font-semibold">NISN / NIS</th>
                <th className="py-2.5 px-3 font-semibold">Nama Lengkap</th>
                <th className="py-2.5 px-3 font-semibold">L/P</th>
                <th className="py-2.5 px-3 font-semibold">Kelas</th>
                <th className="py-2.5 px-3 font-semibold">Wali Murid</th>
                <th className="py-2.5 px-3 font-semibold">Telepon</th>
                <th className="py-2.5 px-3 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    Belum ada data peserta didik untuk filter ini.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((st, idx) => (
                  <tr key={st.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-2.5 px-3 font-mono-num">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-mono-num">
                      <div>{st.nisn || '-'}</div>
                      <div className="text-[11px] text-slate-400">{st.nis || '-'}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900 dark:text-white">{st.fullName}</div>
                      <div className="text-[11px] text-slate-500">
                        {[st.birthPlace, st.birthDate].filter(Boolean).join(', ')}
                      </div>
                    </td>
                    <td className="py-2.5 px-3">{st.gender}</td>
                    <td className="py-2.5 px-3">{st.className || '-'}</td>
                    <td className="py-2.5 px-3">{st.parentName || '-'}</td>
                    <td className="py-2.5 px-3 font-mono-num">{st.parentPhone || st.phone || '-'}</td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditStudent(st)}
                          className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                          title="Edit Siswa"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteRecord('students', st.id)}
                          className="p-1.5 rounded border border-rose-200 dark:border-rose-900 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          title="Hapus Siswa"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Class Modal */}
      {showClassModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={saveClass}
            className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {editingClass ? 'Edit Kelas' : 'Tambah Kelas Baru'}
            </h3>
            <div>
              <label className="block text-xs font-medium mb-1">Nama Kelas / Rombel</label>
              <input
                type="text"
                required
                value={classForm.name}
                onChange={(e) => setClassForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Contoh: VII-A atau X IPA 1"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Tingkat Kelas</label>
                <input
                  type="text"
                  required
                  value={classForm.gradeLevel}
                  onChange={(e) => setClassForm((f) => ({ ...f, gradeLevel: e.target.value }))}
                  placeholder="Contoh: VII"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Fase</label>
                <select
                  value={classForm.phase}
                  onChange={(e) => setClassForm((f) => ({ ...f, phase: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                >
                  <option value="Fondasi">Fase Fondasi (PAUD)</option>
                  <option value="A">Fase A (Kelas 1-2)</option>
                  <option value="B">Fase B (Kelas 3-4)</option>
                  <option value="C">Fase C (Kelas 5-6)</option>
                  <option value="D">Fase D (Kelas 7-9)</option>
                  <option value="E">Fase E (Kelas 10)</option>
                  <option value="F">Fase F (Kelas 11-12)</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Wali Kelas</label>
              <input
                type="text"
                value={classForm.homeroomTeacher}
                onChange={(e) => setClassForm((f) => ({ ...f, homeroomTeacher: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowClassModal(false)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173A67]"
              >
                {busy ? 'Menyimpan...' : 'Simpan Kelas'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Student Modal */}
      {showStudentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={saveStudent}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {editingStudent ? 'Edit Identitas Peserta Didik' : 'Tambah Peserta Didik Baru'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Kelas</label>
                <select
                  required
                  value={studentForm.classId}
                  onChange={(e) => setStudentForm((f) => ({ ...f, classId: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Nama Lengkap *</label>
                <input
                  type="text"
                  required
                  value={studentForm.fullName}
                  onChange={(e) => setStudentForm((f) => ({ ...f, fullName: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">NISN</label>
                <input
                  type="text"
                  value={studentForm.nisn}
                  onChange={(e) => setStudentForm((f) => ({ ...f, nisn: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">NIS</label>
                <input
                  type="text"
                  value={studentForm.nis}
                  onChange={(e) => setStudentForm((f) => ({ ...f, nis: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Jenis Kelamin</label>
                <select
                  value={studentForm.gender}
                  onChange={(e) =>
                    setStudentForm((f) => ({ ...f, gender: e.target.value as 'L' | 'P' }))
                  }
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  <option value="L">Laki-laki (L)</option>
                  <option value="P">Perempuan (P)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Status</label>
                <select
                  value={studentForm.status}
                  onChange={(e) =>
                    setStudentForm((f) => ({
                      ...f,
                      status: e.target.value as 'aktif' | 'mutasi' | 'lulus',
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  <option value="aktif">Aktif</option>
                  <option value="mutasi">Mutasi</option>
                  <option value="lulus">Lulus</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Tempat Lahir</label>
                <input
                  type="text"
                  value={studentForm.birthPlace}
                  onChange={(e) => setStudentForm((f) => ({ ...f, birthPlace: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Tanggal Lahir</label>
                <input
                  type="date"
                  value={studentForm.birthDate}
                  onChange={(e) => setStudentForm((f) => ({ ...f, birthDate: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Nama Wali Murid</label>
                <input
                  type="text"
                  value={studentForm.parentName}
                  onChange={(e) => setStudentForm((f) => ({ ...f, parentName: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">No. Telepon Wali / Siswa</label>
                <input
                  type="text"
                  value={studentForm.parentPhone}
                  onChange={(e) => setStudentForm((f) => ({ ...f, parentPhone: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Alamat</label>
                <input
                  type="text"
                  value={studentForm.address}
                  onChange={(e) => setStudentForm((f) => ({ ...f, address: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowStudentModal(false)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173A67]"
              >
                {busy ? 'Menyimpan...' : 'Simpan Siswa'}
              </button>
            </div>
          </form>
        </div>
      )}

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
