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

const GARMENT_TYPES = [
  {
    id: 'paleto',
    name: 'Paletó',
    order: 1,
    procedures: [
      { id: 'paleto-fianco', name: 'Fianco', durationMinutes: 30 },
      { id: 'paleto-comprimento', name: 'Comprimento', durationMinutes: 45 },
      { id: 'paleto-manga-comprimento', name: 'Manga Comprimento', durationMinutes: 40 },
      { id: 'paleto-lateral-manga', name: 'Lateral manga', durationMinutes: 20 },
      { id: 'paleto-degolo', name: 'Degolo', durationMinutes: 50 },
    ],
  },
  {
    id: 'calca-social',
    name: 'Calça social',
    order: 2,
    procedures: [
      { id: 'calca-social-cos', name: 'Cós', durationMinutes: 35 },
      { id: 'calca-social-gancho-frente', name: 'Gancho frente', durationMinutes: 30 },
      { id: 'calca-social-lateral', name: 'Lateral', durationMinutes: 25 },
      { id: 'calca-social-barra', name: 'Barra', durationMinutes: 20 },
    ],
  },
  {
    id: 'camisa',
    name: 'Camisa',
    order: 3,
    procedures: [
      { id: 'camisa-lateral-corpo-manga', name: 'Lateral corpo ou manga', durationMinutes: 90 },
      { id: 'camisa-encurtar-manga', name: 'Encurtar manga', durationMinutes: 35 },
      { id: 'camisa-pence', name: 'Pence', durationMinutes: 15 },
      { id: 'camisa-barra', name: 'Barra', durationMinutes: 20 },
    ],
  },
  {
    id: 'camiseta',
    name: 'Camiseta',
    order: 4,
    procedures: [
      { id: 'camiseta-barra', name: 'Barra', durationMinutes: 25 },
      { id: 'camiseta-lateral', name: 'Lateral', durationMinutes: 20 },
      { id: 'camiseta-manga-lateral-encurtar', name: 'Manga Lateral ou Encurtar', durationMinutes: 20 },
    ],
  },
  {
    id: 'calca-jeans-sarja',
    name: 'Calça jeans e sarja',
    order: 5,
    procedures: [
      { id: 'jeans-barra-invisivel', name: 'Barra invisível', durationMinutes: 20 },
      { id: 'jeans-barra-reta', name: 'Barra reta', durationMinutes: 10 },
      { id: 'jeans-barra-original', name: 'Barra original', durationMinutes: 30 },
      { id: 'jeans-cos', name: 'Cós', durationMinutes: 35 },
      { id: 'jeans-lateral', name: 'Lateral', durationMinutes: 25 },
      { id: 'jeans-gancho-frente', name: 'Gancho frente', durationMinutes: 30 },
    ],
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

  let totalProcedures = 0;
  for (const garment of GARMENT_TYPES) {
    totalProcedures += garment.procedures.length;
    const ref = doc(db, 'sites', siteId, 'garment_types', garment.id);
    batch.set(
      ref,
      { ...garment, site_id: siteId, updated_at: now },
      { merge: true }
    );
  }

  await batch.commit();
  console.log(
    `[OK] ${GARMENT_TYPES.length} tipos de peça (${totalProcedures} procedimentos) enviados para sites/${siteId}/garment_types no projeto ${firebaseConfig.projectId}.`
  );
  process.exit(0);
}

run().catch((err) => {
  console.error('[ERRO] Falha ao enviar catálogo para o Firestore:', err.message || err);
  process.exit(1);
});
