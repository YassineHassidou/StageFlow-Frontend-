import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const AuthContext = createContext(null);
const STORAGE_KEY = 'stageflow_session';

function clearStoredSession() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('stageflow_token');
  } catch { /* Le stockage peut être indisponible dans certains navigateurs. */ }
}

function readSession() {
  try {
    const session = JSON.parse(localStorage.getItem(STORAGE_KEY));
    const roles = ['ETUDIANT', 'ENTREPRISE', 'ADMIN'];
    if (!session || typeof session.token !== 'string' || !session.token
      || typeof session.email !== 'string' || !roles.includes(session.role)) {
      clearStoredSession();
      return null;
    }
    localStorage.setItem('stageflow_token', session.token);
    return session;
  } catch {
    clearStoredSession();
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readSession);

  useEffect(() => {
    // Un changement de compte doit aussi retirer les données privées de l’ancien écran.
    function synchroniser(event) {
      if (event.storageArea !== localStorage || (event.key && event.key !== STORAGE_KEY)) return;
      const session = readSession();
      if (session?.token !== user?.token) {
        window.location.replace(session ? '/' : '/login');
      }
    }
    window.addEventListener('storage', synchroniser);
    return () => window.removeEventListener('storage', synchroniser);
  }, [user?.token]);

  function login(session) {
    const roles = ['ETUDIANT', 'ENTREPRISE', 'ADMIN'];
    if (!session || typeof session.token !== 'string' || !session.token
      || typeof session.email !== 'string' || !roles.includes(session.role)) {
      throw new Error('La réponse de connexion est invalide.');
    }
    const normalized = { token: session.token, role: session.role, id: session.id, email: session.email };
    if (typeof session.actif === 'boolean') normalized.actif = session.actif;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    localStorage.setItem('stageflow_token', normalized.token);
    setUser(normalized);
  }

  function logout() {
    clearStoredSession();
    setUser(null);
  }

  const value = useMemo(() => ({ user, login, logout }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth doit être utilisé dans AuthProvider');
  return context;
}
