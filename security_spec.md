# SAGU Security Specification (Payload-First TDD)

## 1. Data Invariants
1. Seluruh dokumen administrasi guru (`classes`, `students`, `learningOutcomes`, `learningObjectives`, `learningSequences`, `annualPrograms`, `semesterPrograms`, `syllabi`, `teachingModules`, `worksheets`, `questionBanks`, `assessments`, `assessmentResults`, `grades`, `attendances`, `teachingJournals`, `reportDescriptions`, `reportCards`, `supervisionDocuments`, `classTemplates`, `generatedDocuments`) wajib memiliki `ownerId == request.auth.uid` saat dibuat, tidak dapat diubah (`ownerId` immutable), dan hanya dapat dibaca/diubah/dihapus oleh pemiliknya atau Admin terverifikasi.
2. Pengguna biasa (`guru`) tidak dapat menetapkan `role: 'admin'` pada `/users/{userId}` saat registrasi atau memperbarui profilnya sendiri.
3. Seluruh operasi tulis standar mewajibkan `request.auth.token.email_verified == true`.
4. Seluruh timestamp (`createdAt`, `updatedAt`) wajib menggunakan server timestamp (`request.time`).
5. Data PII pengguna (`/users/{userId}`) dan hasil asesmen siswa hanya dapat diakses oleh pemilik akun (`userId == request.auth.uid`) atau Admin.
6. Kuis digital publik (`/publicQuizzes/{quizId}`) tidak boleh menyimpan kunci jawaban, dan kiriman siswa (`/publicQuizSubmissions/{subId}`) wajib memverifikasi keberadaan kuis induk melalui `exists()`.

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Create**: Create `/students/s1` tanpa `request.auth`.
2. **Identity Spoofing**: Create `/classes/c1` dengan `ownerId: "other-uid"` oleh user `uid-1`.
3. **Self-Assigned Admin Role**: Create `/users/uid-1` dengan `role: "admin"` oleh non-admin.
4. **Privilege Escalation Update**: Update `/users/uid-1` mengubah field `role` menjadi `"admin"`.
5. **Shadow / Ghost Field**: Create `/classes/c1` dengan field tambahan `isVerified: true`.
6. **ID Poisoning**: Create `/classes/very_long_invalid_id_with_$spaces` (gagal regex `isValidId`).
7. **Unverified Email Write**: Create `/students/s1` dengan `request.auth.token.email_verified == false`.
8. **Client Timestamp Forgery**: Create `/students/s1` dengan `createdAt` bukan `request.time`.
9. **Cross-Tenant List Scraping**: Query `list` pada `/students` oleh user lain tanpa filter `ownerId == request.auth.uid`.
10. **PII Leak Get**: Get `/users/other-uid` oleh user biasa (`guru`).
11. **OwnerId Mutation**: Update `/grades/g1` mencoba mengubah `ownerId` ke user lain.
12. **Orphan Quiz Submission**: Create `/publicQuizSubmissions/sub1` dengan `quizId` yang tidak ada di `/publicQuizzes`.
