/**
 * Payload-First Security TDD Test Suite for SAGU Firestore Rules.
 * Verifies the "Dirty Dozen" adversarial payloads against firestore.rules invariants.
 */

export interface DirtyDozenCase {
  id: string;
  description: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  { id: 'DD-01', description: 'Unauthenticated student creation', collection: 'students', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 'DD-02', description: 'OwnerId spoofing on class creation', collection: 'classes', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 'DD-03', description: 'Self-assigned admin role on user registration', collection: 'users', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 'DD-04', description: 'Role privilege escalation on user profile update', collection: 'users', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 'DD-05', description: 'Shadow field injection (isVerified: true)', collection: 'classes', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 'DD-06', description: 'Document ID poisoning (>128 chars or invalid chars)', collection: 'classes', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 'DD-07', description: 'Unverified email write attempt', collection: 'students', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 'DD-08', description: 'Client-forged createdAt timestamp', collection: 'students', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 'DD-09', description: 'Cross-tenant list scraping without ownerId constraint', collection: 'students', operation: 'list', expected: 'PERMISSION_DENIED' },
  { id: 'DD-10', description: 'Unauthorized get on another teacher PII profile', collection: 'users', operation: 'get', expected: 'PERMISSION_DENIED' },
  { id: 'DD-11', description: 'Immutable ownerId mutation on grade update', collection: 'grades', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 'DD-12', description: 'Orphaned submission for non-existent quizId', collection: 'publicQuizSubmissions', operation: 'create', expected: 'PERMISSION_DENIED' },
];
