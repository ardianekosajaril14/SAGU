import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, FolderKanban, Plus, Save, Trash2, Wand2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSaguData } from '../../context/SaguDataContext';
import type { PrintableDocumentPayload } from '../../lib/exportUtils';
import type { ClassTemplateRow } from '../../types/sagu';
import { DocumentPreviewModal } from '../common/DocumentPreviewModal';

interface TemplateDefinition {
  key: string;
  title: string;
  headers: [string, string, string, string, string];
  defaultRows: ClassTemplateRow[];
}

const TEMPLATE_DEFS: TemplateDefinition[] = [
  {
    key: 'buku-induk',
    title: '1. Buku Induk Peserta Didik',
    headers: ['NIS / NISN', 'Nama Lengkap', 'L/P & TTL', 'Alamat', 'Nama Orang Tua/Wali'],
    defaultRows: [{ col1: '-', col2: 'Contoh Siswa', col3: 'L / Jakarta, 12-04-2013', col4: 'Jl. Merdeka', col5: 'Wali Murid' }],
  },
  {
    key: 'daftar-nama',
    title: '2. Daftar Nama Peserta Didik',
    headers: ['No', 'NISN', 'Nama Lengkap', 'L/P', 'Keterangan'],
    defaultRows: [{ col1: '1', col2: '-', col3: 'Peserta Didik', col4: 'L', col5: 'Aktif' }],
  },
  {
    key: 'kelompok-belajar',
    title: '3. Daftar Kelompok Belajar',
    headers: ['Kelompok', 'Ketua Kelompok', 'Anggota', 'Topik / Tugas', 'Keterangan'],
    defaultRows: [{ col1: 'Kelompok 1', col2: '-', col3: '-', col4: 'Diskusi Proyek', col5: 'Aktif' }],
  },
  {
    key: 'jadwal-pelajaran',
    title: '4. Jadwal Pelajaran Kelas',
    headers: ['Hari', 'Jam Ke / Waktu', 'Mata Pelajaran', 'Guru Pengampu', 'Ruang'],
    defaultRows: [{ col1: 'Senin', col2: '07.00 - 08.20', col3: 'Upacara & Mapel Utama', col4: '-', col5: 'Ruang Kelas' }],
  },
  {
    key: 'jadwal-piket',
    title: '5. Jadwal Piket Kelas',
    headers: ['Hari', 'Petugas Piket 1', 'Petugas Piket 2', 'Petugas Piket 3', 'Area Tugas'],
    defaultRows: [{ col1: 'Senin', col2: '-', col3: '-', col4: '-', col5: 'Kebersihan & Papan Tulis' }],
  },
  {
    key: 'struktur-organisasi',
    title: '6. Struktur Organisasi Kelas',
    headers: ['Jabatan', 'Nama Peserta Didik', 'Tugas Pokok', 'Periode', 'Paraf'],
    defaultRows: [
      { col1: 'Wali Kelas', col2: 'Guru Pengampu', col3: 'Pembina & Penanggung Jawab', col4: '2026/2027', col5: '' },
      { col1: 'Ketua Kelas', col2: '-', col3: 'Koordinator Kelas', col4: '2026/2027', col5: '' },
      { col1: 'Sekretaris', col2: '-', col3: 'Administrasi & Presensi', col4: '2026/2027', col5: '' },
      { col1: 'Bendahara', col2: '-', col3: 'Kas Kelas', col4: '2026/2027', col5: '' },
    ],
  },
  {
    key: 'denah-duduk',
    title: '7. Denah Tempat Duduk',
    headers: ['Baris / Posisi', 'Kolom Kiri', 'Kolom Tengah 1', 'Kolom Tengah 2', 'Kolom Kanan'],
    defaultRows: [
      { col1: 'Baris 1 (Depan)', col2: 'Meja 1A - 1B', col3: 'Meja 1C - 1D', col4: 'Meja 1E - 1F', col5: 'Meja Guru' },
      { col1: 'Baris 2', col2: 'Meja 2A - 2B', col3: 'Meja 2C - 2D', col4: 'Meja 2E - 2F', col5: '' },
    ],
  },
  {
    key: 'tata-tertib',
    title: '8. Tata Tertib Kelas',
    headers: ['No', 'Aspek / Kategori', 'Butir Tata Tertib', 'Konsekuensi Edukatif', 'Keterangan'],
    defaultRows: [
      { col1: '1', col2: 'Kedisiplinan', col3: 'Hadir tepat waktu sebelum bel masuk berbunyi.', col4: 'Refleksi & pembinaan', col5: 'Wajib' },
      { col1: '2', col2: 'Kebersihan', col3: 'Menjaga kebersihan meja, laci, dan ruang kelas.', col4: 'Piket bersama', col5: 'Wajib' },
    ],
  },
  {
    key: 'kalender-pendidikan',
    title: '9. Kalender Pendidikan',
    headers: ['Bulan', 'Tanggal', 'Kegiatan Akademik', 'Jenis Agenda', 'Keterangan'],
    defaultRows: [
      { col1: 'Juli', col2: '14 - 16', col3: 'Masa Pengenalan Lingkungan Sekolah (MPLS)', col4: 'Awal Tahun', col5: 'Efektif' },
      { col1: 'September', col2: '21 - 26', col3: 'Sumatif Tengah Semester (STS)', col4: 'Asesmen', col5: 'Terjadwal' },
    ],
  },
  {
    key: 'inventaris-kelas',
    title: '10. Daftar Inventaris Kelas',
    headers: ['No', 'Nama Barang', 'Jumlah', 'Kondisi (Baik/Rusak)', 'Keterangan'],
    defaultRows: [
      { col1: '1', col2: 'Meja & Kursi Siswa', col3: '32 set', col4: 'Baik', col5: 'Terawat' },
      { col1: '2', col2: 'Papan Tulis & Proyektor', col3: '1 set', col4: 'Baik', col5: 'Berfungsi' },
    ],
  },
  {
    key: 'buku-tamu',
    title: '11. Buku Tamu Kelas',
    headers: ['Tanggal', 'Nama Tamu', 'Instansi / Hubungan', 'Keperluan', 'Tanda Tangan'],
    defaultRows: [{ col1: new Date().toISOString().slice(0, 10), col2: '-', col3: 'Orang Tua / Pengawas', col4: 'Konsultasi / Supervisi', col5: '' }],
  },
  {
    key: 'catatan-kasus',
    title: '12. Buku Catatan Kasus',
    headers: ['Tanggal', 'Nama Peserta Didik', 'Peristiwa / Permasalahan', 'Penanganan / Konseling', 'Tindak Lanjut'],
    defaultRows: [{ col1: new Date().toISOString().slice(0, 10), col2: '-', col3: 'Catatan pembinaan karakter', col4: 'Dialog empatik', col5: 'Pantau berkala' }],
  },
  {
    key: 'penghubung-ortu',
    title: '13. Buku Penghubung Orang Tua',
    headers: ['Tanggal', 'Nama Siswa', 'Pesan / Informasi Guru', 'Tanggapan Orang Tua', 'Paraf'],
    defaultRows: [{ col1: new Date().toISOString().slice(0, 10), col2: '-', col3: 'Informasi perkembangan belajar dan tugas', col4: '-', col5: '' }],
  },
  {
    key: 'data-wali',
    title: '14. Data Orang Tua / Wali',
    headers: ['No', 'Nama Siswa', 'Nama Orang Tua / Wali', 'No. Telepon', 'Alamat'],
    defaultRows: [{ col1: '1', col2: '-', col3: '-', col4: '-', col5: '-' }],
  },
  {
    key: 'rekap-kehadiran-tpl',
    title: '15. Rekap Kehadiran Kelas',
    headers: ['No', 'Nama Siswa', 'Hadir (H)', 'Sakit (S) / Izin (I)', 'Alfa (A)'],
    defaultRows: [{ col1: '1', col2: '-', col3: '0', col4: '0 / 0', col5: '0' }],
  },
  {
    key: 'rekap-nilai-tpl',
    title: '16. Rekap Nilai Kelas',
    headers: ['No', 'Nama Siswa', 'Mata Pelajaran', 'Nilai Akhir', 'Status KKTP'],
    defaultRows: [{ col1: '1', col2: '-', col3: '-', col4: '0', col5: '-' }],
  },
  {
    key: 'mutasi-siswa',
    title: '17. Buku Mutasi Peserta Didik',
    headers: ['Tanggal', 'Nama Siswa & NISN', 'Jenis Mutasi (Masuk/Keluar)', 'Sekolah Asal / Tujuan', 'Alasan'],
    defaultRows: [{ col1: '-', col2: '-', col3: 'Masuk / Keluar', col4: '-', col5: 'Pindah domisili' }],
  },
  {
    key: 'catatan-perkembangan',
    title: '18. Catatan Perkembangan Peserta Didik',
    headers: ['Tanggal', 'Nama Siswa', 'Aspek (Akademik/Sosial/Karakter)', 'Catatan Perkembangan', 'Rekomendasi'],
    defaultRows: [{ col1: new Date().toISOString().slice(0, 10), col2: '-', col3: 'Kemandirian & Kolaborasi', col4: 'Aktif berdiskusi', col5: 'Pertahankan' }],
  },
  {
    key: 'program-wali-kelas',
    title: '19. Program Kerja Wali Kelas',
    headers: ['No', 'Program / Kegiatan', 'Sasaran', 'Waktu Pelaksanaan', 'Indikator Keberhasilan'],
    defaultRows: [
      { col1: '1', col2: 'Pembentukan Pengurus & Kesepakatan Kelas', col3: 'Seluruh Siswa', col4: 'Awal Semester', col5: 'Terbentuk struktur & tata tertib' },
      { col1: '2', col2: 'Home Visit & Komunikasi Wali Murid', col3: 'Orang Tua/Wali', col4: 'Berkala', col5: 'Sinergi pembinaan terjalin' },
    ],
  },
];

