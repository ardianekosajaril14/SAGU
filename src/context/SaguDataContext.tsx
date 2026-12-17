import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  createOwnedDocument,
  deleteOwnedDocument,
  listOwnedCollection,
  logActivityDocument,
  makeId,
  updateOwnedDocument,
} from '../lib/firestoreService';
import type {
  AnnualProgram,
  Assessment,
  AssessmentResult,
  AttendanceRecord,
  ClassRoom,
  ClassTemplate,
  GeneratedDocument,
  GradeRecord,
  GradeWeights,
  LearningObjective,
  LearningOutcome,
  LearningSequence,
  ReportCard,
  ReportDescription,
  SemesterProgram,
  Student,
  Subject,
  SupervisionDocument,
  Syllabus,
  SystemSetting,
  TeachingJournal,
  TeachingModule,
  Worksheet,
  QuestionBankItem,
} from '../types/sagu';
import { useAuth } from './AuthContext';

export const DEFAULT_GRADE_WEIGHTS: GradeWeights = {
  task: 15,
  quiz: 10,
  practice: 15,
  project: 15,
  formative: 15,
  summative: 10,
  sts: 10,
  sas: 10,
};

interface SaguDataContextValue {
  loading: boolean;
  classes: ClassRoom[];
  students: Student[];
  subjects: Subject[];
  learningOutcomes: LearningOutcome[];
  learningObjectives: LearningObjective[];
  learningSequences: LearningSequence[];
  annualPrograms: AnnualProgram[];
  semesterPrograms: SemesterProgram[];
  syllabi: Syllabus[];
  teachingModules: TeachingModule[];
  worksheets: Worksheet[];
  questionBanks: QuestionBankItem[];
  assessments: Assessment[];
  assessmentResults: AssessmentResult[];
  grades: GradeRecord[];
  attendances: AttendanceRecord[];
  teachingJournals: TeachingJournal[];
  reportDescriptions: ReportDescription[];
  reportCards: ReportCard[];
  supervisionDocuments: SupervisionDocument[];
  classTemplates: ClassTemplate[];
  recentDocuments: GeneratedDocument[];
  systemSettings: SystemSetting;
  gradeWeights: GradeWeights;
  setGradeWeights: (w: GradeWeights) => void;
  completionMetrics: {
    percentage: number;
    completedCount: number;
    totalChecklist: number;
    missingItems: Array<{ label: string; menu: string }>;
  };
  refreshAll: () => Promise<void>;
  createRecord: <T extends Record<string, unknown>>(
    collectionName: string,
    prefix: string,
    payload: T,
    activityMeta?: { docType: string; title: string; module: string },
  ) => Promise<T & { id: string }>;
  updateRecord: <T extends Record<string, unknown>>(
    collectionName: string,
    id: string,
    payload: T,
  ) => Promise<void>;
  deleteRecord: (collectionName: string, id: string) => Promise<void>;
  saveSystemSettings: (settings: SystemSetting) => Promise<void>;
  exportFullBackup: () => Record<string, unknown>;
  restoreFromBackup: (backup: Record<string, unknown>) => Promise<number>;
  seedInitialSampleData: () => Promise<void>;
}

const SaguDataContext = createContext<SaguDataContextValue | null>(null);

