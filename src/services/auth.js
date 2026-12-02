import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { app, db, CURRENT_SITE_ID } from './firebase';

export const auth = app ? getAuth(app) : null;

function getUserDocRef(uid, siteId = CURRENT_SITE_ID) {
  return doc(db, 'sites', siteId, 'users', uid);
}

export async function fetchUserProfile(firebaseUser) {
  if (!db || !firebaseUser) return null;
  const snap = await getDoc(getUserDocRef(firebaseUser.uid));
  if (snap.exists()) {
    return { uid: firebaseUser.uid, email: firebaseUser.email, ...snap.data() };
  }
  return {
    uid: firebaseUser.uid,
    email: firebaseUser.email || '',
    name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Usuário',
    role: 'vendedor',
  };
}

export async function loginWithEmail(email, password) {
  if (!auth) throw new Error('Firebase Authentication não configurado.');
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return fetchUserProfile(cred.user);
}

export async function registerWithEmail({ name, email, password, role }) {
  if (!auth || !db) throw new Error('Firebase não configurado.');
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

  const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  await updateProfile(cred.user, { displayName: cleanName });

  const profile = {
    name: cleanName,
    email: cleanEmail,
    role: role || 'vendedor',
    site_id: CURRENT_SITE_ID,
    created_at: new Date().toISOString(),
  };

  await setDoc(getUserDocRef(cred.user.uid), profile, { merge: true });
  return { uid: cred.user.uid, ...profile };
}

export async function logoutUser() {
  if (!auth) return;
  await signOut(auth);
}

export function subscribeToAuthState(callback) {
  if (!auth) {
    callback(null);
    return () => {};
  }

  return onAuthStateChanged(auth, async (firebaseUser) => {
    if (!firebaseUser) {
      callback(null);
      return;
    }
    try {
      const profile = await fetchUserProfile(firebaseUser);
      callback(profile);
    } catch (err) {
      console.error('[Auth] Erro ao buscar perfil do usuário:', err);
      callback({
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Usuário',
        role: 'vendedor',
      });
    }
  });
}

export function mapAuthError(err) {
  const code = err?.code || '';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'E-mail ou senha incorretos.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'Este e-mail já está cadastrado. Tente entrar na sua conta.';
  }
  if (code === 'auth/weak-password') {
    return 'A senha precisa ter pelo menos 6 caracteres.';
  }
  if (code === 'auth/invalid-email') {
    return 'Informe um e-mail válido.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Login por E-mail/Senha ainda não foi habilitado no Firebase Console (Authentication).';
  }
  return err?.message || 'Não foi possível autenticar. Tente novamente.';
}
