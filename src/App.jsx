import { useEffect, useMemo, useState } from 'react';
import {
  Scissors,
  Cloud,
  CloudOff,
  RefreshCw,
  AlertTriangle,
  Plus,
  LogOut,
  History,
  ShieldCheck,
} from 'lucide-react';
import {
  STATUS_CONFIG,
  TASK_STATUS_ORDER,
  getRoleLabel,
} from './constants/workflow';
import { scheduleTasksByDay } from './utils/queueScheduler';
import { CURRENT_SITE_ID } from './services/firebase';
import { useAuth } from './hooks/useAuth';
import { useTasksBoard } from './hooks/useTasksBoard';
import LoginScreen from './components/LoginScreen';
import DaySection from './components/DaySection';
import TaskDetailModal from './components/TaskDetailModal';
import NewTaskModal from './components/NewTaskModal';
import EditTaskModal from './components/EditTaskModal';
import ActivityLogModal from './components/ActivityLogModal';
import AdminPage from './components/admin/AdminPage';

export default function App() {
  const { user, authLoading, login, register, logout } = useAuth();
  const {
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
  } = useTasksBoard(user);

  const [pathname, setPathname] = useState(() => window.location.pathname);
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [editingTask, setEditingTask] = useState(null);
  const [isNewTaskOpen, setIsNewTaskOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  function navigateTo(path) {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setPathname(path);
  }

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

  if (pathname.startsWith('/admin')) {
    return (
      <AdminPage
        garmentTypes={garmentTypes}
        onBack={() => navigateTo('/')}
      />
    );
  }

  return (
    <div className="min-h-dvh bg-slate-100 pb-24">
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

            <div className="flex items-center gap-1.5 sm:gap-2">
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
              </div>

              <button
                type="button"
                onClick={() => setIsHistoryOpen(true)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                title="Ver histórico de movimentações"
              >
                <History className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Histórico</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('/admin')}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                title="Abrir painel Admin"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Admin</span>
              </button>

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
                className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 transition active:scale-[0.97] hover:bg-red-100"
                title="Sair da conta"
                aria-label="Sair da conta"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sair</span>
              </button>
            </div>
          </div>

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

      <button
        type="button"
        onClick={() => setIsNewTaskOpen(true)}
        className="fixed right-4 bottom-5 z-30 inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-3.5 text-sm font-semibold text-white shadow-lg transition active:scale-95 hover:bg-slate-800 sm:hidden"
      >
        <Plus className="h-4 w-4" />
        Novo pedido
      </button>

      <NewTaskModal
        isOpen={isNewTaskOpen}
        garmentTypes={garmentTypes}
        currentUser={user}
        onClose={() => setIsNewTaskOpen(false)}
        onSubmit={createTask}
      />

      <TaskDetailModal
        task={selectedTask}
        totalTasks={tasks.length}
        currentUser={user}
        onClose={() => setSelectedTaskId(null)}
        onUpdateStatus={updateStatus}
        onOpenEdit={(taskToEdit) => setEditingTask(taskToEdit)}
        onDeleteTask={deleteTask}
        onAddNote={addNote}
        onMoveToPosition={moveTaskToPosition}
        onReviewPriority={reviewPriority}
      />

      <EditTaskModal
        task={editingTask}
        garmentTypes={garmentTypes}
        onClose={() => setEditingTask(null)}
        onSave={editTask}
      />

      <ActivityLogModal
        isOpen={isHistoryOpen}
        logs={activityLogs}
        onClose={() => setIsHistoryOpen(false)}
      />
    </div>
  );
}
