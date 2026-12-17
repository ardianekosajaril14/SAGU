import React, { useState } from 'react';
import { ArrowRight, BookOpenCheck, KeyRound, Mail, RefreshCw, ShieldCheck, UserCircle2, UserPlus, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DeveloperProfileView } from '../views/DeveloperProfileView';

interface AuthViewProps {
  onOpenStudentQuiz: (quizId: string) => void;
}

export const AuthView: React.FC<AuthViewProps> = ({ onOpenStudentQuiz }) => {
  const {
    firebaseUser,
    isVerified,
    authNotice,
    clearAuthNotice,
    loginWithGoogle,
    loginWithEmail,
    registerTeacher,
    requestPasswordReset,
    resendVerificationEmail,
    refreshUserSession,
    logout,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [quizCode, setQuizCode] = useState('');
  const [showQuizBox, setShowQuizBox] = useState(false);
  const [showDeveloperModal, setShowDeveloperModal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthNotice();
    setBusy(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password);
      } else if (mode === 'register') {
        if (!displayName.trim()) {
          throw new Error('Nama lengkap guru wajib diisi.');
        }
        await registerTeacher(email, password, displayName);
      } else {
        await requestPasswordReset(email);
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Proses autentikasi gagal.');
    } finally {
      setBusy(false);
    }
  };

  if (firebaseUser && !isVerified) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
        <div className="max-w-md w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex items-center gap-3">
            <img
              src="/src/assets/images/sagu_app_icon_1797472778852.jpg"
              alt="Logo SAGU"
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-lg object-cover"
            />
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Verifikasi Email Diperlukan
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{firebaseUser.email}</p>
            </div>
          </div>

          <p className="mt-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Untuk menjaga keamanan data sekolah dan peserta didik, silakan klik tautan verifikasi yang telah dikirim ke email Anda.
          </p>

          {authNotice && (
            <div className="mt-4 rounded-lg bg-sky-50 dark:bg-sky-900/30 border border-sky-200 dark:border-sky-800 p-3 text-xs text-sky-900 dark:text-sky-200">
              {authNotice}
            </div>
          )}

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={refreshUserSession}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#173A67]"
            >
              <RefreshCw className="w-4 h-4" />
              Saya Sudah Verifikasi — Muat Ulang
            </button>
            <button
              type="button"
              onClick={resendVerificationEmail}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Kirim Ulang Email Verifikasi
            </button>
            <button
              type="button"
              onClick={logout}
              className="w-full rounded-lg px-4 py-2 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
            >
              Keluar dan Masuk dengan Akun Lain
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-slate-50 dark:bg-slate-950">
      {/* Left Hero Panel */}
      <div className="lg:col-span-6 relative bg-[#0F294A] text-white flex flex-col justify-between p-8 lg:p-12 overflow-hidden">
        <img
          src="/src/assets/images/sagu_auth_hero_1797472776824.jpg"
          alt="Ruang Kerja Guru Digital SAGU"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0F294A] via-[#0F294A]/75 to-[#0F294A]/50" />

        <div className="relative z-10 flex items-center gap-3">
          <img
            src="/src/assets/images/sagu_app_icon_1797472778852.jpg"
            alt="Logo SAGU"
            referrerPolicy="no-referrer"
            className="w-11 h-11 rounded-xl object-cover ring-2 ring-amber-400/60"
          />
          <div>
            <div className="text-xl font-extrabold tracking-tight">SAGU</div>
            <div className="text-xs text-sky-200">Sistem Administrasi Guru</div>
          </div>
        </div>

        <div className="relative z-10 my-10 max-w-xl">
          <p className="text-xs font-semibold tracking-wider text-amber-300 uppercase mb-3">
            Platform Administrasi Pendidik Terpadu
          </p>
          <h1 className="text-3xl lg:text-4xl font-extrabold leading-tight text-white">
            Satu Aplikasi, Semua Administrasi Guru.
          </h1>
          <p className="mt-4 text-sm lg:text-base text-slate-200 leading-relaxed">
            Kelola data peserta didik, CP &amp; TP, ATP, Prota, Promes, Silabus, Modul Ajar, LKPD, bank soal, daftar nilai, presensi, jurnal mengajar, rapor, hingga paket siap supervisi dalam satu alur terintegrasi.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-4 text-xs text-slate-200">
            <div className="rounded-lg bg-white/10 backdrop-blur-sm p-3.5 border border-white/10">
              <div className="font-semibold text-amber-300">18 Menu Terhubung</div>
              <div className="mt-1 text-slate-200">Data kelas otomatis mengalir ke presensi, nilai, dan rapor.</div>
            </div>
            <div className="rounded-lg bg-white/10 backdrop-blur-sm p-3.5 border border-white/10">
              <div className="font-semibold text-amber-300">Ekspor PDF, Word &amp; Excel</div>
              <div className="mt-1 text-slate-200">Lengkap dengan kop sekolah, pengesahan, dan paket ZIP supervisi.</div>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-sky-200/90 flex items-center justify-between gap-4">
          <span>Mendukung Kurikulum Merdeka &amp; Kurikulum Nasional</span>
          <button
            type="button"
            onClick={() => setShowQuizBox((s) => !s)}
            className="inline-flex items-center gap-1.5 text-amber-300 hover:text-amber-200 font-semibold underline underline-offset-4"
          >
            <BookOpenCheck className="w-4 h-4" />
            Masuk Mode Kuis Siswa
          </button>
        </div>
      </div>

      {/* Right Auth Panel */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          {showQuizBox && (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Kerjakan Kuis Digital Siswa
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                Masukkan kode kuis yang dibagikan guru untuk langsung mengerjakan tanpa login.
              </p>
              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={quizCode}
                  onChange={(e) => setQuizCode(e.target.value)}
                  placeholder="Contoh: quiz_m4a9x"
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (quizCode.trim()) onOpenStudentQuiz(quizCode.trim());
                  }}
                  className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173A67]"
                >
                  Buka Kuis
                </button>
              </div>
            </div>
          )}

          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {mode === 'login' && 'Masuk ke Ruang Kerja Guru'}
              {mode === 'register' && 'Registrasi Akun Guru Baru'}
              {mode === 'forgot' && 'Atur Ulang Kata Sandi'}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {mode === 'login' && 'Gunakan akun Google atau email terdaftar Anda'}
              {mode === 'register' && 'Daftarkan akun pendidik untuk mulai mengelola administrasi'}
              {mode === 'forgot' && 'Masukkan email terdaftar untuk menerima tautan pemulihan'}
            </p>

            {/* Primary 1-Click Google Login */}
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setLocalError(null);
                setBusy(true);
                try {
                  await loginWithGoogle();
                } catch {
                  // handled by notice
                } finally {
                  setBusy(false);
                }
              }}
              className="mt-5 w-full inline-flex items-center justify-center gap-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-[#0F294A] dark:text-sky-400" />
              Masuk dengan Google (Instan)
            </button>

            <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              <span>atau dengan email</span>
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            </div>

            {/* Mode Switcher */}
            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 mb-4">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setLocalError(null);
                  clearAuthNotice();
                }}
                className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  mode === 'login'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setLocalError(null);
                  clearAuthNotice();
                }}
                className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  mode === 'register'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Daftar Guru
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('forgot');
                  setLocalError(null);
                  clearAuthNotice();
                }}
                className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  mode === 'forgot'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Lupa Sandi
              </button>
            </div>

            {(localError || authNotice) && (
              <div className="mb-4 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                {localError || authNotice}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Nama Lengkap &amp; Gelar
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Contoh: Dra. Siti Rahmawati, M.Pd."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Email Guru / Admin
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@sekolah.sch.id"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
              </div>

              {mode !== 'forgot' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Kata Sandi
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white focus:border-[#0F294A] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#173A67] disabled:opacity-60 transition-colors"
              >
                {mode === 'login' && (
                  <>
                    Masuk ke SAGU
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
                {mode === 'register' && (
                  <>
                    <UserPlus className="w-4 h-4" />
                    Buat Akun Guru
                  </>
                )}
                {mode === 'forgot' && 'Kirim Tautan Pemulihan'}
              </button>
            </form>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Dikembangkan oleh Ardian Eko Sajaril</span>
              <button
                type="button"
                onClick={() => setShowDeveloperModal(true)}
                className="inline-flex items-center gap-1.5 font-semibold text-[#0F294A] dark:text-sky-400 hover:underline"
              >
                <UserCircle2 className="w-3.5 h-3.5" />
                Profil Pengembang
              </button>
            </div>
          </div>
        </div>
      </div>

      {showDeveloperModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 sm:p-6">
          <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                Profil Pengembang SAGU
              </span>
              <button
                type="button"
                onClick={() => setShowDeveloperModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Tutup profil pengembang"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 sm:p-6">
              <DeveloperProfileView />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
