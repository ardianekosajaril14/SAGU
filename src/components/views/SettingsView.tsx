import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Download,
  Plus,
  Save,
  Shield,
  Trash2,
  Upload,
  UserCheck,
} from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import { useSaguData } from '../../context/SaguDataContext';
import { triggerBlobDownload } from '../../lib/exportUtils';
import { db } from '../../lib/firebase';
import { listAllCollectionAdmin, listOwnedCollection } from '../../lib/firestoreService';
import type { UserProfile, UserRole } from '../../types/sagu';

interface AcademicYearItem {
  id: string;
  ownerId: string;
  name: string;
  isActive: boolean;
}

interface SemesterItem {
  id: string;
  ownerId: string;
  academicYearName?: string;
  name: string;
  isActive: boolean;
  effectiveWeeks?: number;
}

export const SettingsView: React.FC = () => {
  const { firebaseUser, profile, updateTeacherProfile } = useAuth();
  const {
    subjects,
    systemSettings,
    saveSystemSettings,
    createRecord,
    deleteRecord,
    exportFullBackup,
    restoreFromBackup,
  } = useSaguData();

  const [activeTab, setActiveTab] = useState<'profil' | 'akademik' | 'backup' | 'admin'>('profil');
  const [notice, setNotice] = useState<string | null>(null);

  // Profile form state
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [nip, setNip] = useState(profile?.nip || '');
  const [nuptk, setNuptk] = useState(profile?.nuptk || '');
  const [rank, setRank] = useState(profile?.rank || '');
  const [position, setPosition] = useState(profile?.position || 'Guru Mata Pelajaran');
  const [schoolName, setSchoolName] = useState(profile?.schoolName || '');
  const [npsn, setNpsn] = useState(profile?.npsn || '');
  const [schoolAddress, setSchoolAddress] = useState(profile?.schoolAddress || '');
  const [educationLevel, setEducationLevel] = useState(profile?.educationLevel || 'SMP');
  const [gradesTaught, setGradesTaught] = useState(profile?.gradesTaught || '');
  const [subjectsTaught, setSubjectsTaught] = useState(profile?.subjectsTaught || '');
  const [activeAcademicYear, setActiveAcademicYear] = useState(profile?.activeAcademicYear || '2026/2027');
  const [activeSemester, setActiveSemester] = useState(profile?.activeSemester || 'Ganjil');
  const [activeCurriculum, setActiveCurriculum] = useState(profile?.activeCurriculum || 'Kurikulum Merdeka');
  const [headmasterName, setHeadmasterName] = useState(profile?.headmasterName || '');
  const [headmasterNip, setHeadmasterNip] = useState(profile?.headmasterNip || '');
  const [city, setCity] = useState(profile?.city || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Academic years, semesters, subjects
  const [academicYears, setAcademicYears] = useState<AcademicYearItem[]>([]);
  const [semesters, setSemesters] = useState<SemesterItem[]>([]);
  const [newYearName, setNewYearName] = useState('2026/2027');
  const [newSemName, setNewSemName] = useState('Ganjil');
  const [newSemWeeks, setNewSemWeeks] = useState(18);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectCode, setNewSubjectCode] = useState('');
  const [newSubjectHours, setNewSubjectHours] = useState(4);

  // Admin state
  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);
  const [sysAppName, setSysAppName] = useState(systemSettings.appName || 'SAGU - Sistem Administrasi Guru');
  const [sysCurriculum, setSysCurriculum] = useState(systemSettings.defaultCurriculum || 'Kurikulum Merdeka');
  const [sysYear, setSysYear] = useState(systemSettings.defaultAcademicYear || '2026/2027');
  const [sysSem, setSysSem] = useState(systemSettings.defaultSemester || 'Ganjil');
  const [sysAllowReg, setSysAllowReg] = useState(systemSettings.allowRegistration ?? true);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setNip(profile.nip || '');
      setNuptk(profile.nuptk || '');
      setRank(profile.rank || '');
      setPosition(profile.position || '');
      setSchoolName(profile.schoolName || '');
      setNpsn(profile.npsn || '');
      setSchoolAddress(profile.schoolAddress || '');
      setEducationLevel(profile.educationLevel || 'SMP');
      setGradesTaught(profile.gradesTaught || '');
      setSubjectsTaught(profile.subjectsTaught || '');
      setActiveAcademicYear(profile.activeAcademicYear || '2026/2027');
      setActiveSemester(profile.activeSemester || 'Ganjil');
      setActiveCurriculum(profile.activeCurriculum || 'Kurikulum Merdeka');
      setHeadmasterName(profile.headmasterName || '');
      setHeadmasterNip(profile.headmasterNip || '');
      setCity(profile.city || '');
    }
  }, [profile]);

  const loadAcademicItems = async () => {
    if (!firebaseUser?.uid) return;
    const [yrs, sems] = await Promise.all([
      listOwnedCollection<AcademicYearItem>('academicYears', firebaseUser.uid),
      listOwnedCollection<SemesterItem>('semesters', firebaseUser.uid),
    ]);
    setAcademicYears(yrs);
    setSemesters(sems);
  };

  useEffect(() => {
    if (activeTab === 'akademik') {
      loadAcademicItems();
    }
    if (activeTab === 'admin' && profile?.role === 'admin') {
      listAllCollectionAdmin<UserProfile>('users', 100).then(setAdminUsers).catch(() => {});
    }
  }, [activeTab, profile?.role]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setNotice(null);
    try {
      await updateTeacherProfile({
        displayName: displayName.trim().slice(0, 150),
        nip: nip.trim().slice(0, 50),
        nuptk: nuptk.trim().slice(0, 50),
        rank: rank.trim().slice(0, 100),
        position: position.trim().slice(0, 100),
        schoolName: schoolName.trim().slice(0, 200),
        npsn: npsn.trim().slice(0, 30),
        schoolAddress: schoolAddress.trim().slice(0, 300),
        educationLevel: educationLevel.slice(0, 50),
        gradesTaught: gradesTaught.trim().slice(0, 150),
        subjectsTaught: subjectsTaught.trim().slice(0, 200),
        activeAcademicYear: activeAcademicYear.trim().slice(0, 30),
        activeSemester: activeSemester.slice(0, 30),
        activeCurriculum: activeCurriculum.slice(0, 80),
        headmasterName: headmasterName.trim().slice(0, 150),
        headmasterNip: headmasterNip.trim().slice(0, 50),
        city: city.trim().slice(0, 100),
      });
      setNotice('Profil guru, identitas sekolah, dan pengaturan kurikulum berhasil disimpan.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAcademicYear = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newYearName.trim()) return;
    await createRecord('academicYears', 'ay', {
      name: newYearName.trim().slice(0, 30),
      isActive: true,
    });
    await loadAcademicItems();
    setNotice('Tahun pelajaran ditambahkan.');
  };

  const handleAddSemester = async (e: React.FormEvent) => {
    e.preventDefault();
    await createRecord('semesters', 'sem', {
      academicYearName: activeAcademicYear.slice(0, 30),
      name: newSemName.slice(0, 30),
      isActive: true,
      effectiveWeeks: Number(newSemWeeks) || 18,
    });
    await loadAcademicItems();
    setNotice('Semester ditambahkan.');
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;
    await createRecord('subjects', 'sub', {
      code: newSubjectCode.trim().slice(0, 30),
      name: newSubjectName.trim().slice(0, 150),
      educationLevel: educationLevel.slice(0, 50),
      gradeLevel: gradesTaught.slice(0, 40),
      hoursPerWeek: Number(newSubjectHours) || 4,
    });
    setNewSubjectName('');
    setNewSubjectCode('');
    setNotice('Mata pelajaran berhasil ditambahkan.');
  };

  const handleDownloadBackup = () => {
    const data = exportFullBackup();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    triggerBlobDownload(blob, `sagu-backup-${new Date().toISOString().slice(0, 10)}.json`);
    setNotice('Cadangan data JSON seluruh administrasi SAGU berhasil diunduh.');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      const count = await restoreFromBackup(parsed);
      setNotice(`Berhasil memulihkan ${count} rekaman data dari file cadangan.`);
    } catch {
      setNotice('Gagal membaca file JSON cadangan. Pastikan format file valid.');
    } finally {
      e.target.value = '';
    }
  };

  const handleToggleUserRole = async (user: UserProfile, nextRole: UserRole) => {
    if (!firebaseUser?.uid) return;
    await updateDoc(doc(db, 'users', user.uid), {
      role: nextRole,
      updatedAt: serverTimestamp(),
    });
    if (nextRole === 'admin') {
      await setDoc(doc(db, 'admins', user.uid), {
        uid: user.uid,
        email: user.email,
        grantedBy: firebaseUser.uid,
        createdAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(doc(db, 'admins', user.uid));
    }
    setAdminUsers((prev) =>
      prev.map((u) => (u.uid === user.uid ? { ...u, role: nextRole } : u)),
    );
    setNotice(`Hak akses untuk ${user.displayName} diperbarui menjadi ${nextRole.toUpperCase()}.`);
  };

  const handleSaveSystem = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSystemSettings({
      appName: sysAppName.trim().slice(0, 100),
      defaultCurriculum: sysCurriculum.slice(0, 80),
      defaultAcademicYear: sysYear.slice(0, 30),
      defaultSemester: sysSem.slice(0, 30),
      allowRegistration: sysAllowReg,
    });
    setNotice('Pengaturan global sistem berhasil diperbarui.');
  };

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('profil')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
            activeTab === 'profil'
              ? 'bg-[#0F294A] text-white'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <UserCheck className="w-3.5 h-3.5" />
          Identitas Guru & Sekolah
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('akademik')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
            activeTab === 'akademik'
              ? 'bg-[#0F294A] text-white'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          Tahun Pelajaran, Semester & Mapel
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('backup')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
            activeTab === 'backup'
              ? 'bg-[#0F294A] text-white'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Download className="w-3.5 h-3.5" />
          Backup & Pemulihan Data
        </button>
        {profile?.role === 'admin' && (
          <button
            type="button"
            onClick={() => setActiveTab('admin')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
              activeTab === 'admin'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            Panel Admin & Sistem
          </button>
        )}
      </div>

      {notice && (
        <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200">
          {notice}
        </div>
      )}

      {activeTab === 'profil' && (
        <form
          onSubmit={handleSaveProfile}
          className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-5 text-xs"
        >
          <h2 className="text-base font-bold">Identitas Guru & Satuan Pendidikan</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block font-medium mb-1">Nama Lengkap & Gelar</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">NIP (Opsional)</label>
              <input
                type="text"
                value={nip}
                onChange={(e) => setNip(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">NUPTK (Opsional)</label>
              <input
                type="text"
                value={nuptk}
                onChange={(e) => setNuptk(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Pangkat / Golongan</label>
              <input
                type="text"
                value={rank}
                onChange={(e) => setRank(e.target.value)}
                placeholder="Contoh: Penata Muda Tk. I / III.b"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Jabatan</label>
              <input
                type="text"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                placeholder="Guru Mata Pelajaran / Guru Kelas"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Jenjang Pendidikan</label>
              <select
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              >
                <option value="PAUD/TK">PAUD / TK</option>
                <option value="SD/MI">SD / MI</option>
                <option value="SMP/MTs">SMP / MTs</option>
                <option value="SMA/MA">SMA / MA</option>
                <option value="SMK">SMK</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Nama Satuan Pendidikan / Sekolah</label>
              <input
                type="text"
                required
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">NPSN</label>
              <input
                type="text"
                value={npsn}
                onChange={(e) => setNpsn(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Kota / Kabupaten</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block font-medium mb-1">Alamat Lengkap Sekolah</label>
              <input
                type="text"
                value={schoolAddress}
                onChange={(e) => setSchoolAddress(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Kelas yang Diampu</label>
              <input
                type="text"
                value={gradesTaught}
                onChange={(e) => setGradesTaught(e.target.value)}
                placeholder="Contoh: VII-A, VII-B"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Mata Pelajaran Utama</label>
              <input
                type="text"
                value={subjectsTaught}
                onChange={(e) => setSubjectsTaught(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Kurikulum Aktif</label>
              <select
                value={activeCurriculum}
                onChange={(e) => setActiveCurriculum(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              >
                <option value="Kurikulum Merdeka">Kurikulum Merdeka</option>
                <option value="Kurikulum 2013">Kurikulum 2013</option>
                <option value="Kurikulum Satuan Pendidikan">Kurikulum Satuan Pendidikan</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Tahun Pelajaran Aktif</label>
              <input
                type="text"
                value={activeAcademicYear}
                onChange={(e) => setActiveAcademicYear(e.target.value)}
                placeholder="2026/2027"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Semester Aktif</label>
              <select
                value={activeSemester}
                onChange={(e) => setActiveSemester(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Nama Kepala Sekolah (untuk Tanda Tangan)</label>
              <input
                type="text"
                value={headmasterName}
                onChange={(e) => setHeadmasterName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">NIP Kepala Sekolah</label>
              <input
                type="text"
                value={headmasterNip}
                onChange={(e) => setHeadmasterNip(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-4 py-2 font-semibold text-white hover:bg-[#173A67] disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {savingProfile ? 'Menyimpan...' : 'Simpan Pengaturan Profil'}
            </button>
          </div>
        </form>
      )}

      {activeTab === 'akademik' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#0F294A] dark:text-sky-400" />
              Manajemen Tahun Pelajaran & Semester
            </h3>

            <form onSubmit={handleAddAcademicYear} className="flex gap-2">
              <input
                type="text"
                value={newYearName}
                onChange={(e) => setNewYearName(e.target.value)}
                placeholder="2026/2027"
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-[#0F294A] px-3 py-2 font-semibold text-white"
              >
                <Plus className="w-3.5 h-3.5" />
                Tahun
              </button>
            </form>

            <div className="space-y-1.5">
              {academicYears.map((y) => (
                <div
                  key={y.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2"
                >
                  <span className="font-semibold">{y.name}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteRecord('academicYears', y.id);
                      loadAcademicItems();
                    }}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddSemester} className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <select
                value={newSemName}
                onChange={(e) => setNewSemName(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2"
              >
                <option value="Ganjil">Semester Ganjil</option>
                <option value="Genap">Semester Genap</option>
              </select>
              <input
                type="number"
                min={10}
                max={30}
                value={newSemWeeks}
                onChange={(e) => setNewSemWeeks(Number(e.target.value))}
                placeholder="Minggu Efektif"
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-sky-700 px-3 py-2 font-semibold text-white"
              >
                <Plus className="w-3.5 h-3.5" />
                Semester
              </button>
            </form>

            <div className="space-y-1.5">
              {semesters.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2"
                >
                  <span>
                    <strong>{s.name}</strong> ({s.academicYearName || '-'}) ·{' '}
                    <span className="font-mono-num">{s.effectiveWeeks || 18}</span> minggu efektif
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteRecord('semesters', s.id);
                      loadAcademicItems();
                    }}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#0F294A] dark:text-sky-400" />
              Daftar Mata Pelajaran ({subjects.length})
            </h3>

            <form onSubmit={handleAddSubject} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input
                type="text"
                value={newSubjectCode}
                onChange={(e) => setNewSubjectCode(e.target.value)}
                placeholder="Kode (IPA-7)"
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2"
              />
              <input
                type="text"
                required
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                placeholder="Nama Mata Pelajaran"
                className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2"
              />
              <div className="flex gap-1">
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={newSubjectHours}
                  onChange={(e) => setNewSubjectHours(Number(e.target.value))}
                  className="w-16 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-2 font-mono-num"
                />
                <button
                  type="submit"
                  className="flex-1 rounded-lg bg-[#0F294A] px-2.5 py-2 font-semibold text-white"
                >
                  Tambah
                </button>
              </div>
            </form>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {subjects.map((sub) => (
                <div key={sub.id} className="py-2 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold">
                      {sub.code ? `[${sub.code}] ` : ''}
                      {sub.name}
                    </div>
                    <div className="text-slate-500">
                      {sub.educationLevel || '-'} · {sub.hoursPerWeek || 4} JP/Minggu
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteRecord('subjects', sub.id)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {activeTab === 'backup' && (
        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 text-xs">
          <h2 className="text-base font-bold">Cadangan (Backup) & Pemulihan Data</h2>
          <p className="text-slate-500 dark:text-slate-400">
            Unduh seluruh data administrasi Anda ke dalam file JSON terstruktur atau pulihkan kembali dari file cadangan sebelumnya.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2.5 font-semibold text-white hover:bg-[#173A67]"
            >
              <Download className="w-4 h-4" />
              Unduh Backup Lengkap (.JSON)
            </button>
            <label className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2.5 font-semibold cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
              <Upload className="w-4 h-4 text-emerald-600" />
              Pulihkan Data dari File JSON
              <input type="file" accept=".json" onChange={handleRestoreFile} className="hidden" />
            </label>
          </div>
        </section>
      )}

      {activeTab === 'admin' && profile?.role === 'admin' && (
        <div className="space-y-6 text-xs">
          <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h2 className="text-base font-bold">Konfigurasi Sistem Global (Admin)</h2>
            <form onSubmit={handleSaveSystem} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block font-medium mb-1">Nama Aplikasi</label>
                <input
                  type="text"
                  value={sysAppName}
                  onChange={(e) => setSysAppName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Kurikulum Bawaan</label>
                <input
                  type="text"
                  value={sysCurriculum}
                  onChange={(e) => setSysCurriculum(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Tahun Pelajaran Bawaan</label>
                <input
                  type="text"
                  value={sysYear}
                  onChange={(e) => setSysYear(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Semester Bawaan</label>
                <select
                  value={sysSem}
                  onChange={(e) => setSysSem(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
                >
                  <option value="Ganjil">Ganjil</option>
                  <option value="Genap">Genap</option>
                </select>
              </div>
              <label className="sm:col-span-2 inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sysAllowReg}
                  onChange={(e) => setSysAllowReg(e.target.checked)}
                />
                Izinkan Registrasi Guru Baru
              </label>
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-4 py-2 font-semibold text-white"
                >
                  <Save className="w-3.5 h-3.5" />
                  Simpan Konfigurasi Sistem
                </button>
              </div>
            </form>
          </section>

          <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <h3 className="text-sm font-bold">Manajemen Pengguna & Hak Akses ({adminUsers.length})</h3>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                    <th className="p-2.5 text-left">Nama</th>
                    <th className="p-2.5 text-left">Email</th>
                    <th className="p-2.5 text-left">Sekolah</th>
                    <th className="p-2.5 text-center">Peran</th>
                    <th className="p-2.5 text-right">Ubah Hak Akses</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {adminUsers.map((u) => (
                    <tr key={u.uid}>
                      <td className="p-2.5 font-semibold">{u.displayName}</td>
                      <td className="p-2.5">{u.email}</td>
                      <td className="p-2.5">{u.schoolName || '-'}</td>
                      <td className="p-2.5 text-center font-bold uppercase">{u.role}</td>
                      <td className="p-2.5 text-right">
                        {u.uid !== firebaseUser?.uid && (
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleUserRole(u, u.role === 'admin' ? 'guru' : 'admin')
                            }
                            className="rounded border border-slate-300 dark:border-slate-700 px-2.5 py-1 font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            Jadikan {u.role === 'admin' ? 'Guru' : 'Admin'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
