import {
  collection,
  doc,
  onSnapshot,
  query,
  orderBy,
  setDoc,
  deleteDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, CURRENT_SITE_ID } from './firebase';

export const ADMIN_USER =
  import.meta.env.VITE_ADMIN_EMAIL || 'tailleurs@tailleurs.com';
export const ADMIN_PASS =
  import.meta.env.VITE_ADMIN_PASSWORD || 'tailleurs';

export const DEFAULT_GARMENT_COLORS = [
  { id: 'preto', name: 'Preto', hex: '#111827', order: 1 },
  { id: 'azul-marinho', name: 'Azul marinho', hex: '#1e3a8a', order: 2 },
  { id: 'azul', name: 'Azul', hex: '#2563eb', order: 3 },
  { id: 'cinza-chumbo', name: 'Cinza chumbo', hex: '#4b5563', order: 4 },
  { id: 'bege', name: 'Bege', hex: '#d6c7ae', order: 5 },
  { id: 'branco', name: 'Branco', hex: '#f8fafc', order: 6 },
  { id: 'caramelo', name: 'Caramelo', hex: '#b45309', order: 7 },
  { id: 'verde-oliva', name: 'Verde oliva', hex: '#4d7c0f', order: 8 },
];

export function slugifyId(text) {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getGarmentTypesCol(siteId = CURRENT_SITE_ID) {
  return collection(db, 'sites', siteId, 'garment_types');
}

function getGarmentColorsCol(siteId = CURRENT_SITE_ID) {
  return collection(db, 'sites', siteId, 'garment_colors');
}

export function subscribeToGarmentColors(onData, onError, siteId = CURRENT_SITE_ID) {
  if (!db) return () => {};
  const q = query(getGarmentColorsCol(siteId), orderBy('order', 'asc'));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    (err) => {
      console.error('[Admin] Erro ao escutar cores:', err);
      onError?.(err);
    }
  );
}

export async function saveGarmentTypeInFirebase(garment, siteId = CURRENT_SITE_ID) {
  if (!db) throw new Error('Firebase não configurado.');
  const id = garment.id || `${slugifyId(garment.name)}-${Date.now().toString(36).slice(-4)}`;
  const ref = doc(getGarmentTypesCol(siteId), id);
  await setDoc(
    ref,
    {
      id,
      name: garment.name.trim(),
      order: Number(garment.order) || 99,
      procedures: Array.isArray(garment.procedures) ? garment.procedures : [],
      colors: Array.isArray(garment.colors) ? garment.colors : [],
      subtypes: Array.isArray(garment.subtypes) ? garment.subtypes : [],
      site_id: siteId,
      updated_at: new Date().toISOString(),
    },
    { merge: true }
  );
  return id;
}

export async function deleteGarmentTypeInFirebase(garmentId, siteId = CURRENT_SITE_ID) {
  if (!db) throw new Error('Firebase não configurado.');
  await deleteDoc(doc(getGarmentTypesCol(siteId), garmentId));
}

export async function saveGarmentColorInFirebase(color, siteId = CURRENT_SITE_ID) {
  if (!db) throw new Error('Firebase não configurado.');
  const id = color.id || `${slugifyId(color.name)}-${Date.now().toString(36).slice(-4)}`;
  const ref = doc(getGarmentColorsCol(siteId), id);
  await setDoc(
    ref,
    {
      id,
      name: color.name.trim(),
      hex: color.hex || '#334155',
      order: Number(color.order) || 99,
      site_id: siteId,
      updated_at: new Date().toISOString(),
    },
    { merge: true }
  );
  return id;
}

export async function deleteGarmentColorInFirebase(colorId, siteId = CURRENT_SITE_ID) {
  if (!db) throw new Error('Firebase não configurado.');
  await deleteDoc(doc(getGarmentColorsCol(siteId), colorId));
}

export async function seedDefaultColorsInFirebase(siteId = CURRENT_SITE_ID) {
  if (!db) throw new Error('Firebase não configurado.');
  const batch = writeBatch(db);
  const now = new Date().toISOString();
  for (const color of DEFAULT_GARMENT_COLORS) {
    const ref = doc(getGarmentColorsCol(siteId), color.id);
    batch.set(ref, { ...color, site_id: siteId, updated_at: now }, { merge: true });
  }
  await batch.commit();
}
