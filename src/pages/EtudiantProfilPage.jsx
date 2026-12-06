import { useEffect, useState } from 'react';
import { getProfilEtudiant, modifierProfilEtudiant } from '../api/profilApi.js';
import { getApiErrorMessage, getFieldErrors } from '../api/apiError.js';
import { isObjectRecord } from '../api/responseGuards.js';
import BackendError from '../components/BackendError.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';

const FIELDS = [
  { name: 'nom', label: 'Nom', required: true },
  { name: 'prenom', label: 'Prénom', required: true },
  { name: 'telephone', label: 'Téléphone', required: true },
  { name: 'filiere', label: 'Filière', required: true },
  { name: 'niveau', label: 'Niveau', required: false },
];

function normalizeProfile(data) {
  if (!isObjectRecord(data) || typeof data.email !== 'string'
    || FIELDS.slice(0, 4).some(({ name }) => typeof data[name] !== 'string')
    || (data.niveau != null && typeof data.niveau !== 'string')) {
    const error = new Error('Les informations reçues pour le profil sont invalides.');
    error.code = 'INVALID_API_RESPONSE'; throw error;
  }
  return { id: data.id, nom: data.nom, prenom: data.prenom, email: data.email,
    telephone: data.telephone, filiere: data.filiere, niveau: data.niveau || '' };
}

export default function EtudiantProfilPage() {
  const [profile, setProfile] = useState(null);
  const [values, setValues] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    getProfilEtudiant().then((data) => { const result = normalizeProfile(data); if (active) { setProfile(result); setValues(result); } })
      .catch((requestError) => { if (active) setError(requestError?.code === 'INVALID_API_RESPONSE' ? requestError.message : getApiErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function beginEdit() { setValues({ ...profile }); setFieldErrors({}); setError(''); setSuccess(false); setEditing(true); }
  function cancelEdit() { setValues({ ...profile }); setFieldErrors({}); setError(''); setEditing(false); }

  async function saveProfile(event) {
    event.preventDefault();
    const validation = {};
    FIELDS.filter((field) => field.required).forEach(({ name, label }) => {
      if (!String(values[name] || '').trim()) validation[name] = `${label} est obligatoire.`;
    });
    setFieldErrors(validation); setError(''); setSuccess(false);
    if (Object.keys(validation).length) return;
    const payload = Object.fromEntries(FIELDS.map(({ name }) => [name, String(values[name] || '').trim()]));
    setSaving(true);
    try {
      const updated = normalizeProfile(await modifierProfilEtudiant(payload));
      setProfile(updated); setValues(updated); setEditing(false); setSuccess(true);
    } catch (requestError) {
      setFieldErrors(getFieldErrors(requestError)); setError(getApiErrorMessage(requestError));
    } finally { setSaving(false); }
  }

  const initials = profile ? `${profile.prenom.trim().charAt(0)}${profile.nom.trim().charAt(0)}`.toLocaleUpperCase('fr-FR') : '';

  return <section className="content-section profile-section">
    <div className="page-heading"><div><p className="eyebrow">Espace étudiant</p><h1>Mon profil</h1><p className="page-intro">Consultez et mettez à jour vos informations personnelles.</p></div></div>
    {loading ? <LoadingMessage>Chargement du profil…</LoadingMessage> : error && !profile ? <BackendError message={error} /> : profile && (editing ? <form className="profile-card profile-form" onSubmit={saveProfile}>
      <h2>Modifier mon profil</h2>
      <label className="form-field">Email<input value={profile.email} readOnly /></label>
      {FIELDS.map(({ name, label, required }) => {
        const backendError = fieldErrors[name];
        const message = Array.isArray(backendError) ? backendError.join(' ') : backendError;
        return <label className="form-field" key={name}>{label}<input value={values[name] || ''} required={required} aria-invalid={Boolean(message)} onChange={(event) => { setValues((current) => ({ ...current, [name]: event.target.value })); setFieldErrors((current) => ({ ...current, [name]: undefined })); }} />{message && <span className="field-error">{message}</span>}</label>;
      })}
      <BackendError message={error} />
      {success && <p className="profile-success" role="status">Profil mis à jour</p>}
      <div className="form-actions"><button className="secondary-button" type="button" disabled={saving} onClick={cancelEdit}>Annuler</button><button className="primary-button form-submit" type="submit" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button></div>
    </form> : <article className="profile-card">
      <div className="profile-identity"><div className="profile-avatar" aria-hidden="true">{initials || 'É'}</div><div><h2>{profile.prenom} {profile.nom}</h2><p>{profile.email}</p></div></div>
      {success && <p className="profile-success" role="status">Profil mis à jour</p>}
      <dl className="profile-details"><div><dt>Téléphone</dt><dd>{profile.telephone || 'Non renseigné'}</dd></div><div><dt>Filière</dt><dd>{profile.filiere || 'Non renseignée'}</dd></div><div><dt>Niveau</dt><dd>{profile.niveau || 'Non renseigné'}</dd></div></dl>
      <button type="button" className="primary-button profile-edit-button" onClick={beginEdit}>Modifier mon profil</button>
    </article>)}
  </section>;
}
