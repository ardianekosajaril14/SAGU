import React, { useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  FileCheck2,
  FileText,
  Save,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSaguData } from '../../context/SaguDataContext';
import {
  buildDefaultExportConfig,
  buildDocxBlob,
  buildExcelBlob,
  buildPdfBlob,
  downloadZipBundle,
  triggerBlobDownload,
  type PrintableDocumentPayload,
  type PrintableSection,
} from '../../lib/exportUtils';
import type { MenuId } from '../../types/sagu';

interface SupervisionViewProps {
  onSelectMenu?: (menu: MenuId) => void;
}

interface SectionOption {
  key: string;
  label: string;
  ready: boolean;
  menu: MenuId;
}

export const SupervisionView: React.FC<SupervisionViewProps> = ({ onSelectMenu }) => {
  const { profile } = useAuth();
  const {
    classes,
    students,
    learningOutcomes,
    learningObjectives,
    learningSequences,
    annualPrograms,
    semesterPrograms,
    syllabi,
    teachingModules,
    worksheets,
    questionBanks,
    assessments,
    grades,
    attendances,
    teachingJournals,
    reportDescriptions,
    supervisionDocuments,
    createRecord,
  } = useSaguData();

  const checklist: SectionOption[] = useMemo(
    () => [
      {
        key: 'identitas',
        label: 'Identitas Guru & Satuan Pendidikan',
        ready: Boolean(profile?.displayName && profile?.schoolName),
        menu: 'pengaturan',
      },
      {
        key: 'kelas',
        label: `Data Kelas & Peserta Didik (${classes.length} kelas, ${students.length} siswa)`,
        ready: classes.length > 0 && students.length > 0,
        menu: 'data-kelas',
      },
      {
        key: 'cptp',
        label: `CP dan TP (${learningOutcomes.length} CP, ${learningObjectives.length} TP)`,
        ready: learningOutcomes.length > 0 && learningObjectives.length > 0,
        menu: 'cp-tp',
      },
      {
        key: 'atp',
        label: `Alur Tujuan Pembelajaran / ATP (${learningSequences.length} dokumen)`,
        ready: learningSequences.length > 0,
        menu: 'atp',
      },
      {
        key: 'prota',
        label: `Program Tahunan / Prota (${annualPrograms.length} dokumen)`,
        ready: annualPrograms.length > 0,
        menu: 'prota',
      },
      {
        key: 'promes',
        label: `Program Semester / Promes (${semesterPrograms.length} dokumen)`,
        ready: semesterPrograms.length > 0,
        menu: 'promes',
      },
      {
        key: 'silabus',
        label: `Silabus Pembelajaran (${syllabi.length} dokumen)`,
        ready: syllabi.length > 0,
        menu: 'silabus',
      },
      {
        key: 'modul',
        label: `Modul Ajar / RPP (${teachingModules.length} dokumen)`,
        ready: teachingModules.length > 0,
        menu: 'modul-ajar',
      },
      {
        key: 'lkpd',
        label: `Lembar Kerja Peserta Didik / LKPD (${worksheets.length} dokumen)`,
        ready: worksheets.length > 0,
        menu: 'lkpd',
      },
      {
        key: 'asesmen',
        label: `Instrumen Asesmen & Bank Soal (${assessments.length} paket, ${questionBanks.length} soal)`,
        ready: assessments.length > 0 || questionBanks.length > 0,
        menu: 'soal-kuis',
      },
      {
        key: 'nilai',
        label: `Daftar Nilai Peserta Didik (${grades.length} entri)`,
        ready: grades.length > 0,
        menu: 'daftar-nilai',
      },
      {
        key: 'presensi',
        label: `Presensi Peserta Didik (${attendances.length} pertemuan)`,
        ready: attendances.length > 0,
        menu: 'presensi',
      },
      {
        key: 'jurnal',
        label: `Jurnal Mengajar & Refleksi (${teachingJournals.length} entri)`,
        ready: teachingJournals.length > 0,
        menu: 'jurnal-mengajar',
      },
      {
        key: 'rapor',
        label: `Deskripsi & Tindak Lanjut (${reportDescriptions.length} entri)`,
        ready: reportDescriptions.length > 0,
        menu: 'deskripsi-rapor',
      },
    ],
    [
      profile,
      classes,
      students,
      learningOutcomes,
      learningObjectives,
      learningSequences,
      annualPrograms,
      semesterPrograms,
      syllabi,
      teachingModules,
      worksheets,
      assessments,
      questionBanks,
      grades,
      attendances,
      teachingJournals,
      reportDescriptions,
    ],
  );

  const [title, setTitle] = useState(
    `Paket Administrasi Supervisi Akademik Semester ${profile?.activeSemester || 'Ganjil'}`,
  );
  const [supervisorName, setSupervisorName] = useState(profile?.headmasterName || '');
  const [supervisionDate, setSupervisionDate] = useState(new Date().toISOString().slice(0, 10));
  const [approvalPlace, setApprovalPlace] = useState(profile?.city || 'Indonesia');
  const [approvalDate, setApprovalDate] = useState(
    new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
  );
  const [reflectionNotes, setReflectionNotes] = useState(
    'Pembelajaran berjalan kondusif dengan pendekatan berdiferensiasi dan umpan balik aktif.',
  );
  const [followUpNotes, setFollowUpNotes] = useState(
    'Melaksanakan pengayaan dan pendampingan remedial terprogram bagi peserta didik sesuai hasil asesmen formatif.',
  );
  const [selectedKeys, setSelectedKeys] = useState<string[]>(() => checklist.map((c) => c.key));
  const [saving, setSaving] = useState(false);
  const [bundling, setBundling] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const toggleKey = (key: string) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const buildModulePayloads = (): Array<{ slug: string; payload: PrintableDocumentPayload }> => {
    const bundles: Array<{ slug: string; payload: PrintableDocumentPayload }> = [];

    if (selectedKeys.includes('identitas')) {
      bundles.push({
        slug: '01_sampul_dan_pengesahan',
        payload: {
          title,
          subtitle: `Halaman Sampul, Daftar Isi & Lembar Pengesahan Supervisi Akademik`,
          metaLines: [
            `Satuan Pendidikan: ${profile?.schoolName || '-'} (NPSN: ${profile?.npsn || '-'})`,
            `Guru: ${profile?.displayName || '-'} · Jabatan: ${profile?.position || 'Guru'}`,
            `Supervisor: ${supervisorName || profile?.headmasterName || '-'} · Tanggal Supervisi: ${supervisionDate}`,
          ],
          sections: [
            {
              heading: 'Daftar Isi Paket Administrasi Supervisi',
              table: {
                headers: ['No', 'Komponen Administrasi', 'Status Ketersediaan'],
                rows: checklist
                  .filter((c) => selectedKeys.includes(c.key))
                  .map((c, i) => [i + 1, c.label, c.ready ? 'Tersedia' : 'Perlu Dilengkapi']),
              },
            },
            {
              heading: 'Catatan Refleksi dan Tindak Lanjut Guru',
              paragraphs: [
                `Refleksi Pembelajaran: ${reflectionNotes || '-'}`,
                `Rencana Tindak Lanjut: ${followUpNotes || '-'}`,
              ],
            },
          ],
        },
      });
    }

    if (selectedKeys.includes('kelas')) {
      bundles.push({
        slug: '02_data_kelas_dan_siswa',
        payload: {
          title: 'Data Kelas dan Peserta Didik',
          sections: [
            {
              heading: 'Daftar Kelas & Siswa',
              table: {
                headers: ['No', 'Kelas', 'NISN', 'Nama Peserta Didik', 'L/P', 'Wali Murid'],
                rows:
                  students.length > 0
                    ? students.map((s, i) => [
                        i + 1,
                        s.className || '-',
                        s.nisn || '-',
                        s.fullName,
                        s.gender,
                        s.parentName || '-',
                      ])
                    : [['-', '-', '-', 'Belum ada data peserta didik', '-', '-']],
              },
            },
          ],
        },
      });
    }

    if (selectedKeys.includes('cptp')) {
      bundles.push({
        slug: '03_cp_dan_tp',
        payload: {
          title: 'Capaian Pembelajaran (CP) dan Tujuan Pembelajaran (TP)',
          sections: [
            {
              heading: 'Capaian Pembelajaran',
              table: {
                headers: ['No', 'Mata Pelajaran', 'Fase', 'Elemen', 'Deskripsi CP'],
                rows:
                  learningOutcomes.length > 0
                    ? learningOutcomes.map((cp, i) => [
                        i + 1,
                        cp.subjectName,
                        cp.phase,
                        cp.element,
                        cp.description,
                      ])
                    : [['-', '-', '-', '-', 'Belum ada data CP']],
              },
            },
            {
              heading: 'Tujuan Pembelajaran',
              table: {
                headers: ['Kode', 'Mata Pelajaran', 'Tujuan Pembelajaran', 'Materi Inti', 'JP'],
                rows:
                  learningObjectives.length > 0
                    ? learningObjectives.map((tp) => [
                        tp.code,
                        tp.subjectName,
                        tp.description,
                        tp.coreMaterial || '-',
                        tp.hoursAllocation || '-',
                      ])
                    : [['-', '-', 'Belum ada data TP', '-', '-']],
              },
            },
          ],
        },
      });
    }

    if (selectedKeys.includes('atp')) {
      const first = learningSequences[0];
      bundles.push({
        slug: '04_alur_tujuan_pembelajaran',
        payload: {
          title: first?.title || 'Alur Tujuan Pembelajaran (ATP)',
          sections: [
            {
              heading: 'Tabel Alur Tujuan Pembelajaran',
              table: {
                headers: ['No', 'Capaian Pembelajaran', 'Tujuan Pembelajaran', 'Materi', 'JP', 'Semester'],
                rows: first
                  ? first.items.map((it, idx) => [
                      idx + 1,
                      it.cpText,
                      `${it.tpCode}: ${it.tpText}`,
                      it.material,
                      it.hoursAllocation,
                      it.semester,
                    ])
                  : [['-', '-', 'Belum ada ATP tersimpan', '-', '-', '-']],
              },
            },
          ],
        },
      });
    }

    if (selectedKeys.includes('prota')) {
      const first = annualPrograms[0];
      bundles.push({
        slug: '05_program_tahunan',
        payload: {
          title: first?.title || 'Program Tahunan (Prota)',
          sections: [
            {
              heading: 'Rincian Program Tahunan',
              table: {
                headers: ['No', 'Tujuan Pembelajaran', 'Materi Pokok', 'Semester', 'JP', 'Keterangan'],
                rows: first
                  ? first.items.map((it, idx) => [
                      idx + 1,
                      it.tpText,
                      it.coreMaterial,
                      it.semester,
                      it.hoursAllocation,
                      it.notes,
                    ])
                  : [['-', 'Belum ada Prota tersimpan', '-', '-', '-', '-']],
              },
            },
          ],
        },
      });
    }

    if (selectedKeys.includes('promes')) {
      const first = semesterPrograms[0];
      bundles.push({
        slug: '06_program_semester',
        payload: {
          title: first?.title || 'Program Semester (Promes)',
          sections: [
            {
              heading: 'Distribusi Program Semester',
              table: {
                headers: ['Bulan', 'Minggu', 'Tujuan Pembelajaran', 'Materi', 'JP', 'Keterangan'],
                rows: first
                  ? first.items.map((it) => [
                      it.month,
                      it.week,
                      it.tpText,
                      it.material,
                      it.hoursAllocation,
                      it.notes,
                    ])
                  : [['-', '-', 'Belum ada Promes tersimpan', '-', '-', '-']],
              },
            },
          ],
        },
      });
    }

    if (selectedKeys.includes('silabus')) {
      const first = syllabi[0];
      bundles.push({
        slug: '07_silabus_pembelajaran',
        payload: {
          title: first?.title || 'Silabus Pembelajaran',
          sections: [
            {
              heading: 'Matriks Silabus',
              table: {
                headers: ['CP', 'TP', 'Materi', 'Kegiatan', 'Penilaian', 'Alokasi', 'Sumber'],
                rows: first
                  ? first.items.map((it) => [
                      it.cp,
                      it.tp,
                      it.material,
                      it.activities,
                      it.assessment,
                      it.hoursAllocation,
                      it.resources,
                    ])
                  : [['-', 'Belum ada Silabus tersimpan', '-', '-', '-', '-', '-']],
              },
            },
          ],
        },
      });
    }

    if (selectedKeys.includes('modul')) {
      const mod = teachingModules[0];
      bundles.push({
        slug: '08_modul_ajar_rpp',
        payload: {
          title: mod ? `${mod.formatType}: ${mod.title}` : 'Modul Ajar / RPP',
          sections: mod
            ? [
                {
                  heading: 'Informasi Umum & Komponen Inti',
                  paragraphs: [
                    `Mata Pelajaran: ${mod.subjectName} · Kelas/Fase: ${mod.gradeLevel || '-'} / ${mod.phase || '-'}`,
                    `Model Pembelajaran: ${mod.learningModel || '-'} · Alokasi Waktu: ${mod.duration || '-'}`,
                    `Tujuan Pembelajaran: ${mod.learningObjectivesText || '-'}`,
                    `Kegiatan Pendahuluan: ${mod.introActivity || '-'}`,
                    `Kegiatan Inti: ${mod.coreActivity || '-'}`,
                    `Kegiatan Penutup: ${mod.closingActivity || '-'}`,
                  ],
                },
              ]
            : [{ heading: 'Modul Ajar / RPP', paragraphs: ['Belum ada Modul Ajar / RPP tersimpan.'] }],
        },
      });
    }

    if (selectedKeys.includes('lkpd')) {
      const ws = worksheets[0];
      bundles.push({
        slug: '09_lkpd',
        payload: {
          title: ws ? `LKPD: ${ws.title}` : 'Lembar Kerja Peserta Didik (LKPD)',
          sections: ws
            ? [
                {
                  heading: 'Petunjuk & Kegiatan LKPD',
                  paragraphs: [
                    `Tujuan Kegiatan: ${ws.activityGoal || '-'}`,
                    `Petunjuk Pengerjaan: ${ws.instructions || '-'}`,
                    `Ringkasan Materi: ${ws.briefMaterial || '-'}`,
                  ],
                },
              ]
            : [{ heading: 'LKPD', paragraphs: ['Belum ada LKPD tersimpan.'] }],
        },
      });
    }

    if (selectedKeys.includes('asesmen')) {
      bundles.push({
        slug: '10_asesmen_dan_bank_soal',
        payload: {
          title: 'Instrumen Asesmen & Bank Soal',
          sections: [
            {
              heading: 'Daftar Paket Asesmen',
              table: {
                headers: ['No', 'Judul', 'Kategori', 'Mapel', 'Jumlah Soal', 'KKTP'],
                rows:
                  assessments.length > 0
                    ? assessments.map((a, i) => [
                        i + 1,
                        a.title,
                        a.assessmentType.toUpperCase(),
                        a.subjectName,
                        a.questionIds.length,
                        a.passingGrade || 75,
                      ])
                    : [['-', 'Belum ada paket asesmen tersimpan', '-', '-', '-', '-']],
              },
            },
          ],
        },
      });
    }

    if (selectedKeys.includes('nilai')) {
      bundles.push({
        slug: '11_daftar_nilai',
        payload: {
          title: 'Daftar Nilai Peserta Didik',
          sections: [
            {
              heading: 'Rekapitulasi Nilai Akhir',
              table: {
                headers: ['No', 'Nama Siswa', 'Kelas', 'Mata Pelajaran', 'Nilai Akhir', 'Status'],
                rows:
                  grades.length > 0
                    ? grades.map((g, i) => [
                        i + 1,
                        g.studentName,
                        g.className || '-',
                        g.subjectName,
                        g.finalScore,
                        g.achieved ? 'Tuntas' : 'Perlu Bimbingan',
                      ])
                    : [['-', 'Belum ada data nilai', '-', '-', '-', '-']],
              },
            },
          ],
        },
      });
    }

    if (selectedKeys.includes('presensi')) {
      bundles.push({
        slug: '12_presensi',
        payload: {
          title: 'Rekap Presensi Peserta Didik',
          sections: [
            {
              heading: 'Rekap Kehadiran Pertemuan',
              table: {
                headers: ['Tanggal', 'Kelas', 'Mapel', 'Hadir', 'Sakit', 'Izin', 'Alfa'],
                rows:
                  attendances.length > 0
                    ? attendances.map((a) => [
                        a.date,
                        a.className || '-',
                        a.subjectName || '-',
                        a.summaryPresent ?? 0,
                        a.summarySick ?? 0,
                        a.summaryPermit ?? 0,
                        a.summaryAbsent ?? 0,
                      ])
                    : [['-', 'Belum ada presensi tersimpan', '-', 0, 0, 0, 0]],
              },
            },
          ],
        },
      });
    }

    if (selectedKeys.includes('jurnal')) {
      bundles.push({
        slug: '13_jurnal_mengajar',
        payload: {
          title: 'Jurnal Mengajar & Refleksi Pembelajaran',
          sections: [
            {
              heading: 'Catatan Pelaksanaan Pembelajaran',
              table: {
                headers: ['Tanggal', 'Kelas', 'Mapel', 'Materi', 'Hadir', 'Kendala', 'Tindak Lanjut'],
                rows:
                  teachingJournals.length > 0
                    ? teachingJournals.map((j) => [
                        j.date,
                        j.className || '-',
                        j.subjectName,
                        j.material,
                        `${j.presentCount ?? 0}/${j.totalStudents ?? 0}`,
                        j.obstacles || '-',
                        j.followUp || '-',
                      ])
                    : [['-', '-', 'Belum ada jurnal mengajar', '-', '-', '-', '-']],
              },
            },
          ],
        },
      });
    }

    return bundles;
  };

  const handleSaveSupervision = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await createRecord(
        'supervisionDocuments',
        'sup',
        {
          title: title.trim().slice(0, 200),
          academicYear: (profile?.activeAcademicYear || '2026/2027').slice(0, 30),
          semester: (profile?.activeSemester || 'Ganjil').slice(0, 30),
          supervisorName: supervisorName.trim().slice(0, 150),
          supervisionDate: supervisionDate.slice(0, 30),
          includedSections: selectedKeys.slice(0, 30),
          reflectionNotes: reflectionNotes.trim().slice(0, 2000),
          followUpNotes: followUpNotes.trim().slice(0, 2000),
          approvalPlace: approvalPlace.trim().slice(0, 100),
          approvalDate: approvalDate.trim().slice(0, 40),
        },
        {
          docType: 'Paket Supervisi',
          title,
          module: 'Paket Siap Supervisi',
        },
      );
      setNotice('Konfigurasi Paket Siap Supervisi berhasil disimpan.');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadCombinedPdf = () => {
    setBundling('pdf');
    try {
      const bundles = buildModulePayloads();
      const combinedSections: PrintableSection[] = [];
      bundles.forEach((b) => {
        b.payload.sections.forEach((sec) => {
          combinedSections.push({
            ...sec,
            heading: `${b.payload.title} — ${sec.heading}`,
          });
        });
      });

      const config = {
        ...buildDefaultExportConfig(profile),
        approvalPlace,
        approvalDate,
      };
      const blob = buildPdfBlob(
        {
          title,
          subtitle: `Paket Lengkap Administrasi Guru · ${profile?.schoolName || ''}`,
          metaLines: [
            `Supervisor: ${supervisorName || profile?.headmasterName || '-'} · Tanggal: ${supervisionDate}`,
            `Dokumen Termasuk: ${bundles.length} bagian administrasi`,
          ],
          sections: combinedSections,
        },
        profile,
        config,
      );
      triggerBlobDownload(blob, 'paket-siap-supervisi-lengkap.pdf');
      setNotice('PDF gabungan seluruh dokumen supervisi berhasil diunduh.');
    } finally {
      setBundling(null);
    }
  };

  const handleDownloadZipPackage = async () => {
    setBundling('zip');
    try {
      const bundles = buildModulePayloads();
      const config = {
        ...buildDefaultExportConfig(profile),
        approvalPlace,
        approvalDate,
      };
      const files: Array<{ filename: string; blob: Blob }> = [];
      for (const b of bundles) {
        files.push({
          filename: `PDF/${b.slug}.pdf`,
          blob: buildPdfBlob(b.payload, profile, config),
        });
        files.push({
          filename: `Word/${b.slug}.docx`,
          blob: await buildDocxBlob(b.payload, profile, config),
        });
        files.push({
          filename: `Excel/${b.slug}.xlsx`,
          blob: buildExcelBlob(b.payload),
        });
      }
      await downloadZipBundle('paket-siap-supervisi-sagu', files);
      setNotice(`Paket ZIP lengkap (${files.length} berkas PDF, Word, dan Excel) berhasil diunduh.`);
    } finally {
      setBundling(null);
    }
  };

  const readyCount = checklist.filter((c) => c.ready).length;

  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">Paket Siap Supervisi Akademik</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Periksa kelengkapan seluruh administrasi pembelajaran dan unduh 1 PDF gabungan atau paket ZIP lengkap (PDF, Word, Excel).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={bundling !== null || selectedKeys.length === 0}
              onClick={handleDownloadCombinedPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#173A67] disabled:opacity-50"
            >
              <FileText className="w-3.5 h-3.5" />
              {bundling === 'pdf' ? 'Menyusun PDF...' : 'Unduh 1 PDF Gabungan'}
            </button>
            <button
              type="button"
              disabled={bundling !== null || selectedKeys.length === 0}
              onClick={handleDownloadZipPackage}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
            >
              <Archive className="w-3.5 h-3.5" />
              {bundling === 'zip' ? 'Mengemas ZIP...' : 'Unduh Paket Lengkap (.ZIP)'}
            </button>
          </div>
        </div>

        <div className="rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500">Kesiapan Dokumen Supervisi</div>
            <div className="text-xl font-extrabold font-mono-num text-[#0F294A] dark:text-sky-400">
              {readyCount} / {checklist.length} Komponen Siap ({Math.round((readyCount / checklist.length) * 100)}%)
            </div>
          </div>
          <div className="w-full sm:w-64 h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-amber-400"
              style={{ width: `${Math.round((readyCount / checklist.length) * 100)}%` }}
            />
          </div>
        </div>

        {notice && (
          <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200">
            {notice}
          </div>
        )}

        <form onSubmit={handleSaveSupervision} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="block font-medium mb-1">Judul Sampul Paket Supervisi</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Nama Supervisor / Kepala Sekolah</label>
              <input
                type="text"
                value={supervisorName}
                onChange={(e) => setSupervisorName(e.target.value)}
                placeholder="Nama Supervisor"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Tanggal Pelaksanaan Supervisi</label>
              <input
                type="date"
                value={supervisionDate}
                onChange={(e) => setSupervisionDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Kota / Tempat Pengesahan</label>
              <input
                type="text"
                value={approvalPlace}
                onChange={(e) => setApprovalPlace(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Tanggal Pengesahan</label>
              <input
                type="text"
                value={approvalDate}
                onChange={(e) => setApprovalDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Catatan Refleksi Pembelajaran</label>
              <textarea
                rows={2}
                value={reflectionNotes}
                onChange={(e) => setReflectionNotes(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Rencana Tindak Lanjut</label>
              <textarea
                rows={2}
                value={followUpNotes}
                onChange={(e) => setFollowUpNotes(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold">Checklist Dokumen Supervisi yang Disertakan</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedKeys(checklist.map((c) => c.key))}
                  className="text-sky-700 dark:text-sky-400 hover:underline"
                >
                  Pilih Semua
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedKeys([])}
                  className="text-slate-500 hover:underline"
                >
                  Kosongkan
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {checklist.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2.5"
                >
                  <label className="flex items-center gap-2.5 cursor-pointer min-w-0">
                    <input
                      type="checkbox"
                      checked={selectedKeys.includes(item.key)}
                      onChange={() => toggleKey(item.key)}
                    />
                    {item.ready ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-amber-500 shrink-0" />
                    )}
                    <span className="truncate font-medium">{item.label}</span>
                  </label>
                  {!item.ready && onSelectMenu && (
                    <button
                      type="button"
                      onClick={() => onSelectMenu(item.menu)}
                      className="text-[11px] font-semibold text-sky-700 dark:text-sky-400 hover:underline shrink-0"
                    >
                      Lengkapi
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-4 py-2 font-semibold text-white hover:bg-[#173A67] disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Menyimpan...' : 'Simpan Arsip Supervisi'}
            </button>
          </div>
        </form>
      </section>

      {supervisionDocuments.length > 0 && (
        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-[#0F294A] dark:text-sky-400" />
            Riwayat Paket Supervisi Tersimpan ({supervisionDocuments.length})
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {supervisionDocuments.map((doc) => (
              <div key={doc.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-semibold">{doc.title}</div>
                  <div className="text-slate-500">
                    Supervisor: {doc.supervisorName || '-'} · Tanggal: {doc.supervisionDate || '-'} ·{' '}
                    <span className="font-mono-num">{doc.includedSections.length}</span> komponen
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
