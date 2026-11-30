# Tailleurs — Guia de Arquitetura e Padrões de Código

Este documento define as regras obrigatórias para manter o código do **Tailleurs** leve, modular, fluido em dispositivos móveis e sustentável conforme o app evoluir.

---

## 1. Regra de Ouro: Limite de 500 Linhas por Componente

> **Nenhum componente (ou arquivo `.jsx`/`.js`) pode ultrapassar 500 linhas.**

- **Meta ideal:** entre **80 e 250 linhas** por componente.
- **Sinal de alerta (350+ linhas):** planeje o desmembramento antes de adicionar novas funcionalidades.
- **Limite rígido (500 linhas):** se um componente atingir 500 linhas, **é obrigatório desmembrá-lo** em componentes menores, hooks customizados (`src/hooks/`) ou utilitários (`src/utils/`).

### Como desmembrar corretamente

| Sintoma | Ação recomendada |
| --- | --- |
| Modal ou tela com várias seções visuais | Extrair cada seção para um subcomponente dedicado (ex.: `TaskStatusSelector.jsx`, `TaskTimestamps.jsx`, `TaskImageGallery.jsx`). |
| Muita lógica de estado/efeitos misturada com JSX | Mover a lógica para um hook em `src/hooks/` (ex.: `useTasksQueue.js`, `useTaskImages.js`). |
| Regras de negócio (cálculo de fila, datas, formatação) dentro de componente | Mover para funções puras em `src/utils/`. |
| Chamadas diretas do SDK do Firebase dentro de componentes | Centralizar toda leitura/escrita em `src/services/firebase.js` (ou módulos em `src/services/`). |

---

## 2. Organização de Pastas

```text
src/
├── components/      # Componentes de UI pequenos e reutilizáveis (< 500 linhas)
├── constants/       # Configurações estáticas de UI (cores de status, capacidade diária)
├── hooks/           # Hooks customizados de estado e integração em tempo real
├── services/        # Comunicação exclusiva com Firebase (Firestore e Storage)
├── utils/           # Funções puras (motor de fila 8h/dia, formatação de datas/horas)
├── App.jsx          # Orquestração da tela principal
└── main.jsx         # Ponto de entrada React
scripts/
└── seedFirestore.mjs # Script pontual para carga inicial no Firestore (fora do bundle)
```

---

## 3. Firebase como Única Fonte da Verdade

- **Zero dados mocados em `src/`:** tarefas, procedimentos e configurações devem vir sempre do Firestore em tempo real (`onSnapshot`).
- **Isolamento Multi-Tenant:** todos os dados ficam sob `sites/<VITE_SITE_ID>/...` (`tailleurs`), garantindo convivência segura com outros projetos no mesmo Firebase:
  - `sites/tailleurs/tasks` — fila de tarefas ativas
  - `sites/tailleurs/procedures` — catálogo de procedimentos com tempo estimado
  - Storage: `sites/tailleurs/tasks/<taskId>/...` — imagens leves de referência
- **Higiene de imagens:** ao marcar uma tarefa como `retirado`, as imagens associadas no Firebase Storage devem ser excluídas para manter o consumo de dados mínimo.

---

## 4. Diretrizes Mobile-First e Fluidez

- **Projete primeiro para telas de 360px a 430px** (celulares de vendedores e alfaiates). Desktop é secundário.
- **Alvos de toque confortáveis:** botões e cards com área clicável mínima de `44px` de altura e feedback visual imediato (`active:scale-[0.98]`).
- **Evite re-renderizações desnecessárias:** use `useMemo` para o cálculo de distribuição da fila (`scheduleTasksByDay`) e mantenha estados de formulário isolados em seus próprios componentes/modais.

---

## 5. Checklist Rápido Antes de Cada Commit

- [ ] Todos os arquivos alterados têm menos de **500 linhas**?
- [ ] Nenhum dado mocado foi deixado dentro de `src/`?
- [ ] Nenhum segredo ou arquivo `.env` está sendo versionado no Git?
- [ ] `npm run build` passou sem erros?
- [ ] O layout foi verificado em largura mobile?
