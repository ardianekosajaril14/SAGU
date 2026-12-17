import React, { useMemo, useState } from 'react';
import {
  Award,
  Bell,
  BookMarked,
  BookOpen,
  CalendarDays,
  CalendarRange,
  CheckSquare,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  GitBranch,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Moon,
  NotebookPen,
  Search,
  Settings,
  Sparkles,
  Sun,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSaguData } from '../../context/SaguDataContext';
import type { MenuId } from '../../types/sagu';
import { PWAInstallButton } from '../common/PWAWidgets';

export interface NavItem {
  id: MenuId;
  label: string;
  group: string;
  icon: React.ComponentType<{ className?: string }>;
  keywords: string;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', group: 'Utama', icon: LayoutDashboard, keywords: 'beranda ringkasan statistik' },
  { id: 'data-kelas', label: 'Data Kelas Saya', group: 'Utama', icon: Users, keywords: 'siswa murid peserta didik kelas nisn' },
  { id: 'cp-tp', label: 'CP dan TP', group: 'Perencanaan Pembelajaran', icon: BookOpen, keywords: 'capaian tujuan pembelajaran fase' },
  { id: 'atp', label: 'ATP', group: 'Perencanaan Pembelajaran', icon: GitBranch, keywords: 'alur tujuan pembelajaran' },
  { id: 'prota', label: 'Prota', group: 'Perencanaan Pembelajaran', icon: CalendarRange, keywords: 'program tahunan minggu efektif' },
  { id: 'promes', label: 'Promes', group: 'Perencanaan Pembelajaran', icon: CalendarDays, keywords: 'program semester jadwal' },
  { id: 'silabus', label: 'Silabus', group: 'Perencanaan Pembelajaran', icon: BookMarked, keywords: 'silabus sumber belajar' },
  { id: 'modul-ajar', label: 'Modul Ajar / RPP', group: 'Perencanaan Pembelajaran', icon: FileText, keywords: 'rpp perangkat ajar langkah pembelajaran' },
  { id: 'lkpd', label: 'LKPD', group: 'Perencanaan Pembelajaran', icon: ClipboardList, keywords: 'lembar kerja peserta didik' },
  { id: 'soal-kuis', label: 'Soal Harian & Kuis', group: 'Asesmen dan Penilaian', icon: CheckSquare, keywords: 'bank soal kuis interaktif harian' },
  { id: 'asesmen-sumatif', label: 'Asesmen Sumatif', group: 'Asesmen dan Penilaian', icon: ClipboardCheck, keywords: 'sumatif kisi-kisi ketuntasan' },
  { id: 'sts-sas', label: 'Soal STS & SAS', group: 'Asesmen dan Penilaian', icon: GraduationCap, keywords: 'tengah semester akhir semester ujian kartu soal' },
  { id: 'daftar-nilai', label: 'Daftar Nilai', group: 'Asesmen dan Penilaian', icon: FileSpreadsheet, keywords: 'nilai tugas praktik proyek kktp bobot' },
  { id: 'rekap-rapor', label: 'Rekap Nilai Rapor', group: 'Asesmen dan Penilaian', icon: Award, keywords: 'rapor leger nilai akhir' },
  { id: 'deskripsi-rapor', label: 'Deskripsi Rapor', group: 'Asesmen dan Penilaian', icon: ListChecks, keywords: 'narasi kompetensi rapor' },
  { id: 'presensi', label: 'Presensi', group: 'Pelaksanaan Pembelajaran', icon: UserCheckIcon, keywords: 'absensi hadir sakit izin alfa' },
  { id: 'jurnal-mengajar', label: 'Jurnal Mengajar', group: 'Pelaksanaan Pembelajaran', icon: NotebookPen, keywords: 'jurnal harian refleksi kendala' },
  { id: 'paket-supervisi', label: 'Paket Siap Supervisi', group: 'Administrasi Guru', icon: FileCheck2, keywords: 'supervisi pengesahan zip pdf gabungan' },
  { id: 'template-kelas', label: 'Template Administrasi', group: 'Administrasi Guru', icon: FolderKanban, keywords: 'buku induk piket jadwal denah tata tertib mutasi' },
  { id: 'ai-assistant', label: 'AI Assistant', group: 'Layanan Cerdas', icon: Sparkles, keywords: 'generator ai asisten sagu' },
  { id: 'profil-pengembang', label: 'Profil Pengembang', group: 'Sistem', icon: UserCircle2, keywords: 'pengembang developer ardian prestasi karya' },
  { id: 'pengaturan', label: 'Pengaturan', group: 'Sistem', icon: Settings, keywords: 'profil sekolah kurikulum backup admin' },
];

function UserCheckIcon({ className }: { className?: string }) {
  return <CheckSquare className={className} />;
}

