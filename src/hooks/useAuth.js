import { useEffect, useState } from 'react';
import {
  loginWithEmail,
  logoutUser,
  mapAuthError,
  registerWithEmail,
  subscribeToAuthState,
} from '../services/auth';

export function useAuth() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribeToAuthState((profile) => {
      setUser(profile);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  async function login(email, password) {
    try {
      const profile = await loginWithEmail(email, password);
      setUser(profile);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: mapAuthError(err) };
    }
  }

  async function register({ name, email, password, role }) {
    try {
      const profile = await registerWithEmail({ name, email, password, role });
      setUser(profile);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: mapAuthError(err) };
    }
  }

  async function logout() {
    await logoutUser();
    setUser(null);
  }

  return {
    user,
    authLoading,
    login,
    register,
    logout,
  };
}
