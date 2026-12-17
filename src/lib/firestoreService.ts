import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

export function makeId(prefix = 'sagu'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export async function listOwnedCollection<T extends { id: string }>(
  colName: string,
  ownerId: string,
  maxItems = 200,
): Promise<T[]> {
  try {
    const q = query(
      collection(db, colName),
      where('ownerId', '==', ownerId),
      limit(maxItems),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<T, 'id'>), id: d.id } as T));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colName);
  }
}

export async function listAllCollectionAdmin<T extends { id: string }>(
  colName: string,
  maxItems = 100,
): Promise<T[]> {
  try {
    const q = query(collection(db, colName), limit(maxItems));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<T, 'id'>), id: d.id } as T));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colName);
  }
}

export async function getDocumentById<T>(colName: string, docId: string): Promise<T | null> {
  try {
    const snap = await getDoc(doc(db, colName, docId));
    if (!snap.exists()) return null;
    return { ...(snap.data() as object), id: snap.id } as T;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${colName}/${docId}`);
  }
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      cleaned[k] = v;
    }
  }
  return cleaned;
}

export async function createOwnedDocument<T extends Record<string, unknown>>(
  colName: string,
  id: string,
  payload: T,
): Promise<T & { id: string }> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Pengguna belum masuk.');
  }
  const cleanPayload = stripUndefined({
    ...payload,
    ownerId: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  try {
    await setDoc(doc(db, colName, id), cleanPayload);
    return { ...(payload as T), id, ownerId: uid };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${colName}/${id}`);
  }
}

export async function updateOwnedDocument<T extends Record<string, unknown>>(
  colName: string,
  id: string,
  payload: T,
): Promise<void> {
  const cleanPayload = stripUndefined({
    ...payload,
    updatedAt: serverTimestamp(),
  });
  delete cleanPayload.id;
  delete cleanPayload.createdAt;
  try {
    await updateDoc(doc(db, colName, id), cleanPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${colName}/${id}`);
  }
}

export async function deleteOwnedDocument(colName: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, colName, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${colName}/${id}`);
  }
}

export async function logActivityDocument(
  docType: string,
  title: string,
  format: string,
  relatedModule: string,
  summary?: string,
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const id = makeId('act');
  const payload = stripUndefined({
    ownerId: uid,
    docType: docType.slice(0, 80),
    title: title.slice(0, 250),
    format: format.slice(0, 30),
    relatedModule: relatedModule.slice(0, 80),
    summary: (summary || '').slice(0, 500),
    createdAt: serverTimestamp(),
  });
  try {
    await setDoc(doc(db, 'generatedDocuments', id), payload);
  } catch (error) {
    console.warn('Activity log skipped:', error);
  }
}
