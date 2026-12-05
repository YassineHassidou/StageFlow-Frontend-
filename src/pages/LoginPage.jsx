import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AuthCard from '../components/AuthCard.jsx';
import BackendError, { getBackendError } from '../components/BackendError.jsx';
import { login as loginRequest } from '../api/authApi.js';
import { LOGIN_NOTICE_KEY } from '../api/axiosClient.js';
import { useAuth } from '../context/AuthContext.jsx';

const HOME_BY_ROLE = { ETUDIANT: '/etudiant', ENTREPRISE: '/entreprise', ADMIN: '/admin' };

function lireMessageDeSession() {
  try { return sessionStorage.getItem(LOGIN_NOTICE_KEY) || ''; }
  catch { return ''; }
}

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [error, setError] = useState(lireMessageDeSession);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    try { sessionStorage.removeItem(LOGIN_NOTICE_KEY); } catch { /* Rien à nettoyer si le stockage est indisponible. */ }
  }, []);

  if (user) return <Navigate to={HOME_BY_ROLE[user.role] || '/login'} replace />;

  async function handleSubmit(event) {
    event.preventDefault(); setError(''); setLoading(true);
    try {
      const { data } = await loginRequest(email, motDePasse);
      login(data); navigate(HOME_BY_ROLE[data.role] || '/login', { replace: true });
    } catch (requestError) { setError(getBackendError(requestError)); }
    finally { setLoading(false); }
  }

  return <AuthCard><form onSubmit={handleSubmit} className="auth-form">
    <label>Email<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
    <label>Mot de passe<input type="password" autoComplete="current-password" required value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} /></label>
    <BackendError message={error} />
    <button className="primary-button" type="submit" disabled={loading}>{loading ? 'Connexion…' : 'Se connecter'}</button>
  </form><p className="auth-link">Vous n’avez pas de compte ? <Link to="/register">Créer un compte</Link></p></AuthCard>;
}
