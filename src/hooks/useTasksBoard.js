import { useEffect, useState } from 'react';
import {
  PRIORITY_CONFIG,
  STATUS_CONFIG,
  canReviewPriority,
} from '../constants/workflow';
import {
  CURRENT_SITE_ID,
  appendTaskNoteInFirebase,
  createTaskInFirebase,
  deleteTaskImagesBatchFirebase,
  deleteTaskInFirebase,
  getNextUniqueTaskCode,
  isFirebaseConfigured,
  logActivityInFirebase,
  reorderTaskQueueInFirebase,
  reviewTaskPriorityInFirebase,
  subscribeToActivityLogs,
  subscribeToGarmentTypes,
  subscribeToTasks,
  updateTaskInFirebase,
  uploadTaskImageFirebase,
} from '../services/firebase';
import { compressImageFile } from '../utils/imageCompressor';
import { subscribeToGarmentColors } from '../services/adminFirebase';

export function useTasksBoard(user) {
  const [tasks, setTasks] = useState([]);
  const [garmentTypes, setGarmentTypes] = useState([]);
  const [garmentColors, setGarmentColors] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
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

    const unsubColors = subscribeToGarmentColors(
      (remoteColors) => setGarmentColors(remoteColors),
      () => {}
    );

    const unsubLogs = subscribeToActivityLogs(
      (remoteLogs) => setActivityLogs(remoteLogs),
      () => {}
    );

    return () => {
      unsubTasks();
      unsubGarments();
      unsubColors();
      unsubLogs();
    };
  }, [user]);

  function recordLog({ type, task, summary }) {
    return logActivityInFirebase({
      type,
      taskId: task?.id || null,
      taskCode: task?.code || null,
      taskTitle: task?.garmentTypeName || task?.procedureName || 'Tarefa',
      summary,
      actorName: user?.name || 'Usuário',
      actorRole: user?.role || 'vendedor',
    });
  }

  async function createTask(formData) {
    const sorted = [...tasks].sort(
      (a, b) => (a.queueOrder ?? 0) - (b.queueOrder ?? 0)
    );
    const nextQueueOrder = sorted.length + 1;
    const customCode = (formData.customCode || '').trim();
    if (customCode) {
      const duplicate = tasks.some(
        (t) => String(t.code || '').toLowerCase() === customCode.toLowerCase()
      );
      if (duplicate) {
        throw new Error(`Já existe um pedido com o ID "${customCode}". Escolha outro ID.`);
      }
    }

    const maxCodeNum = tasks.reduce(
      (max, t) => Math.max(max, parseInt(t.code, 10) || 0),
      0
    );
    const uniqueCode = customCode || (await getNextUniqueTaskCode(maxCodeNum));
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

    const taskPayload = {
      code: uniqueCode,
      queueOrder: nextQueueOrder,
      items: formData.items || [],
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
      rejectionReason: null,
      rejectedBy: null,
      images: [],
      timestamps: {
        aguardando: now,
        em_execucao: null,
        pronto: null,
        retirado: null,
        recusado: null,
      },
    };

    const taskId = await createTaskInFirebase(taskPayload);

    if (Array.isArray(formData.imageFiles) && formData.imageFiles.length > 0) {
      const uploadedImages = [];
      for (const rawFile of formData.imageFiles) {
        const compressed = await compressImageFile(rawFile);
        const uploaded = await uploadTaskImageFirebase(compressed, taskId);
        uploadedImages.push(uploaded);
      }
      await updateTaskInFirebase(taskId, { images: uploadedImages });
    }

    const itemsSummary = Array.isArray(formData.items) && formData.items.length > 0
      ? formData.items
          .map((it) => `${it.garmentTypeName} (${(it.procedures || []).map((p) => p.name).join(', ')})`)
          .join(' | ')
      : formData.procedures.map((p) => p.name).join(', ');
    await recordLog({
      type: 'criado',
      task: { id: taskId, ...taskPayload },
      summary: `Nova tarefa adicionada na fila (#${nextQueueOrder}): ${itemsSummary}.`,
    });
  }

  async function updateStatus(taskId, newStatus, extra = {}) {
    if (!canReviewPriority(user?.role)) return;
    const current = tasks.find((t) => t.id === taskId);
    if (!current) return;
    if (current.status === newStatus && newStatus !== 'recusado') return;

    const now = new Date().toISOString();
    const updatedTimestamps = {
      ...(current.timestamps || {}),
      [newStatus]: now,
    };

    const updates = {
      status: newStatus,
      timestamps: updatedTimestamps,
    };

    if (newStatus === 'recusado') {
      const reason = (extra.rejectionReason || '').trim();
      if (!reason) return;
      updates.rejectionReason = reason;
      updates.rejectedBy = user.name;
    } else if (current.status === 'recusado') {
      updates.rejectionReason = null;
      updates.rejectedBy = null;
    }

    if (
      newStatus === 'retirado' &&
      Array.isArray(current.images) &&
      current.images.length > 0
    ) {
      await deleteTaskImagesBatchFirebase(current.images);
      updates.images = [];
    }

    try {
      await updateTaskInFirebase(taskId, updates);
      if (newStatus === 'recusado') {
        await recordLog({
          type: 'recusado',
          task: current,
          summary: `Tarefa recusada. Justificativa: "${updates.rejectionReason}".`,
        });
      } else {
        const fromLabel = STATUS_CONFIG[current.status]?.label || current.status;
        const toLabel = STATUS_CONFIG[newStatus]?.label || newStatus;
        await recordLog({
          type: 'status',
          task: current,
          summary: `Status alterado de ${fromLabel} para ${toLabel}.`,
        });
      }
    } catch (err) {
      console.error('[Tailleurs] Falha ao atualizar status:', err);
      setSyncError('Erro ao salvar alteração de status no Firebase.');
    }
  }

  async function editTask(taskId, updates) {
    if (!canReviewPriority(user?.role)) return;
    const current = tasks.find((t) => t.id === taskId);
    if (!current) return;

    const nextCode = (updates.code || current.code || '').trim();
    if (nextCode && nextCode.toLowerCase() !== String(current.code || '').toLowerCase()) {
      const duplicate = tasks.some(
        (t) =>
          t.id !== taskId &&
          String(t.code || '').toLowerCase() === nextCode.toLowerCase()
      );
      if (duplicate) {
        throw new Error(`Já existe outro pedido com o ID "${nextCode}".`);
      }
    }

    const finalUpdates = { ...updates, code: nextCode || current.code };
    await updateTaskInFirebase(taskId, finalUpdates);
    const itemsSummary = Array.isArray(finalUpdates.items) && finalUpdates.items.length > 0
      ? finalUpdates.items
          .map((it) => `${it.garmentTypeName} (${(it.procedures || []).map((p) => p.name).join(', ')})`)
          .join(' | ')
      : (finalUpdates.procedures || []).map((p) => p.name).join(', ');
    const codeChangeNote =
      finalUpdates.code !== current.code
        ? `ID #${current.code} → #${finalUpdates.code}; `
        : '';
    await recordLog({
      type: 'editado',
      task: { ...current, ...finalUpdates },
      summary: `Tarefa editada (${codeChangeNote}${itemsSummary}; Alfaiate: ${finalUpdates.tailor}).`,
    });
  }

  async function deleteTask(taskId) {
    if (!canReviewPriority(user?.role)) return;
    const current = tasks.find((t) => t.id === taskId);
    if (!current) return;

    if (Array.isArray(current.images) && current.images.length > 0) {
      await deleteTaskImagesBatchFirebase(current.images);
    }

    await deleteTaskInFirebase(taskId);

    const remaining = [...tasks]
      .filter((t) => t.id !== taskId)
      .sort((a, b) => (a.queueOrder ?? 0) - (b.queueOrder ?? 0));

    if (remaining.length > 0) {
      await reorderTaskQueueInFirebase(remaining.map((t) => t.id));
    }

    await recordLog({
      type: 'excluido',
      task: current,
      summary: `Tarefa excluída permanentemente da fila (solicitada por ${current.requester}).`,
    });
  }

  async function addNote(taskId, text) {
    const clean = (text || '').trim().slice(0, 50);
    if (!clean) return;
    const current = tasks.find((t) => t.id === taskId);

    const noteEntry = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: clean,
      authorName: user.name,
      authorRole: user.role,
      createdAt: new Date().toISOString(),
    };

    try {
      const hasNotesList =
        Array.isArray(current?.notesList) && current.notesList.length > 0;
      const legacyText = (current?.notes || '').trim().slice(0, 50);

      if (!hasNotesList && legacyText) {
        const originalEntry = {
          id: 'note-original',
          text: legacyText,
          authorName: current.requester || 'Solicitante',
          authorRole: 'vendedor',
          createdAt: current.timestamps?.aguardando || current.created_at || null,
        };
        await updateTaskInFirebase(taskId, {
          notesList: [originalEntry, noteEntry],
        });
      } else {
        await appendTaskNoteInFirebase(taskId, noteEntry);
      }

      await recordLog({
        type: 'comentario',
        task: current,
        summary: `Novo comentário: "${clean}"`,
      });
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
      await recordLog({
        type: 'fila',
        task: moved,
        summary: `Posição na fila alterada de #${currentIndex + 1} para #${clampedIndex + 1}.`,
      });
    } catch (err) {
      console.error('[Tailleurs] Falha ao reordenar fila:', err);
      setSyncError('Erro ao reordenar fila no Firebase.');
    }
  }

  async function reviewPriority(taskId, decision) {
    if (!canReviewPriority(user?.role)) return;
    const current = tasks.find((t) => t.id === taskId);

    try {
      await reviewTaskPriorityInFirebase(taskId, {
        decision,
        reviewerName: user.name,
        reviewerRole: user.role,
      });

      await recordLog({
        type: 'prioridade',
        task: current,
        summary:
          decision === 'aprovado'
            ? 'Pedido de prioridade aprovado.'
            : 'Pedido de prioridade recusado (mantido na fila normal).',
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
    garmentColors,
    activityLogs,
    syncState,
    syncError,
    createTask,
    updateStatus,
    editTask,
    deleteTask,
    addNote,
    moveTaskToPosition,
    reviewPriority,
  };
}
