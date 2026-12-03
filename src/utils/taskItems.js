/**
 * Utilitários para suportar múltiplas peças separadas dentro de uma mesma tarefa,
 * mantendo total retrocompatibilidade com tarefas antigas de peça única.
 */

export function createEmptyGarmentItem() {
  return {
    id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    garmentTypeId: '',
    garmentTypeName: '',
    procedures: [],
    durationMinutes: 0,
  };
}

export function normalizeTaskItems(task) {
  if (Array.isArray(task?.items) && task.items.length > 0) {
    return task.items.map((item, idx) => {
      const procedures = Array.isArray(item.procedures) ? item.procedures : [];
      const durationMinutes =
        typeof item.durationMinutes === 'number'
          ? item.durationMinutes
          : procedures.reduce((sum, p) => sum + (Number(p.durationMinutes) || 0), 0);
      return {
        id: item.id || `item-${idx + 1}`,
        garmentTypeId: item.garmentTypeId || '',
        garmentTypeName: item.garmentTypeName || 'Peça',
        procedures,
        durationMinutes,
      };
    });
  }

  // Fallback para tarefas antigas com apenas 1 peça na raiz
  const procedures =
    Array.isArray(task?.procedures) && task.procedures.length > 0
      ? task.procedures
      : task?.procedureName
      ? [
          {
            id: 'legacy-proc',
            name: task.procedureName,
            durationMinutes: Number(task.durationMinutes) || 0,
          },
        ]
      : [];

  return [
    {
      id: 'item-1',
      garmentTypeId: task?.garmentTypeId || '',
      garmentTypeName: task?.garmentTypeName || task?.garment || 'Peça',
      procedures,
      durationMinutes: Number(task?.durationMinutes) || 0,
    },
  ];
}

export function summarizeTaskItems(items = []) {
  const cleanItems = items.map((item) => {
    const procedures = Array.isArray(item.procedures) ? item.procedures : [];
    const durationMinutes = procedures.reduce(
      (sum, p) => sum + (Number(p.durationMinutes) || 0),
      0
    );
    return {
      id: item.id,
      garmentTypeId: item.garmentTypeId,
      garmentTypeName: item.garmentTypeName,
      procedures,
      durationMinutes,
    };
  });

  const totalDurationMinutes = cleanItems.reduce(
    (sum, item) => sum + item.durationMinutes,
    0
  );
  const allProcedures = cleanItems.flatMap((item) => item.procedures);
  const firstItem = cleanItems[0];
  const garmentSummary =
    cleanItems.length > 1
      ? `${firstItem?.garmentTypeName || 'Peça'} +${cleanItems.length - 1}`
      : firstItem?.garmentTypeName || 'Peça';

  return {
    items: cleanItems,
    garmentTypeId: firstItem?.garmentTypeId || '',
    garmentTypeName: garmentSummary,
    procedures: allProcedures,
    procedureName: allProcedures[0]?.name || 'Ajuste',
    durationMinutes: totalDurationMinutes,
  };
}