interface AppShellProps {
  activeMenu: MenuId;
  onSelectMenu: (menu: MenuId) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeMenu,
  onSelectMenu,
  darkMode,
  onToggleDarkMode,
  children,
}) => {
  const { profile, logout } = useAuth();
  const { completionMetrics } = useSaguData();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const activeNav = NAV_ITEMS.find((item) => item.id === activeMenu) || NAV_ITEMS[0];

  const groupedNav = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? NAV_ITEMS.filter(
          (i) =>
            i.label.toLowerCase().includes(q) ||
            i.group.toLowerCase().includes(q) ||
            i.keywords.toLowerCase().includes(q),
        )
      : NAV_ITEMS;

    const groups: Array<{ title: string; items: NavItem[] }> = [];
    for (const item of filtered) {
      let grp = groups.find((g) => g.title === item.group);
      if (!grp) {
        grp = { title: item.group, items: [] };
        groups.push(grp);
      }
      grp.items.push(item);
    }
    return groups;
  }, [searchQuery]);

  const toggleGroup = (title: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#0F294A] text-white">
      {/* Brand Lockup */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-white/10">
        <button
          type="button"
          onClick={() => {
            onSelectMenu('dashboard');
            setSidebarOpen(false);
          }}
          className="flex items-center gap-3 text-left"
        >
          <img
            src="/src/assets/images/sagu_app_icon_1797472778852.jpg"
            alt="Logo SAGU"
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-lg object-cover ring-1 ring-amber-400/50"
          />
          <div>
            <div className="text-base font-extrabold tracking-tight leading-none">SAGU</div>
            <div className="text-[11px] text-sky-200 mt-1">Sistem Administrasi Guru</div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-sky-200 hover:bg-white/10"
          aria-label="Tutup menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Menu Search */}
      <div className="px-3 py-3 border-b border-white/10">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-sky-300 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari menu..."
            className="w-full rounded-lg bg-white/10 border border-white/10 pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-sky-200/60 focus:outline-none focus:border-amber-400"
          />
        </div>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        {groupedNav.map((group) => {
          const isCollapsed = collapsedGroups[group.title] && !searchQuery;
          return (
            <div key={group.title}>
              <button
                type="button"
                onClick={() => toggleGroup(group.title)}
                className="w-full flex items-center justify-between px-2 py-1 text-[11px] font-semibold text-sky-300 hover:text-white transition-colors"
              >
                <span className="truncate">{group.title}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    isCollapsed ? '-rotate-90' : ''
                  }`}
                />
              </button>
              {!isCollapsed && (
                <div className="mt-1 space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = item.id === activeMenu;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectMenu(item.id);
                          setSidebarOpen(false);
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                          active
                            ? 'bg-amber-400 text-slate-950 font-semibold'
                            : 'text-slate-200 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom Profile & Logout */}
      <div className="p-3 border-t border-white/10 bg-[#0B203B]">
        <div className="flex items-center gap-2.5 mb-2.5">
          <img
            src={profile?.photoUrl || '/src/assets/images/teacher_default_avatar_1797472776478.jpg'}
            alt={profile?.displayName || 'Foto Guru'}
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-lg object-cover border border-white/20 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-white truncate">
              {profile?.displayName || 'Guru SAGU'}
            </div>
            <div className="text-[11px] text-sky-200 truncate">
              {profile?.role === 'admin' ? 'Administrator' : 'Guru'} · {profile?.activeSemester || 'Ganjil'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-white/10 hover:bg-white/20 py-1.5 text-xs font-medium text-slate-100 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Keluar
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[264px] shrink-0 sticky top-0 h-screen no-print">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 no-print">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                aria-label="Buka menu navigasi"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  SAGU / {activeNav.group}
                </div>
                <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                  {activeNav.label}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <PWAInstallButton />

              <button
                type="button"
                onClick={onToggleDarkMode}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                title={darkMode ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
                aria-label="Ubah tema"
              >
                {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowNotifications((s) => !s)}
                  className="relative p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Notifikasi kelengkapan dokumen"
                >
                  <Bell className="w-4 h-4" />
                  {completionMetrics.missingItems.length > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-[10px] font-bold text-slate-950 flex items-center justify-center tabular-nums">
                      {completionMetrics.missingItems.length}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-4 z-50">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        Notifikasi Administrasi ({completionMetrics.missingItems.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowNotifications(false)}
                        className="text-slate-400 hover:text-slate-700"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    {completionMetrics.missingItems.length === 0 ? (
                      <p className="text-xs text-emerald-600 dark:text-emerald-400 py-2">
                        Seluruh komponen administrasi guru telah terisi lengkap.
                      </p>
                    ) : (
                      <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                        {completionMetrics.missingItems.map((m) => (
                          <button
                            key={m.menu}
                            type="button"
                            onClick={() => {
                              onSelectMenu(m.menu as MenuId);
                              setShowNotifications(false);
                            }}
                            className="w-full text-left py-2 text-xs text-slate-700 dark:text-slate-300 hover:text-[#0F294A] dark:hover:text-sky-400 flex items-center justify-between gap-2"
                          >
                            <span>{m.label}</span>
                            <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 shrink-0">
                              Lengkapi
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onSelectMenu('pengaturan')}
                className="hidden sm:flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 pl-1.5 pr-3 py-1 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <img
                  src={profile?.photoUrl || '/src/assets/images/teacher_default_avatar_1797472776478.jpg'}
                  alt="Profil"
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-md object-cover"
                />
                <span className="text-xs font-medium text-slate-700 dark:text-slate-200 max-w-[140px] truncate">
                  {profile?.displayName || 'Profil'}
                </span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
