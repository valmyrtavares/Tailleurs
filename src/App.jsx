import { useEffect, useMemo, useState } from 'react';
import {
  Scissors,
  Cloud,
  CloudOff,
  RefreshCw,
  AlertTriangle,
  Plus,
  LogOut,
} from 'lucide-react';
import {
  PRIORITY_CONFIG,
  STATUS_CONFIG,
  TASK_STATUS_ORDER,
  getRoleLabel,
} from './constants/workflow';
import { scheduleTasksByDay } from './utils/queueScheduler';
import {
  CURRENT_SITE_ID,
  createTaskInFirebase,
  isFirebaseConfigured,
  reviewTaskPriorityInFirebase,
  subscribeToGarmentTypes,
  subscribeToTasks,
  updateTaskInFirebase,
} from './services/firebase';
import { useAuth } from './hooks/useAuth';
import LoginScreen from './components/LoginScreen';
import DaySection from './components/DaySection';
import TaskDetailModal from './components/TaskDetailModal';
import NewTaskModal from './components/NewTaskModal';

export default function App() {
  const { user, authLoading, login, register, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [garmentTypes, setGarmentTypes] = useState([]);
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [isNewTaskOpen, setIsNewTaskOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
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

  const allScheduledDays = useMemo(() => scheduleTasksByDay(tasks), [tasks]);

  const visibleDays = useMemo(() => {
    if (statusFilter === 'all') return allScheduledDays;
    return allScheduledDays
      .map((day) => ({
        ...day,
        tasks: day.tasks.filter((t) => t.status === statusFilter),
      }))
      .filter((day) => day.tasks.length > 0);
  }, [allScheduledDays, statusFilter]);

  const selectedTask = useMemo(() => {
    if (!selectedTaskId) return null;
    for (const day of allScheduledDays) {
      const found = day.tasks.find((t) => t.id === selectedTaskId);
      if (found) return found;
    }
    return null;
  }, [allScheduledDays, selectedTaskId]);

  const statusCounts = useMemo(() => {
    const counts = { all: tasks.length };
    for (const key of TASK_STATUS_ORDER) counts[key] = 0;
    for (const t of tasks) {
      if (counts[t.status] !== undefined) counts[t.status] += 1;
    }
    return counts;
  }, [tasks]);

  async function handleCreateTask(formData) {
    const maxOrder = tasks.reduce(
      (max, t) => Math.max(max, Number(t.queueOrder) || 0),
      0
    );
    const maxCodeNum = tasks.reduce(
      (max, t) => Math.max(max, parseInt(t.code, 10) || 0),
      0
    );
    const nextCode = String(maxCodeNum + 1).padStart(3, '0');
    const now = new Date().toISOString();
    const requiresApproval = Boolean(
      PRIORITY_CONFIG[formData.priority]?.requiresApproval
    );

    await createTaskInFirebase({
      code: nextCode,
      queueOrder: maxOrder + 1,
      garmentTypeId: formData.garmentTypeId,
      garmentTypeName: formData.garmentTypeName,
      procedures: formData.procedures,
      procedureName: formData.procedures[0]?.name || 'Ajuste',
      durationMinutes: formData.durationMinutes,
      requester: user.name,
      requesterId: user.uid,
      tailor: 'A definir',
      status: 'aguardando',
      notes: formData.notes,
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
  }

  async function handleUpdateStatus(taskId, newStatus) {
    const current = tasks.find((t) => t.id === taskId);
    if (!current || current.status === newStatus) return;

    const updatedTimestamps = {
      ...(current.timestamps || {}),
      [newStatus]: new Date().toISOString(),
    };

    try {
      await updateTaskInFirebase(taskId, {
        status: newStatus,
        timestamps: updatedTimestamps,
      });
    } catch (err) {
      console.error('[Tailleurs] Falha ao atualizar status:', err);
      setSyncError('Erro ao salvar alteração de status no Firebase.');
    }
  }

  async function handleUpdateNotes(taskId, newNotes) {
    try {
      await updateTaskInFirebase(taskId, { notes: newNotes });
    } catch (err) {
      console.error('[Tailleurs] Falha ao salvar anotações:', err);
      setSyncError('Erro ao salvar anotações no Firebase.');
    }
  }

  async function handleReviewPriority(taskId, decision) {
    let newQueueOrder = null;
    if (decision === 'aprovado') {
      const waitingTasks = tasks.filter(
        (t) => t.status === 'aguardando' && t.id !== taskId
      );
      if (waitingTasks.length > 0) {
        const minWaitingOrder = Math.min(
          ...waitingTasks.map((t) => Number(t.queueOrder) || 0)
        );
        newQueueOrder = minWaitingOrder - 0.5;
      }
    }

    try {
      await reviewTaskPriorityInFirebase(taskId, {
        decision,
        reviewerName: user.name,
        reviewerRole: user.role,
        newQueueOrder,
      });
    } catch (err) {
      console.error('[Tailleurs] Falha ao avaliar prioridade:', err);
      setSyncError('Erro ao salvar avaliação de prioridade no Firebase.');
    }
  }

  if (authLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-100">
        <RefreshCw className="h-6 w-6 animate-spin text-slate-500" />
      </div>
    );
  }

  if (!user) {
    return <LoginScreen onLogin={login} onRegister={register} />;
  }

  return (
    <div className="min-h-dvh bg-slate-100 pb-24">
      {/* Cabeçalho fixo mobile-first */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-3xl px-3.5 py-3 sm:px-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs">
                <Scissors className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base font-bold leading-tight tracking-tight text-slate-900">
                  Tailleurs
                </h1>
                <p className="truncate text-[11px] font-medium text-slate-500">
                  {user.name} · {getRoleLabel(user.role)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-semibold ${
                  syncState === 'online'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : syncState === 'connecting'
                    ? 'border-slate-200 bg-slate-50 text-slate-600'
                    : 'border-red-200 bg-red-50 text-red-700'
                }`}
                title={`Firestore: sites/${CURRENT_SITE_ID}`}
              >
                {syncState === 'online' ? (
                  <Cloud className="h-3.5 w-3.5" />
                ) : syncState === 'connecting' ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CloudOff className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline">
                  {syncState === 'online'
                    ? 'Firebase'
                    : syncState === 'connecting'
                    ? 'Conectando'
                    : 'Offline'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setIsNewTaskOpen(true)}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition active:scale-[0.97] hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Novo
              </button>

              <button
                type="button"
                onClick={logout}
                className="rounded-xl border border-slate-200 p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                title="Sair"
                aria-label="Sair da conta"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Filtros rápidos por status */}
          <div className="-mx-3.5 mt-3 flex gap-1.5 overflow-x-auto px-3.5 pb-0.5 sm:mx-0 sm:px-0">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                statusFilter === 'all'
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              Todos ({statusCounts.all})
            </button>

            {TASK_STATUS_ORDER.map((statusKey) => {
              const cfg = STATUS_CONFIG[statusKey];
              const active = statusFilter === statusKey;
              return (
                <button
                  key={statusKey}
                  type="button"
                  onClick={() => setStatusFilter(statusKey)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    active ? cfg.buttonActive : cfg.buttonIdle
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${active ? 'bg-white' : cfg.dot}`}
                  />
                  {cfg.shortLabel} ({statusCounts[statusKey]})
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Conteúdo principal */}
      <main className="mx-auto max-w-3xl space-y-4 px-3.5 pt-4 sm:px-5">
        {syncError && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{syncError}</span>
          </div>
        )}

        {syncState === 'connecting' ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <RefreshCw className="mx-auto h-5 w-5 animate-spin text-slate-400" />
            <p className="mt-2 text-sm font-medium text-slate-600">
              Carregando fila do Firebase...
            </p>
          </div>
        ) : visibleDays.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-slate-700">
              {tasks.length === 0
                ? 'Nenhuma tarefa cadastrada no Firebase ainda.'
                : 'Nenhum card encontrado para este filtro.'}
            </p>
            {tasks.length === 0 ? (
              <button
                type="button"
                onClick={() => setIsNewTaskOpen(true)}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-4 w-4" />
                Criar primeiro pedido
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className="mt-3 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                Mostrar todos
              </button>
            )}
          </div>
        ) : (
          visibleDays.map((day) => (
            <DaySection
              key={day.dateKey}
              day={day}
              onSelectTask={(t) => setSelectedTaskId(t.id)}
            />
          ))
        )}
      </main>

      {/* Botão flutuante mobile-first para novo pedido */}
      <button
        type="button"
        onClick={() => setIsNewTaskOpen(true)}
        className="fixed right-4 bottom-5 z-30 inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-3.5 text-sm font-semibold text-white shadow-lg transition active:scale-95 hover:bg-slate-800 sm:hidden"
      >
        <Plus className="h-4 w-4" />
        Novo pedido
      </button>

      {/* Formulário de novo pedido */}
      <NewTaskModal
        isOpen={isNewTaskOpen}
        garmentTypes={garmentTypes}
        currentUser={user}
        onClose={() => setIsNewTaskOpen(false)}
        onSubmit={handleCreateTask}
      />

      {/* Popup de detalhes da tarefa */}
      <TaskDetailModal
        task={selectedTask}
        currentUser={user}
        onClose={() => setSelectedTaskId(null)}
        onUpdateStatus={handleUpdateStatus}
        onUpdateNotes={handleUpdateNotes}
        onReviewPriority={handleReviewPriority}
      />
    </div>
  );
}
