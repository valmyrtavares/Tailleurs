import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  onSnapshot,
  query,
  orderBy,
  limit,
  setDoc,
  updateDoc,
  addDoc,
  deleteDoc,
  writeBatch,
  arrayUnion,
  runTransaction,
} from 'firebase/firestore';
import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';

export const CURRENT_SITE_ID = import.meta.env.VITE_SITE_ID || 'tailleurs';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId
);

export const app = isFirebaseConfigured
  ? getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;

export const db = app ? getFirestore(app) : null;
export const storage = app ? getStorage(app) : null;

function getTasksCollectionRef(siteId = CURRENT_SITE_ID) {
  return collection(db, 'sites', siteId, 'tasks');
}

function getGarmentTypesCollectionRef(siteId = CURRENT_SITE_ID) {
  return collection(db, 'sites', siteId, 'garment_types');
}

function getActivityLogsCollectionRef(siteId = CURRENT_SITE_ID) {
  return collection(db, 'sites', siteId, 'activity_logs');
}

export function subscribeToTasks(onData, onError, siteId = CURRENT_SITE_ID) {
  if (!db) {
    onError?.(new Error('Firebase não configurado.'));
    return () => {};
  }
  const q = query(getTasksCollectionRef(siteId), orderBy('queueOrder', 'asc'));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    (err) => {
      console.error('[Firebase] Erro ao escutar tarefas:', err);
      onError?.(err);
    }
  );
}

export function subscribeToGarmentTypes(onData, onError, siteId = CURRENT_SITE_ID) {
  if (!db) {
    onError?.(new Error('Firebase não configurado.'));
    return () => {};
  }
  const q = query(getGarmentTypesCollectionRef(siteId), orderBy('order', 'asc'));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    (err) => {
      console.error('[Firebase] Erro ao escutar tipos de peças:', err);
      onError?.(err);
    }
  );
}

export function subscribeToActivityLogs(onData, onError, siteId = CURRENT_SITE_ID) {
  if (!db) return () => {};
  const q = query(
    getActivityLogsCollectionRef(siteId),
    orderBy('createdAt', 'desc'),
    limit(150)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    (err) => {
      console.error('[Firebase] Erro ao escutar histórico:', err);
      onError?.(err);
    }
  );
}

/**
 * Gera um número único e imutável (001, 002, 003...) via transação atômica no Firestore,
 * garantindo que o ID do card nunca mude e nunca se repita mesmo após exclusões.
 */
export async function getNextUniqueTaskCode(fallbackMax = 0, siteId = CURRENT_SITE_ID) {
  if (!db) return String(fallbackMax + 1).padStart(3, '0');
  const counterRef = doc(db, 'sites', siteId, 'meta', 'counters');
  const nextNumber = await runTransaction(db, async (tx) => {
    const snap = await tx.get(counterRef);
    const current = snap.exists() ? Number(snap.data().lastTaskNumber) || 0 : 0;
    const next = Math.max(current, fallbackMax) + 1;
    tx.set(
      counterRef,
      { lastTaskNumber: next, updated_at: new Date().toISOString() },
      { merge: true }
    );
    return next;
  });
  return String(nextNumber).padStart(3, '0');
}

export async function logActivityInFirebase(entry, siteId = CURRENT_SITE_ID) {
  if (!db) return;
  try {
    await addDoc(getActivityLogsCollectionRef(siteId), {
      ...entry,
      site_id: siteId,
      createdAt: entry.createdAt || new Date().toISOString(),
    });
  } catch (err) {
    console.warn('[Firebase] Falha ao gravar log de atividade:', err);
  }
}

export async function createTaskInFirebase(taskData, siteId = CURRENT_SITE_ID) {
  if (!db) throw new Error('Firebase não configurado.');
  const now = new Date().toISOString();
  const docRef = await addDoc(getTasksCollectionRef(siteId), {
    ...taskData,
    site_id: siteId,
    created_at: now,
    updated_at: now,
  });
  return docRef.id;
}

export async function updateTaskInFirebase(taskId, updates, siteId = CURRENT_SITE_ID) {
  if (!db) throw new Error('Firebase não configurado.');
  const taskRef = doc(getTasksCollectionRef(siteId), taskId);
  await updateDoc(taskRef, {
    ...updates,
    updated_at: new Date().toISOString(),
  });
  return true;
}

export async function deleteTaskInFirebase(taskId, siteId = CURRENT_SITE_ID) {
  if (!db) throw new Error('Firebase não configurado.');
  const taskRef = doc(getTasksCollectionRef(siteId), taskId);
  await deleteDoc(taskRef);
  return true;
}

export async function appendTaskNoteInFirebase(taskId, noteEntry, siteId = CURRENT_SITE_ID) {
  if (!db) throw new Error('Firebase não configurado.');
  const taskRef = doc(getTasksCollectionRef(siteId), taskId);
  await updateDoc(taskRef, {
    notesList: arrayUnion(noteEntry),
    updated_at: new Date().toISOString(),
  });
  return true;
}

export async function reorderTaskQueueInFirebase(orderedTaskIds, siteId = CURRENT_SITE_ID) {
  if (!db) throw new Error('Firebase não configurado.');
  const batch = writeBatch(db);
  const now = new Date().toISOString();
  orderedTaskIds.forEach((taskId, index) => {
    const taskRef = doc(getTasksCollectionRef(siteId), taskId);
    batch.update(taskRef, { queueOrder: index + 1, updated_at: now });
  });
  await batch.commit();
  return true;
}

export async function reviewTaskPriorityInFirebase(
  taskId,
  { decision, reviewerName, reviewerRole },
  siteId = CURRENT_SITE_ID
) {
  if (!db) throw new Error('Firebase não configurado.');
  const now = new Date().toISOString();
  const taskRef = doc(getTasksCollectionRef(siteId), taskId);
  await updateDoc(taskRef, {
    priorityApproval: {
      status: decision,
      reviewedBy: reviewerName,
      reviewedRole: reviewerRole,
      reviewedAt: now,
    },
    updated_at: now,
  });
  return true;
}

export async function saveTaskToFirebase(task, siteId = CURRENT_SITE_ID) {
  if (!db) throw new Error('Firebase não configurado.');
  const taskRef = doc(getTasksCollectionRef(siteId), task.id);
  await setDoc(
    taskRef,
    { ...task, site_id: siteId, updated_at: new Date().toISOString() },
    { merge: true }
  );
  return true;
}

export async function uploadTaskImageFirebase(file, taskId, siteId = CURRENT_SITE_ID) {
  if (!storage) throw new Error('Firebase Storage não configurado.');
  const fileExt = file.name ? file.name.split('.').pop() : 'jpg';
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${fileExt}`;
  const storagePath = `sites/${siteId}/tasks/${taskId}/${fileName}`;
  const storageRef = ref(storage, storagePath);
  const snapshot = await uploadBytes(storageRef, file, {
    contentType: file.type || 'image/jpeg',
  });
  const url = await getDownloadURL(snapshot.ref);
  return { url, storagePath };
}

export async function deleteTaskImageFirebase(storagePath) {
  if (!storage || !storagePath) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch (err) {
    console.warn('[Storage] Erro ao excluir imagem:', err?.message || err);
  }
}

export async function deleteTaskImagesBatchFirebase(images = []) {
  if (!Array.isArray(images) || images.length === 0) return;
  await Promise.all(
    images
      .filter((img) => img?.storagePath)
      .map((img) => deleteTaskImageFirebase(img.storagePath))
  );
}
