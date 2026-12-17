/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { AuthView } from './components/auth/AuthView';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { OfflineIndicator } from './components/common/PWAWidgets';
import { AppShell } from './components/layout/AppShell';
import { PublicQuizRunner } from './components/quiz/PublicQuizRunner';
import { AiAssistantView } from './components/views/AiAssistantView';
import { AtpView } from './components/views/AtpView';
import { AttendanceView } from './components/views/AttendanceView';
import { ClassDataView } from './components/views/ClassDataView';
import { CpTpView } from './components/views/CpTpView';
import { DashboardView } from './components/views/DashboardView';
import { DeveloperProfileView } from './components/views/DeveloperProfileView';
import { GradesView } from './components/views/GradesView';
import { JournalView } from './components/views/JournalView';
import { LkpdView } from './components/views/LkpdView';
import { ModulAjarView } from './components/views/ModulAjarView';
import { PromesView } from './components/views/PromesView';
import { ProtaView } from './components/views/ProtaView';
import { QuizAndDailyView } from './components/views/QuizAndDailyView';
import { ReportCardsView } from './components/views/ReportCardsView';
import { ReportDescView } from './components/views/ReportDescView';
import { SettingsView } from './components/views/SettingsView';
import { SilabusView } from './components/views/SilabusView';
import { SummativeAndExamView } from './components/views/SummativeAndExamView';
import { SupervisionView } from './components/views/SupervisionView';
import { TemplatesView } from './components/views/TemplatesView';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SaguDataProvider } from './context/SaguDataContext';
import type { MenuId } from './types/sagu';

function parseQuizIdFromHash(): string | null {
  const hash = window.location.hash || '';
  const match = hash.match(/^#\/kuis\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

const SaguRootContent: React.FC = () => {
  const { firebaseUser, authReady, isVerified } = useAuth();
  const [activeMenu, setActiveMenu] = useState<MenuId>('dashboard');
  const [studentQuizId, setStudentQuizId] = useState<string | null>(() => parseQuizIdFromHash());
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sagu_dark_mode') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('sagu_dark_mode', String(darkMode));
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    const onHashChange = () => setStudentQuizId(parseQuizIdFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  if (studentQuizId) {
    return (
      <PublicQuizRunner
        quizId={studentQuizId}
        onExit={() => {
          window.location.hash = '';
          setStudentQuizId(null);
        }}
      />
    );
  }

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#0F294A] border-t-amber-400 rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Memuat Sistem Administrasi Guru (SAGU)...
          </p>
        </div>
      </div>
    );
  }

  if (!firebaseUser || !isVerified) {
    return (
      <AuthView
        onOpenStudentQuiz={(quizId) => {
          window.location.hash = `#/kuis/${quizId}`;
          setStudentQuizId(quizId);
        }}
      />
    );
  }

  const renderActiveView = () => {
    switch (activeMenu) {
      case 'dashboard':
        return <DashboardView onSelectMenu={setActiveMenu} />;
      case 'data-kelas':
        return <ClassDataView />;
      case 'cp-tp':
        return <CpTpView />;
      case 'atp':
        return <AtpView />;
      case 'prota':
        return <ProtaView />;
      case 'promes':
        return <PromesView />;
      case 'silabus':
        return <SilabusView />;
      case 'modul-ajar':
        return <ModulAjarView />;
      case 'lkpd':
        return <LkpdView />;
      case 'soal-kuis':
        return (
          <QuizAndDailyView
            onLaunchStudentQuiz={(quizId) => {
              window.location.hash = `#/kuis/${quizId}`;
              setStudentQuizId(quizId);
            }}
          />
        );
      case 'asesmen-sumatif':
        return <SummativeAndExamView key="sumatif" mode="sumatif" />;
      case 'sts-sas':
        return <SummativeAndExamView key="sts_sas" mode="sts_sas" />;
      case 'daftar-nilai':
        return <GradesView />;
      case 'presensi':
        return <AttendanceView />;
      case 'jurnal-mengajar':
        return <JournalView />;
      case 'deskripsi-rapor':
        return <ReportDescView />;
      case 'rekap-rapor':
        return <ReportCardsView />;
      case 'paket-supervisi':
        return <SupervisionView onSelectMenu={setActiveMenu} />;
      case 'template-kelas':
        return <TemplatesView />;
      case 'ai-assistant':
        return <AiAssistantView />;
      case 'profil-pengembang':
        return <DeveloperProfileView />;
      case 'pengaturan':
        return <SettingsView />;
      default:
        return <DashboardView onSelectMenu={setActiveMenu} />;
    }
  };

  return (
    <SaguDataProvider>
      <AppShell
        activeMenu={activeMenu}
        onSelectMenu={setActiveMenu}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
      >
        {renderActiveView()}
      </AppShell>
    </SaguDataProvider>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <OfflineIndicator />
        <SaguRootContent />
      </AuthProvider>
    </ErrorBoundary>
  );
}
