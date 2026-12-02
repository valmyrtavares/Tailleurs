import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  onSnapshot,
  query,
  orderBy,
  setDoc,
  updateDoc,
  addDoc,
} from 'firebase/firestore';
import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';

// Identificador multi-tenant para isolar os dados do Tailleurs no projeto Firebase compartilhado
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

/**
 * Escuta em tempo real todas as tarefas da fila no Firestore.
 */
export function subscribeToTasks(onData, onError, siteId = CURRENT_SITE_ID) {
  if (!db) {
    onError?.(new Error('Firebase não configurado. Verifique as variáveis VITE_FIREBASE_*.'));
    return () => {};
  }

  const q = query(getTasksCollectionRef(siteId), orderBy('queueOrder', 'asc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));
      onData(items);
    },
    (err) => {
      console.error('[Firebase] Erro ao escutar tarefas:', err);
      onError?.(err);
    }
  );
}

/**
 * Escuta em tempo real o catálogo de tipos de peça e seus procedimentos no Firestore.
 */
export function subscribeToGarmentTypes(onData, onError, siteId = CURRENT_SITE_ID) {
  if (!db) {
    onError?.(new Error('Firebase não configurado.'));
    return () => {};
  }

  const q = query(getGarmentTypesCollectionRef(siteId), orderBy('order', 'asc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));
      onData(items);
    },
    (err) => {
      console.error('[Firebase] Erro ao escutar tipos de peças:', err);
      onError?.(err);
    }
  );
}

/**
 * Cria uma nova tarefa na fila do Firestore.
 */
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

/**
 * Atualiza status, horários de fase ou anotações de uma tarefa no Firestore.
 */
export async function updateTaskInFirebase(taskId, updates, siteId = CURRENT_SITE_ID) {
  if (!db) throw new Error('Firebase não configurado.');
  const taskRef = doc(getTasksCollectionRef(siteId), taskId);
  await updateDoc(taskRef, {
    ...updates,
    updated_at: new Date().toISOString(),
  });
  return true;
}

/**
 * Aprova ou recusa um pedido de prioridade (Urgente / Passar na frente).
 * Quando aprovado, opcionalmente reposiciona o queueOrder para a frente da fila de aguardando.
 */
export async function reviewTaskPriorityInFirebase(
  taskId,
  { decision, reviewerName, reviewerRole, newQueueOrder = null },
  siteId = CURRENT_SITE_ID
) {
  if (!db) throw new Error('Firebase não configurado.');
  const now = new Date().toISOString();
  const payload = {
    priorityApproval: {
      status: decision, // 'aprovado' | 'recusado'
      reviewedBy: reviewerName,
      reviewedRole: reviewerRole,
      reviewedAt: now,
    },
    updated_at: now,
  };

  if (decision === 'aprovado' && typeof newQueueOrder === 'number') {
    payload.queueOrder = newQueueOrder;
  }

  const taskRef = doc(getTasksCollectionRef(siteId), taskId);
  await updateDoc(taskRef, payload);
  return true;
}

/**
 * Salva (cria ou sobrescreve) uma tarefa completa no Firestore.
 */
export async function saveTaskToFirebase(task, siteId = CURRENT_SITE_ID) {
  if (!db) throw new Error('Firebase não configurado.');
  const taskRef = doc(getTasksCollectionRef(siteId), task.id);
  await setDoc(
    taskRef,
    {
      ...task,
      site_id: siteId,
      updated_at: new Date().toISOString(),
    },
    { merge: true }
  );
  return true;
}

/**
 * Upload de imagem de referência para uma tarefa (sites/<siteId>/tasks/<taskId>/...).
 */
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

/**
 * Remove imagem do Storage (usado na limpeza quando o pedido for entregue/retirado).
 */
export async function deleteTaskImageFirebase(storagePath) {
  if (!storage || !storagePath) return;
  const storageRef = ref(storage, storagePath);
  await deleteObject(storageRef);
}