export const SaguDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { firebaseUser, isVerified, profile } = useAuth();
  const uid = firebaseUser?.uid;

  const [loading, setLoading] = useState(false);
  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [learningOutcomes, setLearningOutcomes] = useState<LearningOutcome[]>([]);
  const [learningObjectives, setLearningObjectives] = useState<LearningObjective[]>([]);
  const [learningSequences, setLearningSequences] = useState<LearningSequence[]>([]);
  const [annualPrograms, setAnnualPrograms] = useState<AnnualProgram[]>([]);
  const [semesterPrograms, setSemesterPrograms] = useState<SemesterProgram[]>([]);
  const [syllabi, setSyllabi] = useState<Syllabus[]>([]);
  const [teachingModules, setTeachingModules] = useState<TeachingModule[]>([]);
  const [worksheets, setWorksheets] = useState<Worksheet[]>([]);
  const [questionBanks, setQuestionBanks] = useState<QuestionBankItem[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [assessmentResults, setAssessmentResults] = useState<AssessmentResult[]>([]);
  const [grades, setGrades] = useState<GradeRecord[]>([]);
  const [attendances, setAttendances] = useState<AttendanceRecord[]>([]);
  const [teachingJournals, setTeachingJournals] = useState<TeachingJournal[]>([]);
  const [reportDescriptions, setReportDescriptions] = useState<ReportDescription[]>([]);
  const [reportCards, setReportCards] = useState<ReportCard[]>([]);
  const [supervisionDocuments, setSupervisionDocuments] = useState<SupervisionDocument[]>([]);
  const [classTemplates, setClassTemplates] = useState<ClassTemplate[]>([]);
  const [recentDocuments, setRecentDocuments] = useState<GeneratedDocument[]>([]);
  const [systemSettings, setSystemSettings] = useState<SystemSetting>({
    appName: 'SAGU - Sistem Administrasi Guru',
    defaultCurriculum: 'Kurikulum Merdeka',
    defaultAcademicYear: '2026/2027',
    defaultSemester: 'Ganjil',
    allowRegistration: true,
    gradeWeights: DEFAULT_GRADE_WEIGHTS,
  });
  const [gradeWeights, setGradeWeightsState] = useState<GradeWeights>(() => {
    try {
      const saved = localStorage.getItem('sagu_grade_weights');
      return saved ? { ...DEFAULT_GRADE_WEIGHTS, ...JSON.parse(saved) } : DEFAULT_GRADE_WEIGHTS;
    } catch {
      return DEFAULT_GRADE_WEIGHTS;
    }
  });

  const setGradeWeights = (w: GradeWeights) => {
    setGradeWeightsState(w);
    try {
      localStorage.setItem('sagu_grade_weights', JSON.stringify(w));
    } catch {
      // ignore storage errors
    }
  };

  const refreshAll = useCallback(async () => {
    if (!uid) return;
    setLoading(true);
    try {
      const [
        c,
        st,
        sub,
        cp,
        tp,
        atp,
        prota,
        promes,
        sil,
        mod,
        lkpd,
        qb,
        ass,
        res,
        gr,
        att,
        jur,
        rdesc,
        rcard,
        sup,
        tpl,
        docs,
      ] = await Promise.all([
        listOwnedCollection<ClassRoom>('classes', uid),
        listOwnedCollection<Student>('students', uid),
        listOwnedCollection<Subject>('subjects', uid),
        listOwnedCollection<LearningOutcome>('learningOutcomes', uid),
        listOwnedCollection<LearningObjective>('learningObjectives', uid),
        listOwnedCollection<LearningSequence>('learningSequences', uid),
        listOwnedCollection<AnnualProgram>('annualPrograms', uid),
        listOwnedCollection<SemesterProgram>('semesterPrograms', uid),
        listOwnedCollection<Syllabus>('syllabi', uid),
        listOwnedCollection<TeachingModule>('teachingModules', uid),
        listOwnedCollection<Worksheet>('worksheets', uid),
        listOwnedCollection<QuestionBankItem>('questionBanks', uid),
        listOwnedCollection<Assessment>('assessments', uid),
        listOwnedCollection<AssessmentResult>('assessmentResults', uid),
        listOwnedCollection<GradeRecord>('grades', uid),
        listOwnedCollection<AttendanceRecord>('attendances', uid),
        listOwnedCollection<TeachingJournal>('teachingJournals', uid),
        listOwnedCollection<ReportDescription>('reportDescriptions', uid),
        listOwnedCollection<ReportCard>('reportCards', uid),
        listOwnedCollection<SupervisionDocument>('supervisionDocuments', uid),
        listOwnedCollection<ClassTemplate>('classTemplates', uid),
        listOwnedCollection<GeneratedDocument>('generatedDocuments', uid, 50),
      ]);

      setClasses(c);
      setStudents(st);
      setSubjects(sub);
      setLearningOutcomes(cp);
      setLearningObjectives(tp);
      setLearningSequences(atp);
      setAnnualPrograms(prota);
      setSemesterPrograms(promes);
      setSyllabi(sil);
      setTeachingModules(mod);
      setWorksheets(lkpd);
      setQuestionBanks(qb);
      setAssessments(ass);
      setAssessmentResults(res);
      setGrades(gr);
      setAttendances(att);
      setTeachingJournals(jur);
      setReportDescriptions(rdesc);
      setReportCards(rcard);
      setSupervisionDocuments(sup);
      setClassTemplates(tpl);
      setRecentDocuments(docs);

      try {
        const sysSnap = await getDoc(doc(db, 'systemSettings', 'global'));
        if (sysSnap.exists()) {
          const sData = sysSnap.data() as SystemSetting;
          setSystemSettings(sData);
        }
      } catch {
        // systemSettings optional if not created yet
      }
    } finally {
      setLoading(false);
    }
  }, [uid]);

  useEffect(() => {
    if (uid && isVerified) {
      refreshAll();
    }
  }, [uid, isVerified, refreshAll]);

  const applyLocalMutation = (
    colName: string,
    op: 'create' | 'update' | 'delete',
    item: Record<string, unknown>,
  ) => {
    const updater = <T extends { id: string }>(
      setter: React.Dispatch<React.SetStateAction<T[]>>,
    ) => {
      if (op === 'create') {
        setter((prev) => [item as T, ...prev]);
      } else if (op === 'update') {
        setter((prev) =>
          prev.map((row) => (row.id === item.id ? ({ ...row, ...item } as T) : row)),
        );
      } else {
        setter((prev) => prev.filter((row) => row.id !== item.id));
      }
    };

    switch (colName) {
      case 'classes': updater(setClasses); break;
      case 'students': updater(setStudents); break;
      case 'subjects': updater(setSubjects); break;
      case 'learningOutcomes': updater(setLearningOutcomes); break;
      case 'learningObjectives': updater(setLearningObjectives); break;
      case 'learningSequences': updater(setLearningSequences); break;
      case 'annualPrograms': updater(setAnnualPrograms); break;
      case 'semesterPrograms': updater(setSemesterPrograms); break;
      case 'syllabi': updater(setSyllabi); break;
      case 'teachingModules': updater(setTeachingModules); break;
      case 'worksheets': updater(setWorksheets); break;
      case 'questionBanks': updater(setQuestionBanks); break;
      case 'assessments': updater(setAssessments); break;
      case 'assessmentResults': updater(setAssessmentResults); break;
      case 'grades': updater(setGrades); break;
      case 'attendances': updater(setAttendances); break;
      case 'teachingJournals': updater(setTeachingJournals); break;
      case 'reportDescriptions': updater(setReportDescriptions); break;
      case 'reportCards': updater(setReportCards); break;
      case 'supervisionDocuments': updater(setSupervisionDocuments); break;
      case 'classTemplates': updater(setClassTemplates); break;
      case 'generatedDocuments': updater(setRecentDocuments); break;
      default: break;
    }
  };

  const createRecord = async <T extends Record<string, unknown>>(
    collectionName: string,
    prefix: string,
    payload: T,
    activityMeta?: { docType: string; title: string; module: string },
  ) => {
    const id = makeId(prefix);
    const created = await createOwnedDocument(collectionName, id, payload);
    applyLocalMutation(collectionName, 'create', created);
    if (activityMeta) {
      await logActivityDocument(
        activityMeta.docType,
        activityMeta.title,
        'Tersimpan',
        activityMeta.module,
      );
      setRecentDocuments((prev) => [
        {
          id: makeId('act'),
          ownerId: uid || '',
          docType: activityMeta.docType,
          title: activityMeta.title,
          format: 'Tersimpan',
          relatedModule: activityMeta.module,
          createdAt: new Date().toISOString(),
        },
        ...prev.slice(0, 29),
      ]);
    }
    return created;
  };

  const updateRecord = async <T extends Record<string, unknown>>(
    collectionName: string,
    id: string,
    payload: T,
  ) => {
    await updateOwnedDocument(collectionName, id, payload);
    applyLocalMutation(collectionName, 'update', { ...payload, id });
  };

  const deleteRecord = async (collectionName: string, id: string) => {
    await deleteOwnedDocument(collectionName, id);
    applyLocalMutation(collectionName, 'delete', { id });
  };

  const saveSystemSettings = async (settings: SystemSetting) => {
    if (!uid) return;
    await setDoc(doc(db, 'systemSettings', 'global'), {
      ...settings,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
    setSystemSettings(settings);
  };

  const completionMetrics = useMemo(() => {
    const checks = [
      { label: 'Data Kelas & Peserta Didik', ok: classes.length > 0 && students.length > 0, menu: 'data-kelas' },
      { label: 'Capaian & Tujuan Pembelajaran (CP/TP)', ok: learningOutcomes.length > 0 && learningObjectives.length > 0, menu: 'cp-tp' },
      { label: 'Alur Tujuan Pembelajaran (ATP)', ok: learningSequences.length > 0, menu: 'atp' },
      { label: 'Program Tahunan (Prota)', ok: annualPrograms.length > 0, menu: 'prota' },
      { label: 'Program Semester (Promes)', ok: semesterPrograms.length > 0, menu: 'promes' },
      { label: 'Silabus Pembelajaran', ok: syllabi.length > 0, menu: 'silabus' },
      { label: 'Modul Ajar / RPP', ok: teachingModules.length > 0, menu: 'modul-ajar' },
      { label: 'Lembar Kerja Peserta Didik (LKPD)', ok: worksheets.length > 0, menu: 'lkpd' },
      { label: 'Bank Soal & Asesmen', ok: questionBanks.length > 0 || assessments.length > 0, menu: 'soal-kuis' },
      { label: 'Daftar Nilai Peserta Didik', ok: grades.length > 0, menu: 'daftar-nilai' },
      { label: 'Presensi Peserta Didik', ok: attendances.length > 0, menu: 'presensi' },
      { label: 'Jurnal Mengajar', ok: teachingJournals.length > 0, menu: 'jurnal-mengajar' },
      { label: 'Deskripsi & Rekap Rapor', ok: reportDescriptions.length > 0 || reportCards.length > 0, menu: 'deskripsi-rapor' },
      { label: 'Paket Siap Supervisi', ok: supervisionDocuments.length > 0, menu: 'paket-supervisi' },
    ];
    const completedCount = checks.filter((c) => c.ok).length;
    const percentage = Math.round((completedCount / checks.length) * 100);
    const missingItems = checks.filter((c) => !c.ok).map(({ label, menu }) => ({ label, menu }));
    return { percentage, completedCount, totalChecklist: checks.length, missingItems };
  }, [
    classes, students, learningOutcomes, learningObjectives, learningSequences,
    annualPrograms, semesterPrograms, syllabi, teachingModules, worksheets,
    questionBanks, assessments, grades, attendances, teachingJournals,
    reportDescriptions, reportCards, supervisionDocuments,
  ]);

  const exportFullBackup = () => ({
    exportedAt: new Date().toISOString(),
    app: 'SAGU',
    profile,
    classes,
    students,
    subjects,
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
    assessmentResults,
    grades,
    attendances,
    teachingJournals,
    reportDescriptions,
    reportCards,
    supervisionDocuments,
    classTemplates,
  });

  const restoreFromBackup = async (backup: Record<string, unknown>) => {
    if (!uid) return 0;
    const collectionsToRestore: Array<[string, string]> = [
      ['classes', 'cls'],
      ['students', 'std'],
      ['subjects', 'sub'],
      ['learningOutcomes', 'cp'],
      ['learningObjectives', 'tp'],
      ['learningSequences', 'atp'],
      ['annualPrograms', 'prota'],
      ['semesterPrograms', 'promes'],
      ['syllabi', 'sil'],
      ['teachingModules', 'mod'],
      ['worksheets', 'lkpd'],
      ['questionBanks', 'qb'],
      ['assessments', 'ass'],
      ['grades', 'grd'],
      ['attendances', 'att'],
      ['teachingJournals', 'jur'],
      ['reportDescriptions', 'rdesc'],
      ['reportCards', 'rcard'],
      ['supervisionDocuments', 'sup'],
      ['classTemplates', 'tpl'],
    ];

    let count = 0;
    for (const [col, prefix] of collectionsToRestore) {
      const list = backup[col];
      if (Array.isArray(list)) {
        for (const item of list.slice(0, 50)) {
          if (item && typeof item === 'object') {
            const copy = { ...(item as Record<string, unknown>) };
            delete copy.id;
            delete copy.ownerId;
            delete copy.createdAt;
            delete copy.updatedAt;
            await createOwnedDocument(col, makeId(prefix), copy);
            count++;
          }
        }
      }
    }
    await refreshAll();
    return count;
  };

  const seedInitialSampleData = async () => {
    if (!uid) return;
    const year = profile?.activeAcademicYear || '2026/2027';
    const sem = profile?.activeSemester || 'Ganjil';
    const subj = profile?.subjectsTaught || 'Ilmu Pengetahuan Alam';

    const cls = await createRecord('classes', 'cls', {
      name: 'VII-A',
      gradeLevel: 'VII',
      phase: 'D',
      academicYear: year,
      semester: sem,
      homeroomTeacher: profile?.displayName || 'Guru SAGU',
    });

    await createRecord('subjects', 'sub', {
      code: 'IPA-7',
      name: subj,
      educationLevel: profile?.educationLevel || 'SMP',
      phase: 'D',
      gradeLevel: 'VII',
      hoursPerWeek: 4,
    });

    const sampleStudents = [
      { nisn: '0123456001', nis: '202601', fullName: 'Aulia Putri Ramadhani', gender: 'P' as const, parentName: 'Budi Santoso' },
      { nisn: '0123456002', nis: '202602', fullName: 'Bagas Pratama Putra', gender: 'L' as const, parentName: 'Hendra Wijaya' },
      { nisn: '0123456003', nis: '202603', fullName: 'Citra Dewi Lestari', gender: 'P' as const, parentName: 'Siti Aminah' },
      { nisn: '0123456004', nis: '202604', fullName: 'Dimas Aditya Saputra', gender: 'L' as const, parentName: 'Agus Setiawan' },
    ];

    const createdStudents: Array<Student> = [];
    for (const s of sampleStudents) {
      const st = await createRecord('students', 'std', {
        classId: cls.id,
        className: cls.name,
        nisn: s.nisn,
        nis: s.nis,
        fullName: s.fullName,
        gender: s.gender,
        birthPlace: 'Jakarta',
        birthDate: '2013-05-14',
        address: 'Jl. Merdeka No. 12',
        phone: '081234567890',
        parentName: s.parentName,
        parentPhone: '081298765432',
        status: 'aktif',
      });
      createdStudents.push(st as Student);
    }

    const cp = await createRecord('learningOutcomes', 'cp', {
      subjectName: subj,
      phase: 'D',
      gradeLevel: 'VII',
      semester: sem,
      element: 'Pemahaman Sains - Energi dan Perubahannya',
      description: 'Peserta didik mampu memahami konsep energi, perubahan bentuk energi, serta penerapannya dalam kehidupan sehari-hari melalui penyelidikan ilmiah.',
      curriculum: 'Kurikulum Merdeka',
    });

    const tp1 = await createRecord('learningObjectives', 'tp', {
      outcomeId: cp.id,
      subjectName: subj,
      phase: 'D',
      gradeLevel: 'VII',
      semester: sem,
      code: 'TP-7.1',
      description: 'Mengidentifikasi berbagai bentuk energi dan perubahannya dalam kehidupan sehari-hari.',
      coreMaterial: 'Bentuk dan Perubahan Energi',
      hoursAllocation: 4,
    });

    const tp2 = await createRecord('learningObjectives', 'tp', {
      outcomeId: cp.id,
      subjectName: subj,
      phase: 'D',
      gradeLevel: 'VII',
      semester: sem,
      code: 'TP-7.2',
      description: 'Menjelaskan hubungan antarbentuk energi melalui kegiatan pengamatan dan percobaan sederhana.',
      coreMaterial: 'Transformasi Energi',
      hoursAllocation: 6,
    });

    await createRecord('learningSequences', 'atp', {
      title: `ATP ${subj} Kelas VII`,
      subjectName: subj,
      phase: 'D',
      gradeLevel: 'VII',
      semester: sem,
      totalHours: 10,
      items: [
        { order: 1, cpText: cp.description, tpCode: tp1.code, tpText: tp1.description, material: 'Bentuk dan Perubahan Energi', hoursAllocation: 4, semester: sem },
        { order: 2, cpText: cp.description, tpCode: tp2.code, tpText: tp2.description, material: 'Transformasi Energi', hoursAllocation: 6, semester: sem },
      ],
    });

    await createRecord('grades', 'grd', {
      studentId: createdStudents[0].id,
      studentName: createdStudents[0].fullName,
      classId: cls.id,
      className: cls.name,
      subjectName: subj,
      semester: sem,
      academicYear: year,
      taskScore: 88,
      quizScore: 85,
      practiceScore: 90,
      projectScore: 86,
      formativeScore: 87,
      summativeScore: 85,
      stsScore: 84,
      sasScore: 86,
      finalScore: 86.5,
      kktp: 75,
      achieved: true,
    });

    await logActivityDocument('Inisiasi Data', 'Contoh Data Awal SAGU VII-A', 'Sistem', 'Dashboard');
    await refreshAll();
  };

  return (
    <SaguDataContext.Provider
      value={{
        loading,
        classes,
        students,
        subjects,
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
        assessmentResults,
        grades,
        attendances,
        teachingJournals,
        reportDescriptions,
        reportCards,
        supervisionDocuments,
        classTemplates,
        recentDocuments,
        systemSettings,
        gradeWeights,
        setGradeWeights,
        completionMetrics,
        refreshAll,
        createRecord,
        updateRecord,
        deleteRecord,
        saveSystemSettings,
        exportFullBackup,
        restoreFromBackup,
        seedInitialSampleData,
      }}
    >
      {children}
    </SaguDataContext.Provider>
  );
};

export function useSaguData() {
  const ctx = useContext(SaguDataContext);
  if (!ctx) throw new Error('useSaguData must be used inside SaguDataProvider');
  return ctx;
}
