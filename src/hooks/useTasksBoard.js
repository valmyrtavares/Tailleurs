import { useEffect, useState } from 'react';
import {
  PRIORITY_CONFIG,
  canReviewPriority,
} from '../constants/workflow';
import {
  CURRENT_SITE_ID,
  appendTaskNoteInFirebase,
  createTaskInFirebase,
  deleteTaskImagesBatchFirebase,
  isFirebaseConfigured,
  reorderTaskQueueInFirebase,
  reviewTaskPriorityInFirebase,
  subscribeToGarmentTypes,
  subscribeToTasks,
  updateTaskInFirebase,
  uploadTaskImageFirebase,
} from '../services/firebase';
import { compressImageFile } from '../utils/imageCompressor';

export function useTasksBoard(user) {
  const [tasks, setTasks] = useState([]);
  const [garmentTypes, setGarmentTypes] = useState([]);
  const [syncState, setSyncState] = useState(
    isFirebaseConfigured ? 'connecting' : 'error'
  );
  const [syncError, setSyncError] = useState(
    isFirebaseConfigured
      ? null
      : 'Variáveis VITE_FIREBASE_* não configuradas no ambiente.'
  );

  useEffect(() => {
    if (!isFirebaseConfigured || !user) return undefined;

    const unsubTasks = subscribeToTasks(
      (remoteTasks) => {
        setTasks(remoteTasks);
        setSyncState('online');
        setSyncError(null);
      },
      (err) => {
        setSyncState('error');
        setSyncError(
          err?.code === 'permission-denied'
            ? `Permissão negada no Firestore para sites/${CURRENT_SITE_ID}/tasks.`
            : 'Não foi possível conectar ao Firebase Firestore.'
        );
      }
    );

    const unsubGarments = subscribeToGarmentTypes(
      (remoteGarments) => setGarmentTypes(remoteGarments),
      () => {}
    );

    return () => {
      unsubTasks();
      unsubGarments();
    };
  }, [user]);

  async function createTask(formData) {
    const sorted = [...tasks].sort(
      (a, b) => (a.queueOrder ?? 0) - (b.queueOrder ?? 0)
    );
    const nextQueueOrder = sorted.length + 1;
    const maxCodeNum = tasks.reduce(
      (max, t) => Math.max(max, parseInt(t.code, 10) || 0),
      0
    );
    const nextCode = String(maxCodeNum + 1).padStart(3, '0');
    const now = new Date().toISOString();
    const requiresApproval = Boolean(
      PRIORITY_CONFIG[formData.priority]?.requiresApproval
    );

    const cleanNote = (formData.notes || '').trim().slice(0, 50);
    const notesList = cleanNote
      ? [
          {
            id: `note-${Date.now()}`,
            text: cleanNote,
            authorName: user.name,
            authorRole: user.role,
            createdAt: now,
          },
        ]
      : [];

    const taskId = await createTaskInFirebase({
      code: nextCode,
      queueOrder: nextQueueOrder,
      garmentTypeId: formData.garmentTypeId,
      garmentTypeName: formData.garmentTypeName,
      procedures: formData.procedures,
      procedureName: formData.procedures[0]?.name || 'Ajuste',
      durationMinutes: formData.durationMinutes,
      requester: user.name,
      requesterId: user.uid,
      tailor: 'A definir',
      status: 'aguardando',
      notes: cleanNote,
      notesList,
      priority: formData.priority,
      dueDate: formData.dueDate,
      priorityApproval: {
        status: requiresApproval ? 'pendente' : 'nao_aplicavel',
        reviewedBy: null,
        reviewedRole: null,
        reviewedAt: null,
      },
      images: [],
      timestamps: {
        aguardando: now,
        em_execucao: null,
        pronto: null,
        retirado: null,
      },
    });

    // Upload de imagens comprimidas no Storage (se houver)
    if (Array.isArray(formData.imageFiles) && formData.imageFiles.length > 0) {
      const uploadedImages = [];
      for (const rawFile of formData.imageFiles) {
        const compressed = await compressImageFile(rawFile);
        const uploaded = await uploadTaskImageFirebase(compressed, taskId);
        uploadedImages.push(uploaded);
      }
      await updateTaskInFirebase(taskId, { images: uploadedImages });
    }
  }

  async function updateStatus(taskId, newStatus) {
    if (!canReviewPriority(user?.role)) return;
    const current = tasks.find((t) => t.id === taskId);
    if (!current || current.status === newStatus) return;

    const updatedTimestamps = {
      ...(current.timestamps || {}),
      [newStatus]: new Date().toISOString(),
    };

    const updates = {
      status: newStatus,
      timestamps: updatedTimestamps,
    };

    // Limpa imagens do Firebase Storage automaticamente ao marcar como Retirado
    if (newStatus === 'retirado' && Array.isArray(current.images) && current.images.length > 0) {
      await deleteTaskImagesBatchFirebase(current.images);
      updates.images = [];
    }

    try {
      await updateTaskInFirebase(taskId, updates);
    } catch (err) {
      console.error('[Tailleurs] Falha ao atualizar status:', err);
      setSyncError('Erro ao salvar alteração de status no Firebase.');
    }
  }

  async function addNote(taskId, text) {
    const clean = (text || '').trim().slice(0, 50);
    if (!clean) return;

    const noteEntry = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: clean,
      authorName: user.name,
      authorRole: user.role,
      createdAt: new Date().toISOString(),
    };

    try {
      await appendTaskNoteInFirebase(taskId, noteEntry);
    } catch (err) {
      console.error('[Tailleurs] Falha ao adicionar anotação:', err);
      setSyncError('Erro ao salvar anotação no Firebase.');
    }
  }

  async function moveTaskToPosition(taskId, targetPosition) {
    if (!canReviewPriority(user?.role)) return;
    const sorted = [...tasks].sort(
      (a, b) => (a.queueOrder ?? 0) - (b.queueOrder ?? 0)
    );
    const currentIndex = sorted.findIndex((t) => t.id === taskId);
    if (currentIndex === -1) return;

    const clampedIndex = Math.max(0, Math.min(sorted.length - 1, targetPosition - 1));
    if (clampedIndex === currentIndex) return;

    const reordered = [...sorted];
    const [moved] = reordered.splice(currentIndex, 1);
    reordered.splice(clampedIndex, 0, moved);

    try {
      await reorderTaskQueueInFirebase(reordered.map((t) => t.id));
    } catch (err) {
      console.error('[Tailleurs] Falha ao reordenar fila:', err);
      setSyncError('Erro ao reordenar fila no Firebase.');
    }
  }

  async function reviewPriority(taskId, decision) {
    if (!canReviewPriority(user?.role)) return;

    try {
      await reviewTaskPriorityInFirebase(taskId, {
        decision,
        reviewerName: user.name,
        reviewerRole: user.role,
      });

      if (decision === 'aprovado') {
        const sorted = [...tasks].sort(
          (a, b) => (a.queueOrder ?? 0) - (b.queueOrder ?? 0)
        );
        const firstWaitingIdx = sorted.findIndex(
          (t) => t.status === 'aguardando' && t.id !== taskId
        );
        if (firstWaitingIdx !== -1) {
          await moveTaskToPosition(taskId, firstWaitingIdx + 1);
        }
      }
    } catch (err) {
      console.error('[Tailleurs] Falha ao avaliar prioridade:', err);
      setSyncError('Erro ao salvar avaliação de prioridade no Firebase.');
    }
  }

  return {
    tasks,
    garmentTypes,
    syncState,
    syncError,
    createTask,
    updateStatus,
    addNote,
    moveTaskToPosition,
    reviewPriority,
  };
}
