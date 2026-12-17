import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthCard from '../components/AuthCard.jsx';
import BackendError, { getBackendError } from '../components/BackendError.jsx';
import { registerEtudiant, registerEntreprise } from '../api/authApi.js';
import { useAuth } from '../context/AuthContext.jsx';

const HOME_BY_ROLE = { ETUDIANT: '/etudiant', ENTREPRISE: '/entreprise', ADMIN: '/admin' };
const studentFields = [
  { name: 'nom', label: 'Nom', required: true }, { name: 'prenom', label: 'Prénom', required: true },
  { name: 'filiere', label: 'Filière', required: true }, { name: 'telephone', label: 'Téléphone', required: true },
  { name: 'niveau', label: 'Niveau', required: false },
  { name: 'email', label: 'Email', type: 'email', required: true }, { name: 'motDePasse', label: 'Mot de passe', type: 'password', required: true },
];
const companyFields = [
  { name: 'nomEntreprise', label: 'Nom de l’entreprise', required: true }, { name: 'secteur', label: 'Secteur', required: true },
  { name: 'nomDirigeant', label: 'Nom du dirigeant', required: true }, { name: 'adresse', label: 'Adresse', required: true },
  { name: 'siteWeb', label: 'Site web', required: true }, { name: 'email', label: 'Email', type: 'email', required: true },
  { name: 'motDePasse', label: 'Mot de passe', type: 'password', required: true },
];

export default function RegisterPage() {
  const [type, setType] = useState('ETUDIANT');
  const [values, setValues] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth(); const navigate = useNavigate();
  const fields = type === 'ETUDIANT' ? studentFields : companyFields;

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;
    if (new TextEncoder().encode(values.motDePasse || '').length > 72) {
      setError('Le mot de passe ne doit pas dépasser 72 octets UTF-8.');
      return;
    }
    setError(''); setLoading(true);
    try {
      const submit = type === 'ETUDIANT' ? registerEtudiant : registerEntreprise;
      const payload = Object.fromEntries(fields.filter(({ name }) => values[name] !== undefined && values[name] !== '').map(({ name }) => [name, values[name]]));
      const { data } = await submit(payload);
      login(data); navigate(HOME_BY_ROLE[data.role] || '/login', { replace: true });
    } catch (requestError) { setError(getBackendError(requestError)); }
    finally { setLoading(false); }
  }

  return <AuthCard title="Créer un compte"><div className="tabs" role="tablist" aria-label="Type de compte">
    <button type="button" role="tab" disabled={loading} aria-selected={type === 'ETUDIANT'} className={type === 'ETUDIANT' ? 'tab active' : 'tab'} onClick={() => { setType('ETUDIANT'); setValues({}); setError(''); }}>Étudiant</button>
    <button type="button" role="tab" disabled={loading} aria-selected={type === 'ENTREPRISE'} className={type === 'ENTREPRISE' ? 'tab active' : 'tab'} onClick={() => { setType('ENTREPRISE'); setValues({}); setError(''); }}>Entreprise</button>
  </div><form onSubmit={handleSubmit} className="auth-form register-form">
    {fields.map(({ name, label, type: inputType = 'text', required }) => <label key={name}>{label}<input name={name} minLength={name === 'motDePasse' ? 8 : undefined} maxLength={name === 'motDePasse' ? undefined : 255} type={inputType} autoComplete={name === 'email' ? 'email' : name === 'motDePasse' ? 'new-password' : undefined} required={required} value={values[name] || ''} onChange={(e) => setValues((current) => ({ ...current, [name]: e.target.value }))} /></label>)}
    <BackendError message={error} /><button className="primary-button" type="submit" disabled={loading}>{loading ? 'Création…' : 'Créer mon compte'}</button>
  </form><p className="auth-link">Déjà un compte ? <Link to="/login">Se connecter</Link></p></AuthCard>;
}
