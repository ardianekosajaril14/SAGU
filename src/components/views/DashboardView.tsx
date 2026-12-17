import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck2,
  FolderPlus,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSaguData } from '../../context/SaguDataContext';
import type { MenuId } from '../../types/sagu';
import { NAV_ITEMS } from '../layout/AppShell';

interface DashboardViewProps {
  onSelectMenu: (menu: MenuId) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onSelectMenu }) => {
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
    assessments,
    grades,
    attendances,
    teachingJournals,
    reportDescriptions,
    reportCards,
    supervisionDocuments,
    recentDocuments,
    completionMetrics,
    seedInitialSampleData,
  } = useSaguData();

  const [seeding, setSeeding] = useState(false);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 11) return 'Selamat Pagi';
    if (hour < 15) return 'Selamat Siang';
    if (hour < 19) return 'Selamat Sore';
    return 'Selamat Malam';
  }, []);

  const totalDocsCount =
    learningOutcomes.length +
    learningObjectives.length +
    learningSequences.length +
    annualPrograms.length +
    semesterPrograms.length +
    syllabi.length +
    teachingModules.length +
    worksheets.length +
    assessments.length +
    teachingJournals.length +
    reportDescriptions.length +
    reportCards.length +
    supervisionDocuments.length;

  const currentMonthName = new Date().toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  });

  const agendaItems = useMemo(() => {
    const list: Array<{ date: string; title: string; detail: string; menu: MenuId }> = [];
    for (const j of teachingJournals.slice(0, 3)) {
      list.push({
        date: j.date,
        title: `${j.subjectName} — ${j.className || 'Kelas'}`,
        detail: j.material,
        menu: 'jurnal-mengajar',
      });
    }
    if (list.length === 0) {
      list.push({
        date: new Date().toISOString().slice(0, 10),
        title: 'Mulai Jurnal Mengajar Hari Ini',
        detail: 'Catat materi, tujuan pembelajaran, kehadiran, dan refleksi kelas.',
        menu: 'jurnal-mengajar',
      });
    }
    return list;
  }, [teachingJournals]);

  const calendarDays = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells: Array<number | null> = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) cells.push(d);
    return { cells, today: now.getDate() };
  }, []);

  const handleSeedSample = async () => {
    setSeeding(true);
    try {
      await seedInitialSampleData();
    } finally {
      setSeeding(false);
    }
  };

  const quickMenuCards = NAV_ITEMS.filter((i) => i.id !== 'dashboard' && i.id !== 'pengaturan');

  return (
    <div className="space-y-6">
      {/* Greeting Hero Banner */}
      <section className="rounded-xl bg-[#0F294A] text-white p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="flex items-center gap-4">
          <img
            src={profile?.photoUrl || '/src/assets/images/teacher_default_avatar_1797472776478.jpg'}
            alt={profile?.displayName || 'Foto Guru'}
            referrerPolicy="no-referrer"
            className="w-16 h-16 rounded-xl object-cover ring-2 ring-amber-400/70 shrink-0"
          />
          <div>
            <p className="text-xs font-medium text-amber-300">
              {greeting}, Pendidik Hebat
            </p>
            <h2 className="text-xl sm:text-2xl font-bold mt-0.5">
              {profile?.displayName || 'Guru SAGU'}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-sky-200">
              <span>{profile?.schoolName || 'Satuan Pendidikan'}</span>
              <span aria-hidden="true">·</span>
              <span>Tahun Pelajaran {profile?.activeAcademicYear || '2026/2027'}</span>
              <span aria-hidden="true">·</span>
              <span>Semester {profile?.activeSemester || 'Ganjil'}</span>
              <span aria-hidden="true">·</span>
              <span>{profile?.activeCurriculum || 'Kurikulum Merdeka'}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {classes.length === 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedSample}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 transition-colors disabled:opacity-60"
            >
              <FolderPlus className="w-4 h-4" />
              {seeding ? 'Menyiapkan Data...' : 'Muat Contoh Data Awal'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onSelectMenu('ai-assistant')}
            className="inline-flex items-center gap-2 rounded-lg bg-white/15 hover:bg-white/25 px-4 py-2 text-xs font-semibold text-white transition-colors"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            Buka AI Assistant
          </button>
        </div>
      </section>

      {/* 4 KPI Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Kelas Diampu
            </span>
            <Users className="w-4 h-4 text-[#0F294A] dark:text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono-num text-slate-900 dark:text-white">
            {classes.length}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Rombongan belajar aktif
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Jumlah Peserta Didik
            </span>
            <Users className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono-num text-slate-900 dark:text-white">
            {students.length}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Terintegrasi ke presensi &amp; nilai
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Dokumen Administrasi
            </span>
            <FileCheck2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono-num text-slate-900 dark:text-white">
            {totalDocsCount}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Perangkat, soal, jurnal &amp; rapor
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Kelengkapan Administrasi
            </span>
            <CheckCircle2 className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono-num text-slate-900 dark:text-white">
              {completionMetrics.percentage}%
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
              ({completionMetrics.completedCount}/{completionMetrics.totalChecklist})
            </span>
          </div>
          <div className="mt-2 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-amber-400 transition-all"
              style={{ width: `${completionMetrics.percentage}%` }}
            />
          </div>
        </div>
      </section>

      {/* Main 3-Column Operational Row: Calendar, Agenda & Recent Activity, Missing Docs */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Academic Calendar */}
        <div className="lg:col-span-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#0F294A] dark:text-sky-400" />
              Kalender Akademik
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400 capitalize">
              {currentMonthName}
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-400 mb-1.5">
            <span>Min</span>
            <span>Sen</span>
            <span>Sel</span>
            <span>Rab</span>
            <span>Kam</span>
            <span>Jum</span>
            <span>Sab</span>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-mono-num">
            {calendarDays.cells.map((day, idx) => (
              <div
                key={idx}
                className={`py-1.5 rounded-md ${
                  day === calendarDays.today
                    ? 'bg-[#0F294A] text-white font-bold'
                    : day
                    ? 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    : ''
                }`}
              >
                {day || ''}
              </div>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
            <span>Presensi Tercatat: {attendances.length} sesi</span>
            <button
              type="button"
              onClick={() => onSelectMenu('promes')}
              className="font-semibold text-[#0F294A] dark:text-sky-400 hover:underline"
            >
              Lihat Promes
            </button>
          </div>
        </div>

        {/* Agenda Pembelajaran & Aktivitas Terakhir */}
        <div className="lg:col-span-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
              <Clock className="w-4 h-4 text-[#0F294A] dark:text-sky-400" />
              Agenda &amp; Aktivitas Terakhir
            </h3>
            <div className="space-y-2.5">
              {agendaItems.map((ag, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectMenu(ag.menu)}
                  className="w-full text-left rounded-lg border border-slate-200 dark:border-slate-800 p-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <div className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                    {ag.date}
                  </div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-white mt-0.5">
                    {ag.title}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 truncate mt-0.5">
                    {ag.detail}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Aktivitas Terbaru
            </div>
            {recentDocuments.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Belum ada riwayat dokumen. Simpan perangkat pertama Anda untuk melihat aktivitas.
              </p>
            ) : (
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                {recentDocuments.slice(0, 4).map((docItem) => (
                  <li key={docItem.id} className="flex items-center justify-between gap-2">
                    <span className="truncate">{docItem.title}</span>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {docItem.docType}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Notifikasi Dokumen Belum Lengkap */}
        <div className="lg:col-span-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-500" />
              Dokumen Belum Lengkap
            </h3>
            <span className="text-xs font-mono-num text-slate-500">
              {completionMetrics.missingItems.length} item
            </span>
          </div>

          {completionMetrics.missingItems.length === 0 ? (
            <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 p-4 text-xs text-emerald-800 dark:text-emerald-200">
              Seluruh komponen utama administrasi telah terisi. Anda siap menyusun Paket Siap Supervisi.
            </div>
          ) : (
            <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {completionMetrics.missingItems.map((item) => (
                <button
                  key={item.menu}
                  type="button"
                  onClick={() => onSelectMenu(item.menu as MenuId)}
                  className="w-full py-2.5 flex items-center justify-between gap-2 text-left text-xs hover:text-[#0F294A] dark:hover:text-sky-400"
                >
                  <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          )}

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              Nilai tersimpan: {grades.length} entri
            </span>
            <button
              type="button"
              onClick={() => onSelectMenu('paket-supervisi')}
              className="font-semibold text-[#0F294A] dark:text-sky-400 hover:underline"
            >
              Cek Supervisi
            </button>
          </div>
        </div>
      </section>

      {/* Menu Cards Grid */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Akses Cepat Seluruh Menu Administrasi
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            18 Modul Terintegrasi
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {quickMenuCards.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectMenu(item.id)}
                className="group text-left rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 hover:border-[#0F294A] dark:hover:border-sky-500 transition-colors flex items-start gap-3"
              >
                <div className="w-9 h-9 rounded-lg bg-sky-50 dark:bg-slate-800 text-[#0F294A] dark:text-sky-400 flex items-center justify-center shrink-0 group-hover:bg-[#0F294A] group-hover:text-white transition-colors">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {item.label}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {item.group}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
