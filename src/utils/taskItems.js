/**
 * Utilitários para suportar múltiplas peças separadas (com tipo e cor específicos da peça)
 * dentro de uma mesma tarefa, com retrocompatibilidade total.
 */

export function createEmptyGarmentItem() {
  return {
    id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    garmentTypeId: '',
    garmentTypeName: '',
    subtypeName: '',
    colorName: '',
    colorHex: '',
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
        subtypeName: item.subtypeName || '',
        colorName: item.colorName || '',
        colorHex: item.colorHex || '',
        procedures,
        durationMinutes,
      };
    });
  }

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
      subtypeName: task?.subtypeName || '',
      colorName: task?.colorName || '',
      colorHex: task?.colorHex || '',
      procedures,
      durationMinutes: Number(task?.durationMinutes) || 0,
    },
  ];
}

/**
 * Monta o nome natural da peça:
 * - Paletó Chanel Azul petróleo (nome + tipo + cor)
 * - Camiseta Azul (nome + cor, sem tipo)
 * - Camiseta Estampada (nome + tipo, sem cor)
 */
export function formatGarmentLabel(item) {
  if (!item) return 'Peça';
  const parts = [
    item.garmentTypeName?.trim(),
    item.subtypeName?.trim(),
    item.colorName?.trim(),
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : 'Peça';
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
      subtypeName: item.subtypeName || '',
      colorName: item.colorName || '',
      colorHex: item.colorHex || '',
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
  const firstLabel = formatGarmentLabel(firstItem);
  const garmentSummary =
    cleanItems.length > 1
      ? `${firstLabel} +${cleanItems.length - 1}`
      : firstLabel;

  return {
    items: cleanItems,
    garmentTypeId: firstItem?.garmentTypeId || '',
    garmentTypeName: garmentSummary,
    procedures: allProcedures,
    procedureName: allProcedures[0]?.name || 'Ajuste',
    durationMinutes: totalDurationMinutes,
  };
}
