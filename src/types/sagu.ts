export type UserRole = 'guru' | 'admin';

export type MenuId =
  | 'dashboard'
  | 'data-kelas'
  | 'cp-tp'
  | 'atp'
  | 'prota'
  | 'promes'
  | 'silabus'
  | 'modul-ajar'
  | 'lkpd'
  | 'soal-kuis'
  | 'asesmen-sumatif'
  | 'sts-sas'
  | 'daftar-nilai'
  | 'presensi'
  | 'jurnal-mengajar'
  | 'deskripsi-rapor'
  | 'rekap-rapor'
  | 'paket-supervisi'
  | 'template-kelas'
  | 'ai-assistant'
  | 'profil-pengembang'
  | 'pengaturan';

export interface UserProfile {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  nip?: string;
  nuptk?: string;
  rank?: string;
  position?: string;
  schoolId?: string;
  schoolName?: string;
  npsn?: string;
  schoolAddress?: string;
  educationLevel?: string;
  gradesTaught?: string;
  subjectsTaught?: string;
  activeAcademicYear?: string;
  activeSemester?: string;
  activeCurriculum?: string;
  headmasterName?: string;
  headmasterNip?: string;
  city?: string;
  photoUrl?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClassRoom {
  id: string;
  ownerId: string;
  name: string;
  gradeLevel: string;
  phase?: string;
  academicYear?: string;
  semester?: string;
  homeroomTeacher?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Student {
  id: string;
  ownerId: string;
  classId: string;
  className?: string;
  nisn?: string;
  nis?: string;
  fullName: string;
  gender: 'L' | 'P';
  birthPlace?: string;
  birthDate?: string;
  address?: string;
  phone?: string;
  parentName?: string;
  parentPhone?: string;
  photoUrl?: string;
  status?: 'aktif' | 'mutasi' | 'lulus';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Subject {
  id: string;
  ownerId: string;
  code?: string;
  name: string;
  educationLevel?: string;
  phase?: string;
  gradeLevel?: string;
  hoursPerWeek?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LearningOutcome {
  id: string;
  ownerId: string;
  subjectName: string;
  phase: string;
  gradeLevel?: string;
  semester?: string;
  element: string;
  description: string;
  curriculum?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LearningObjective {
  id: string;
  ownerId: string;
  outcomeId?: string;
  subjectName: string;
  phase?: string;
  gradeLevel?: string;
  semester?: string;
  code: string;
  description: string;
  coreMaterial?: string;
  hoursAllocation?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AtpItem {
  order: number;
  cpText: string;
  tpCode: string;
  tpText: string;
  material: string;
  hoursAllocation: number;
  semester: string;
}

export interface LearningSequence {
  id: string;
  ownerId: string;
  title: string;
  subjectName: string;
  phase?: string;
  gradeLevel?: string;
  semester?: string;
  items: AtpItem[];
  totalHours?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProtaItem {
  order: number;
  tpText: string;
  coreMaterial: string;
  semester: string;
  hoursAllocation: number;
  notes: string;
}

export interface AnnualProgram {
  id: string;
  ownerId: string;
  title: string;
  subjectName: string;
  gradeLevel?: string;
  academicYear?: string;
  effectiveWeeks?: number;
  hoursPerWeek?: number;
  items: ProtaItem[];
  totalHours?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PromesItem {
  month: string;
  week: string;
  tpText: string;
  material: string;
  hoursAllocation: number;
  notes: string;
}

export interface SemesterProgram {
  id: string;
  ownerId: string;
  title: string;
  subjectName: string;
  gradeLevel?: string;
  academicYear?: string;
  semester: string;
  effectiveWeeks?: number;
  items: PromesItem[];
  assessmentNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SyllabusItem {
  cp: string;
  tp: string;
  material: string;
  activities: string;
  assessment: string;
  hoursAllocation: string;
  resources: string;
}

export interface Syllabus {
  id: string;
  ownerId: string;
  title: string;
  schoolName?: string;
  subjectName: string;
  phase?: string;
  gradeLevel?: string;
  semester?: string;
  items: SyllabusItem[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeachingModule {
  id: string;
  ownerId: string;
  formatType: 'Modul Ajar' | 'RPP';
  title: string;
  subjectName: string;
  phase?: string;
  gradeLevel?: string;
  semester?: string;
  academicYear?: string;
  duration?: string;
  learningModel?: string;
  learningMethods?: string;
  targetStudents?: string;
  initialCompetency?: string;
  profileDimensions?: string;
  facilities?: string;
  meaningfulUnderstanding?: string;
  triggerQuestions?: string;
  learningObjectivesText?: string;
  introActivity?: string;
  coreActivity?: string;
  closingActivity?: string;
  diagnosticAssessment?: string;
  formativeAssessment?: string;
  summativeAssessment?: string;
  enrichment?: string;
  remedial?: string;
  teacherReflection?: string;
  studentReflection?: string;
  materialsAttachment?: string;
  assessmentInstrument?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Worksheet {
  id: string;
  ownerId: string;
  moduleId?: string;
  title: string;
  subjectName: string;
  gradeLevel?: string;
  semester?: string;
  activityGoal?: string;
  instructions?: string;
  briefMaterial?: string;
  imageNote?: string;
  observationHeaders?: string[];
  observationRows?: number;
  questions?: string[];
  individualActivity?: string;
  groupActivity?: string;
  reflectionPrompt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type QuestionType = 'PG' | 'PG_KOMPLEKS' | 'BENAR_SALAH' | 'MENJODOHKAN' | 'ISIAN' | 'URAIAN';
export type AssessmentCategory = 'harian' | 'kuis' | 'sumatif' | 'sts' | 'sas';

export interface QuestionBankItem {
  id: string;
  ownerId: string;
  subjectName: string;
  gradeLevel?: string;
  semester?: string;
  category?: AssessmentCategory;
  cognitiveLevel?: string;
  difficulty?: 'Mudah' | 'Sedang' | 'Sulit';
  questionType: QuestionType;
  indicator?: string;
  questionText: string;
  options?: string[];
  correctAnswer?: string;
  scoreWeight?: number;
  rubric?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Assessment {
  id: string;
  ownerId: string;
  assessmentType: AssessmentCategory;
  title: string;
  subjectName: string;
  gradeLevel?: string;
  semester?: string;
  durationMinutes?: number;
  passingGrade?: number;
  questionIds: string[];
  blueprintNotes?: string;
  scoringGuide?: string;
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  isPublishedQuiz?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AssessmentResult {
  id: string;
  ownerId: string;
  assessmentId: string;
  assessmentTitle?: string;
  assessmentType?: string;
  studentId?: string;
  studentName: string;
  classId?: string;
  score: number;
  maxScore: number;
  percentage?: number;
  passed?: boolean;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GradeWeights {
  task: number;
  quiz: number;
  practice: number;
  project: number;
  formative: number;
  summative: number;
  sts: number;
  sas: number;
}

export interface GradeRecord {
  id: string;
  ownerId: string;
  studentId: string;
  studentName: string;
  classId: string;
  className?: string;
  subjectName: string;
  semester?: string;
  academicYear?: string;
  taskScore?: number;
  quizScore?: number;
  practiceScore?: number;
  projectScore?: number;
  formativeScore?: number;
  summativeScore?: number;
  stsScore?: number;
  sasScore?: number;
  finalScore: number;
  kktp?: number;
  achieved?: boolean;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AttendanceStatus = 'H' | 'S' | 'I' | 'A';

export interface AttendanceStudentEntry {
  studentId: string;
  studentName: string;
  status: AttendanceStatus;
  note?: string;
}

export interface AttendanceRecord {
  id: string;
  ownerId: string;
  date: string;
  classId: string;
  className?: string;
  subjectName?: string;
  records: AttendanceStudentEntry[];
  summaryPresent?: number;
  summarySick?: number;
  summaryPermit?: number;
  summaryAbsent?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeachingJournal {
  id: string;
  ownerId: string;
  date: string;
  classId: string;
  className?: string;
  subjectName: string;
  semester?: string;
  academicYear?: string;
  material: string;
  learningObjective?: string;
  activities?: string;
  method?: string;
  presentCount?: number;
  totalStudents?: number;
  notes?: string;
  obstacles?: string;
  followUp?: string;
  reflection?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReportDescription {
  id: string;
  ownerId: string;
  studentId: string;
  studentName: string;
  classId?: string;
  className?: string;
  subjectName: string;
  semester?: string;
  academicYear?: string;
  finalScore?: number;
  masteredCompetencies?: string;
  improvementCompetencies?: string;
  descriptionText: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReportCardSubjectGrade {
  subjectName: string;
  finalScore: number;
  description: string;
}

export interface ReportCard {
  id: string;
  ownerId: string;
  studentId: string;
  studentName: string;
  nisn?: string;
  classId: string;
  className?: string;
  semester?: string;
  academicYear?: string;
  subjectGrades: ReportCardSubjectGrade[];
  sickDays?: number;
  permitDays?: number;
  absentDays?: number;
  homeroomNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SupervisionDocument {
  id: string;
  ownerId: string;
  title: string;
  academicYear?: string;
  semester?: string;
  supervisorName?: string;
  supervisionDate?: string;
  includedSections: string[];
  reflectionNotes?: string;
  followUpNotes?: string;
  approvalPlace?: string;
  approvalDate?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClassTemplateRow {
  col1: string;
  col2: string;
  col3: string;
  col4: string;
  col5?: string;
}

export interface ClassTemplate {
  id: string;
  ownerId: string;
  templateKey: string;
  title: string;
  classId?: string;
  className?: string;
  academicYear?: string;
  rows: ClassTemplateRow[];
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GeneratedDocument {
  id: string;
  ownerId: string;
  docType: string;
  title: string;
  format?: string;
  relatedModule?: string;
  summary?: string;
  createdAt?: unknown;
}

export interface SystemSetting {
  appName: string;
  defaultCurriculum: string;
  defaultAcademicYear?: string;
  defaultSemester?: string;
  allowRegistration?: boolean;
  gradeWeights?: GradeWeights;
  updatedBy?: string;
  updatedAt?: unknown;
}

export interface PublicQuiz {
  id: string;
  ownerId: string;
  assessmentId: string;
  title: string;
  subjectName?: string;
  gradeLevel?: string;
  durationMinutes?: number;
  questions: Array<{
    id: string;
    questionType: QuestionType;
    questionText: string;
    options: string[];
    scoreWeight: number;
  }>;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PublicQuizSubmission {
  id: string;
  quizId: string;
  ownerId: string;
  studentName: string;
  studentNis?: string;
  className?: string;
  answers: Array<{ questionId: string; answer: string }>;
  createdAt?: unknown;
}

export interface DocumentExportConfig {
  orientation: 'portrait' | 'landscape';
  marginMm: number;
  showKopSekolah: boolean;
  showSignatures: boolean;
  approvalPlace: string;
  approvalDate: string;
}
