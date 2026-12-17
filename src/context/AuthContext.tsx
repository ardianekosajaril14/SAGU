import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import type { UserProfile } from '../types/sagu';

const ADMIN_EMAIL = 'ardianekosajaril14@gmail.com';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isVerified: boolean;
  authNotice: string | null;
  clearAuthNotice: () => void;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerTeacher: (email: string, password: string, displayName: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshUserSession: () => Promise<void>;
  updateTeacherProfile: (patch: Partial<UserProfile>) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const loadOrCreateProfile = async (user: User) => {
    const uid = user.uid;
    const isBootstrapAdmin = user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
    try {
      const ref = doc(db, 'users', uid);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = snap.data() as Omit<UserProfile, 'id'>;
        let resolvedRole = data.role;
        if (isBootstrapAdmin && resolvedRole !== 'admin') {
          resolvedRole = 'admin';
        }
        setProfile({ ...data, id: snap.id, role: resolvedRole });
        return;
      }

      if (!user.emailVerified) {
        setProfile({
          id: uid,
          uid,
          email: user.email || '',
          displayName: user.displayName || user.email?.split('@')[0] || 'Guru SAGU',
          role: 'guru',
          schoolName: 'Satuan Pendidikan',
          activeAcademicYear: '2026/2027',
          activeSemester: 'Ganjil',
          activeCurriculum: 'Kurikulum Merdeka',
          photoUrl: user.photoURL || '/src/assets/images/teacher_default_avatar_1797472776478.jpg',
        });
        return;
      }

      const defaultProfile: Omit<UserProfile, 'id'> = {
        uid,
        email: user.email || '',
        displayName: user.displayName || user.email?.split('@')[0] || 'Guru SAGU',
        role: isBootstrapAdmin ? 'admin' : 'guru',
        position: 'Guru Mata Pelajaran',
        schoolName: 'SMP Negeri 1 Nusantara',
        npsn: '20100001',
        schoolAddress: 'Jl. Pendidikan No. 1',
        educationLevel: 'SMP',
        gradesTaught: 'Kelas VII',
        subjectsTaught: 'Ilmu Pengetahuan Alam',
        activeAcademicYear: '2026/2027',
        activeSemester: 'Ganjil',
        activeCurriculum: 'Kurikulum Merdeka',
        headmasterName: 'Kepala Sekolah, M.Pd.',
        city: 'Jakarta',
        photoUrl: user.photoURL || '/src/assets/images/teacher_default_avatar_1797472776478.jpg',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, defaultProfile);
      setProfile({ ...defaultProfile, id: uid });
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${uid}`);
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await loadOrCreateProfile(user);
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const mapAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/operation-not-allowed') {
      return 'Provider Email/Password belum diaktifkan di Firebase Console (Authentication -> Sign-in method). Anda dapat langsung menggunakan tombol "Masuk dengan Google" di atas atau mengaktifkan Email/Password di Firebase Console.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Email atau kata sandi tidak sesuai.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'Email ini sudah terdaftar. Silakan masuk atau gunakan Lupa Password.';
    }
    if (code === 'auth/weak-password') {
      return 'Kata sandi minimal 6 karakter.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Jendela masuk Google ditutup sebelum selesai.';
    }
    return err instanceof Error ? err.message : 'Autentikasi gagal.';
  };

  const loginWithGoogle = async () => {
    setAuthNotice(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = mapAuthError(err);
      setAuthNotice(msg);
      throw new Error(msg);
    }
  };

  const loginWithEmail = async (email: string, password: string) => {
    setAuthNotice(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      const msg = mapAuthError(err);
      setAuthNotice(msg);
      throw new Error(msg);
    }
  };

  const registerTeacher = async (email: string, password: string, displayName: string) => {
    setAuthNotice(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: displayName.trim() });
      await sendEmailVerification(cred.user);
      setAuthNotice(
        'Akun berhasil dibuat. Tautan verifikasi telah dikirim ke email Anda. Silakan verifikasi email lalu klik Muat Ulang Status, atau masuk dengan Google.',
      );
    } catch (err) {
      const msg = mapAuthError(err);
      setAuthNotice(msg);
      throw new Error(msg);
    }
  };

  const requestPasswordReset = async (email: string) => {
    setAuthNotice(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setAuthNotice('Tautan pengaturan ulang kata sandi telah dikirim ke email Anda.');
    } catch (err) {
      const msg = mapAuthError(err);
      setAuthNotice(msg);
      throw new Error(msg);
    }
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
    setAuthNotice('Email verifikasi telah dikirim ulang.');
  };

  const refreshUserSession = async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    setFirebaseUser({ ...auth.currentUser } as User);
    await loadOrCreateProfile(auth.currentUser);
  };

  const updateTeacherProfile = async (patch: Partial<UserProfile>) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const cleanPatch: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(patch)) {
      if (v !== undefined && k !== 'id' && k !== 'uid' && k !== 'createdAt' && k !== 'role') {
        cleanPatch[k] = v;
      }
    }
    cleanPatch.updatedAt = serverTimestamp();

    try {
      await updateDoc(doc(db, 'users', uid), cleanPatch);
      setProfile((prev) => (prev ? { ...prev, ...patch } : prev));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const logout = async () => {
    await signOut(auth);
    setProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        authReady,
        isVerified: Boolean(firebaseUser?.emailVerified),
        authNotice,
        clearAuthNotice: () => setAuthNotice(null),
        loginWithGoogle,
        loginWithEmail,
        registerTeacher,
        requestPasswordReset,
        resendVerificationEmail,
        refreshUserSession,
        updateTeacherProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
