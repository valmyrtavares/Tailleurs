import { DAILY_CAPACITY_MINUTES } from '../constants/workflow.js';

const WEEKDAYS_PT = [
  'Domingo',
  'Segunda',
  'Terça',
  'Quarta',
  'Quinta',
  'Sexta',
  'Sábado',
];

const MONTHS_SHORT_PT = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];

function nextWorkingDay(date, skipWeekends) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  if (skipWeekends) {
    while (next.getDay() === 0 || next.getDay() === 6) {
      next.setDate(next.getDate() + 1);
    }
  }
  return next;
}

function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDayHeader(date) {
  const weekday = WEEKDAYS_PT[date.getDay()];
  const day = date.getDate();
  const month = MONTHS_SHORT_PT[date.getMonth()];
  const year = date.getFullYear();
  return `${weekday} ${day} ${month} ${year}`;
}

export function formatDuration(minutes) {
  if (!minutes || minutes <= 0) return '0min';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}min`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h${String(mins).padStart(2, '0')}`;
}

export function formatTimestamp(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const mins = String(d.getMinutes()).padStart(2, '0');
  return `${day}/${month} às ${hours}:${mins}`;
}

/**
 * Distribui a fila de tarefas em dias respeitando o limite diário (padrão 8h = 480 min).
 * Se a próxima tarefa ultrapassar o limite do dia atual, ela é empurrada para o próximo dia útil.
 */
export function scheduleTasksByDay(
  tasks,
  {
    startDate = new Date(),
    dailyCapacityMinutes = DAILY_CAPACITY_MINUTES,
    skipWeekends = true,
  } = {}
) {
  const sorted = [...tasks].sort((a, b) => (a.queueOrder ?? 0) - (b.queueOrder ?? 0));
  if (sorted.length === 0) return [];

  let currentDate = new Date(
    startDate.getFullYear(),
    startDate.getMonth(),
    startDate.getDate()
  );

  if (skipWeekends) {
    while (currentDate.getDay() === 0 || currentDate.getDay() === 6) {
      currentDate.setDate(currentDate.getDate() + 1);
    }
  }

  const days = [];
  let currentBucket = {
    dateKey: toDateKey(currentDate),
    label: formatDayHeader(currentDate),
    totalMinutes: 0,
    capacityMinutes: dailyCapacityMinutes,
    tasks: [],
  };

  for (let i = 0; i < sorted.length; i += 1) {
    const task = sorted[i];
    const duration = Number(task.durationMinutes) || 60;

    if (
      currentBucket.tasks.length > 0 &&
      currentBucket.totalMinutes + duration > dailyCapacityMinutes
    ) {
      days.push(currentBucket);
      currentDate = nextWorkingDay(currentDate, skipWeekends);
      currentBucket = {
        dateKey: toDateKey(currentDate),
        label: formatDayHeader(currentDate),
        totalMinutes: 0,
        capacityMinutes: dailyCapacityMinutes,
        tasks: [],
      };
    }

    currentBucket.tasks.push({
      ...task,
      queuePosition: i + 1,
      scheduledDateKey: currentBucket.dateKey,
      scheduledDayLabel: currentBucket.label,
    });
    currentBucket.totalMinutes += duration;
  }

  if (currentBucket.tasks.length > 0) {
    days.push(currentBucket);
  }

  return days;
}
