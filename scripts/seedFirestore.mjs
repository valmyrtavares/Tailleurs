import fs from 'node:fs';
import path from 'node:path';
import { initializeApp } from 'firebase/app';
import { getFirestore, doc, writeBatch } from 'firebase/firestore';

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) {
    throw new Error(`Arquivo .env não encontrado em ${envPath}`);
  }
  const env = {};
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    const value = line.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, '');
    env[key] = value;
  }
  return env;
}

const PROCEDURES = [
  { id: 'barra-calca', name: 'Barra de calça', durationMinutes: 90 },
  { id: 'cos', name: 'COS', durationMinutes: 120 },
  { id: 'ajuste-cintura', name: 'Ajuste de cintura', durationMinutes: 150 },
  { id: 'ajuste-manga', name: 'Ajuste de manga', durationMinutes: 90 },
  { id: 'troca-ziper', name: 'Troca de zíper', durationMinutes: 60 },
  { id: 'aperto-paleto', name: 'Aperto de paletó', durationMinutes: 180 },
  { id: 'barra-vestido', name: 'Barra de vestido', durationMinutes: 120 },
];

const INITIAL_TASKS = [
  {
    id: 'task-001',
    code: '001',
    queueOrder: 1,
    procedureId: 'barra-calca',
    procedureName: 'Barra de calça',
    durationMinutes: 90,
    garment: 'Calça alfaiataria azul marinho (Tam 42)',
    requester: 'Carlos',
    tailor: 'Dona Marta',
    status: 'retirado',
    notes: 'Barra italiana com 3,5 cm. Cliente pediu acabamento invisível.',
    images: [],
    timestamps: {
      aguardando: '2026-11-30T08:10:00.000Z',
      em_execucao: '2026-11-30T08:30:00.000Z',
      pronto: '2026-11-30T09:55:00.000Z',
      retirado: '2026-11-30T11:20:00.000Z',
    },
  },
  {
    id: 'task-002',
    code: '002',
    queueOrder: 2,
    procedureId: 'cos',
    procedureName: 'COS',
    durationMinutes: 120,
    garment: 'Calça linho bege (Tam 44)',
    requester: 'Joaquim',
    tailor: 'Sr. Antônio',
    status: 'pronto',
    notes: 'Apertar 2 cm na parte traseira do cós mantendo o passante centralizado.',
    images: [],
    timestamps: {
      aguardando: '2026-11-30T08:25:00.000Z',
      em_execucao: '2026-11-30T10:00:00.000Z',
      pronto: '2026-11-30T11:50:00.000Z',
      retirado: null,
    },
  },
  {
    id: 'task-003',
    code: '003',
    queueOrder: 3,
    procedureId: 'ajuste-cintura',
    procedureName: 'Ajuste de cintura',
    durationMinutes: 150,
    garment: 'Blazer lã fria grafite (Tam 50)',
    requester: 'Tânia',
    tailor: 'Dona Marta',
    status: 'em_execucao',
    notes: 'Acinturar 1,5 cm de cada lado. Conferir caimento nas costas.',
    images: [],
    timestamps: {
      aguardando: '2026-11-30T09:00:00.000Z',
      em_execucao: '2026-11-30T13:15:00.000Z',
      pronto: null,
      retirado: null,
    },
  },
  {
    id: 'task-004',
    code: '004',
    queueOrder: 4,
    procedureId: 'barra-calca',
    procedureName: 'Barra de calça',
    durationMinutes: 90,
    garment: 'Calça sarja preta (Tam 40)',
    requester: 'Carlos',
    tailor: 'Sr. Antônio',
    status: 'aguardando',
    notes: 'Barra simples acompanhando a marcação com alfinete.',
    images: [],
    timestamps: {
      aguardando: '2026-11-30T09:40:00.000Z',
      em_execucao: null,
      pronto: null,
      retirado: null,
    },
  },
  {
    id: 'task-005',
    code: '005',
    queueOrder: 5,
    procedureId: 'cos',
    procedureName: 'COS',
    durationMinutes: 120,
    garment: 'Calça social cinza chumbo (Tam 46)',
    requester: 'Cesar',
    tailor: 'Sr. Antônio',
    status: 'aguardando',
    notes: 'Soltar 1,5 cm no cós usando a reserva interna do tecido.',
    images: [],
    timestamps: {
      aguardando: '2026-11-30T10:15:00.000Z',
      em_execucao: null,
      pronto: null,
      retirado: null,
    },
  },
  {
    id: 'task-006',
    code: '006',
    queueOrder: 6,
    procedureId: 'barra-calca',
    procedureName: 'Barra de calça',
    durationMinutes: 90,
    garment: 'Calça jeans slim índigo (Tam 42)',
    requester: 'Silva',
    tailor: 'Dona Marta',
    status: 'aguardando',
    notes: 'Manter a barra original (costura pespontada).',
    images: [],
    timestamps: {
      aguardando: '2026-11-30T10:45:00.000Z',
      em_execucao: null,
      pronto: null,
      retirado: null,
    },
  },
  {
    id: 'task-007',
    code: '007',
    queueOrder: 7,
    procedureId: 'ajuste-cintura',
    procedureName: 'Ajuste de cintura',
    durationMinutes: 150,
    garment: 'Vestido midi crepe preto (Tam M)',
    requester: 'Tânia',
    tailor: 'Dona Marta',
    status: 'aguardando',
    notes: 'Ajustar pences traseiras para melhor caimento na cintura.',
    images: [],
    timestamps: {
      aguardando: '2026-11-30T11:10:00.000Z',
      em_execucao: null,
      pronto: null,
      retirado: null,
    },
  },
  {
    id: 'task-008',
    code: '008',
    queueOrder: 8,
    procedureId: 'ajuste-manga',
    procedureName: 'Ajuste de manga',
    durationMinutes: 90,
    garment: 'Paletó marinho risca de giz (Tam 52)',
    requester: 'Joaquim',
    tailor: 'Sr. Antônio',
    status: 'aguardando',
    notes: 'Encurtar 1,5 cm pelo punho preservando os 4 botões.',
    images: [],
    timestamps: {
      aguardando: '2026-11-30T11:30:00.000Z',
      em_execucao: null,
      pronto: null,
      retirado: null,
    },
  },
  {
    id: 'task-009',
    code: '009',
    queueOrder: 9,
    procedureId: 'aperto-paleto',
    procedureName: 'Aperto de paletó',
    durationMinutes: 180,
    garment: 'Terno completo azul petróleo (Tam 48)',
    requester: 'Carlos',
    tailor: 'Sr. Antônio',
    status: 'aguardando',
    notes: 'Ajuste nas laterais do paletó e conferência da abertura traseira.',
    images: [],
    timestamps: {
      aguardando: '2026-11-30T13:05:00.000Z',
      em_execucao: null,
      pronto: null,
      retirado: null,
    },
  },
  {
    id: 'task-010',
    code: '010',
    queueOrder: 10,
    procedureId: 'troca-ziper',
    procedureName: 'Troca de zíper',
    durationMinutes: 60,
    garment: 'Saia lápis caramelo (Tam 38)',
    requester: 'Cesar',
    tailor: 'Dona Marta',
    status: 'aguardando',
    notes: 'Zíper invisível na mesma tonalidade caramelo.',
    images: [],
    timestamps: {
      aguardando: '2026-11-30T14:00:00.000Z',
      em_execucao: null,
      pronto: null,
      retirado: null,
    },
  },
  {
    id: 'task-011',
    code: '011',
    queueOrder: 11,
    procedureId: 'barra-calca',
    procedureName: 'Barra de calça',
    durationMinutes: 90,
    garment: 'Calça chino verde oliva (Tam 44)',
    requester: 'Silva',
    tailor: 'Dona Marta',
    status: 'aguardando',
    notes: 'Barra reta padrão com 2 cm de dobra interna.',
    images: [],
    timestamps: {
      aguardando: '2026-11-30T14:25:00.000Z',
      em_execucao: null,
      pronto: null,
      retirado: null,
    },
  },
];

async function run() {
  const env = loadEnvFile(path.resolve(process.cwd(), '.env'));
  const siteId = env.VITE_SITE_ID || 'tailleurs';

  const firebaseConfig = {
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  };

  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    throw new Error('Credenciais do Firebase incompletas no arquivo .env');
  }

  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app);
  const batch = writeBatch(db);
  const now = new Date().toISOString();

  for (const proc of PROCEDURES) {
    const ref = doc(db, 'sites', siteId, 'procedures', proc.id);
    batch.set(ref, { ...proc, site_id: siteId, updated_at: now }, { merge: true });
  }

  for (const task of INITIAL_TASKS) {
    const ref = doc(db, 'sites', siteId, 'tasks', task.id);
    batch.set(ref, { ...task, site_id: siteId, updated_at: now }, { merge: true });
  }

  await batch.commit();
  console.log(
    `[OK] ${PROCEDURES.length} procedimentos e ${INITIAL_TASKS.length} tarefas enviados para sites/${siteId} no projeto ${firebaseConfig.projectId}.`
  );
  process.exit(0);
}

run().catch((err) => {
  console.error('[ERRO] Falha ao enviar dados para o Firestore:', err.message || err);
  process.exit(1);
});