export const TemplatesView: React.FC = () => {
  const { profile } = useAuth();
  const {
    classes,
    students,
    grades,
    attendances,
    classTemplates,
    createRecord,
    updateRecord,
    deleteRecord,
  } = useSaguData();

  const [selectedKey, setSelectedKey] = useState(TEMPLATE_DEFS[0].key);
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id || 'ALL');
  const [rows, setRows] = useState<ClassTemplateRow[]>(TEMPLATE_DEFS[0].defaultRows);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [previewPayload, setPreviewPayload] = useState<PrintableDocumentPayload | null>(null);

  const activeDef = useMemo(
    () => TEMPLATE_DEFS.find((t) => t.key === selectedKey) || TEMPLATE_DEFS[0],
    [selectedKey],
  );

  const activeClassName = useMemo(() => {
    if (selectedClassId === 'ALL') return 'Semua Kelas';
    return classes.find((c) => c.id === selectedClassId)?.name || '-';
  }, [classes, selectedClassId]);

  const savedRecord = useMemo(
    () =>
      classTemplates.find(
        (t) =>
          t.templateKey === selectedKey &&
          (selectedClassId === 'ALL' || !t.classId || t.classId === selectedClassId),
      ) || null,
    [classTemplates, selectedKey, selectedClassId],
  );

  const loadTemplate = (key: string) => {
    setSelectedKey(key);
    setNotice(null);
    const saved = classTemplates.find((t) => t.templateKey === key);
    if (saved && saved.rows.length > 0) {
      setRows(saved.rows);
      setNotes(saved.notes || '');
      return;
    }
    const def = TEMPLATE_DEFS.find((t) => t.key === key) || TEMPLATE_DEFS[0];
    setRows(def.defaultRows);
    setNotes('');
  };

  const handleAutoFillFromSagu = () => {
    const filteredStudents = students.filter(
      (s) => selectedClassId === 'ALL' || s.classId === selectedClassId,
    );

    if (selectedKey === 'buku-induk' && filteredStudents.length > 0) {
      setRows(
        filteredStudents.map((s) => ({
          col1: `${s.nis || '-'} / ${s.nisn || '-'}`,
          col2: s.fullName,
          col3: `${s.gender} / ${s.birthPlace || '-'}, ${s.birthDate || '-'}`,
          col4: s.address || '-',
          col5: `${s.parentName || '-'} (${s.parentPhone || '-'})`,
        })),
      );
      setNotice('Data Buku Induk diisi otomatis dari Data Kelas Saya.');
      return;
    }

    if (selectedKey === 'daftar-nama' && filteredStudents.length > 0) {
      setRows(
        filteredStudents.map((s, i) => ({
          col1: String(i + 1),
          col2: s.nisn || '-',
          col3: s.fullName,
          col4: s.gender,
          col5: s.status || 'aktif',
        })),
      );
      setNotice('Daftar Nama diisi otomatis dari Data Kelas Saya.');
      return;
    }

    if (selectedKey === 'data-wali' && filteredStudents.length > 0) {
      setRows(
        filteredStudents.map((s, i) => ({
          col1: String(i + 1),
          col2: s.fullName,
          col3: s.parentName || '-',
          col4: s.parentPhone || s.phone || '-',
          col5: s.address || '-',
        })),
      );
      setNotice('Data Orang Tua/Wali diisi otomatis dari Data Kelas Saya.');
      return;
    }

    if (selectedKey === 'rekap-kehadiran-tpl' && filteredStudents.length > 0) {
      setRows(
        filteredStudents.map((s, i) => {
          let h = 0, sk = 0, iz = 0, al = 0;
          attendances.forEach((a) => {
            const rec = a.records.find((r) => r.studentId === s.id);
            if (rec?.status === 'H') h++;
            if (rec?.status === 'S') sk++;
            if (rec?.status === 'I') iz++;
            if (rec?.status === 'A') al++;
          });
          return {
            col1: String(i + 1),
            col2: s.fullName,
            col3: String(h),
            col4: `${sk} / ${iz}`,
            col5: String(al),
          };
        }),
      );
      setNotice('Rekap Kehadiran disinkronkan dari menu Presensi.');
      return;
    }

    if (selectedKey === 'rekap-nilai-tpl' && filteredStudents.length > 0) {
      setRows(
        filteredStudents.map((s, i) => {
          const g = grades.find((gr) => gr.studentId === s.id);
          return {
            col1: String(i + 1),
            col2: s.fullName,
            col3: g?.subjectName || profile?.subjectsTaught || '-',
            col4: g ? String(g.finalScore) : '0',
            col5: g ? (g.achieved ? 'Tuntas' : 'Bimbingan') : 'Belum Ada Nilai',
          };
        }),
      );
      setNotice('Rekap Nilai disinkronkan dari menu Daftar Nilai.');
      return;
    }

    if (selectedKey === 'kelompok-belajar' && filteredStudents.length > 0) {
      const chunked: ClassTemplateRow[] = [];
      for (let i = 0; i < filteredStudents.length; i += 4) {
        const group = filteredStudents.slice(i, i + 4);
        chunked.push({
          col1: `Kelompok ${Math.floor(i / 4) + 1}`,
          col2: group[0]?.fullName || '-',
          col3: group.map((g) => g.fullName).join(', '),
          col4: 'Kolaborasi Materi',
          col5: `${group.length} siswa`,
        });
      }
      setRows(chunked);
      setNotice('Kelompok Belajar disusun otomatis dari peserta didik kelas terpilih.');
      return;
    }

    setNotice('Template siap disunting manual atau pastikan data kelas/siswa sudah tersedia.');
  };

  const handleSave = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const payload = {
        templateKey: selectedKey.slice(0, 80),
        title: activeDef.title.slice(0, 200),
        classId: selectedClassId === 'ALL' ? '' : selectedClassId,
        className: activeClassName.slice(0, 80),
        academicYear: (profile?.activeAcademicYear || '2026/2027').slice(0, 30),
        rows: rows.slice(0, 150),
        notes: notes.slice(0, 2000),
      };
      if (savedRecord) {
        await updateRecord('classTemplates', savedRecord.id, payload);
      } else {
        await createRecord('classTemplates', 'tpl', payload, {
          docType: 'Template Administrasi',
          title: activeDef.title,
          module: 'Template Administrasi Kelas',
        });
      }
      setNotice(`Template "${activeDef.title}" berhasil disimpan.`);
    } finally {
      setSaving(false);
    }
  };

  const openExport = () => {
    setPreviewPayload({
      title: activeDef.title.replace(/^\d+\.\s*/, ''),
      subtitle: `Kelas ${activeClassName} · Tahun Pelajaran ${profile?.activeAcademicYear || '2026/2027'}`,
      excelSheetName: selectedKey.slice(0, 25),
      sections: [
        {
          heading: activeDef.title,
          paragraphs: notes ? [`Catatan: ${notes}`] : undefined,
          table: {
            headers: activeDef.headers,
            rows: rows.map((r) => [r.col1, r.col2, r.col3, r.col4, r.col5 || '']),
          },
        },
      ],
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left 19 Templates Selector */}
      <aside className="lg:col-span-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 h-fit">
        <h2 className="text-sm font-bold flex items-center gap-2 mb-3">
          <FolderKanban className="w-4 h-4 text-[#0F294A] dark:text-sky-400" />
          19 Template Administrasi Kelas
        </h2>
        <div className="space-y-1 max-h-[70vh] overflow-y-auto pr-1">
          {TEMPLATE_DEFS.map((t) => {
            const active = t.key === selectedKey;
            const isSaved = classTemplates.some((ct) => ct.templateKey === t.key);
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => loadTemplate(t.key)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors ${
                  active
                    ? 'bg-[#0F294A] text-white font-semibold'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <span className="truncate">{t.title}</span>
                {isSaved && (
                  <span className={`text-[10px] shrink-0 ${active ? 'text-amber-300' : 'text-emerald-600'}`}>
                    Tersimpan
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right Editor */}
      <section className="lg:col-span-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold">{activeDef.title}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sunting baris tabel, isi otomatis dari data SAGU, lalu simpan atau ekspor ke PDF, Word, dan Excel.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleAutoFillFromSagu}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Wand2 className="w-3.5 h-3.5 text-sky-600" />
              Isi Otomatis dari SAGU
            </button>
            <button
              type="button"
              onClick={openExport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Cetak / PDF / Word / Excel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#173A67] disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Menyimpan...' : 'Simpan Template'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="font-medium">Kelas Terkait:</label>
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
          >
            <option value="ALL">Semua Kelas</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                Kelas {c.name}
              </option>
            ))}
          </select>
          {savedRecord && (
            <button
              type="button"
              onClick={() => deleteRecord('classTemplates', savedRecord.id)}
              className="text-red-600 hover:underline ml-auto inline-flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Hapus Arsip Tersimpan
            </button>
          )}
        </div>

        {notice && (
          <div className="rounded-lg bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 px-3 py-2 text-xs text-sky-900 dark:text-sky-200">
            {notice}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                {activeDef.headers.map((h, i) => (
                  <th key={i} className="p-2 text-left font-semibold">
                    {h}
                  </th>
                ))}
                <th className="p-2 text-center w-10">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {(['col1', 'col2', 'col3', 'col4', 'col5'] as const).map((colKey) => (
                    <td key={colKey} className="p-1.5">
                      <input
                        type="text"
                        value={row[colKey] || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setRows((prev) =>
                            prev.map((r, idx) => (idx === rIdx ? { ...r, [colKey]: val } : r)),
                          );
                        }}
                        className="w-full min-w-[100px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1"
                      />
                    </td>
                  ))}
                  <td className="p-1.5 text-center">
                    <button
                      type="button"
                      onClick={() => setRows((prev) => prev.filter((_, idx) => idx !== rIdx))}
                      className="p-1 text-slate-400 hover:text-red-600"
                      aria-label="Hapus baris"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button
          type="button"
          onClick={() =>
            setRows((prev) => [...prev, { col1: '', col2: '', col3: '', col4: '', col5: '' }])
          }
          className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <Plus className="w-3.5 h-3.5" />
          Tambah Baris
        </button>

        <div className="text-xs">
          <label className="block font-medium mb-1">Catatan Tambahan Dokumen</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Catatan wali kelas atau keterangan tambahan..."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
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
