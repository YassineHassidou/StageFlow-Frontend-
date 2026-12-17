import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getProfilEtudiant, modifierProfilEtudiant } from '../api/profilApi.js';
import { getFieldErrors, getProfilErrorMessage } from '../api/apiError.js';
import { IDENTITY_FIELDS, prepareIdentity, trimOuterWhitespace } from '../api/identiteEtudiant.js';
import BackendError from '../components/BackendError.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import ProfilCvSection from '../components/ProfilCvSection.jsx';
import StudentFormField from '../components/StudentFormField.jsx';

const { nom, prenom, cne, cni, diplomes, province, ville, dateNaissance, lieuNaissance } = IDENTITY_FIELDS;

const FIELD_GROUPS = [
  { title: 'Informations personnelles', fields: [
    { ...nom, required: true }, { ...prenom, required: true }, cne, cni, dateNaissance, lieuNaissance,
  ] },
  { title: 'Coordonnées et localisation', fields: [
    { name: 'email', label: 'Adresse e-mail', readOnly: true },
    { name: 'telephone', label: 'Téléphone', type: 'tel', required: true },
    province, ville,
  ] },
  { title: 'Informations académiques', fields: [
    { name: 'filiere', label: 'Filière', required: true },
    { name: 'niveau', label: 'Niveau' },
    diplomes,
  ] },
];
const DISPLAY_FIELDS = FIELD_GROUPS.flatMap(({ fields }) => fields)
  .filter(({ name }) => !['nom', 'prenom', 'email'].includes(name));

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
    getProfilEtudiant().then((data) => { if (active) { setProfile(data); setValues(data); } })
      .catch((requestError) => { if (active) setError(getProfilErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function beginEdit() { setValues({ ...profile }); setFieldErrors({}); setError(''); setSuccess(false); setEditing(true); }
  function cancelEdit() { setValues({ ...profile }); setFieldErrors({}); setError(''); setEditing(false); }

  function updateField(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function saveProfile(event) {
    event.preventDefault();
    if (saving) return;
    const { changes, errors: validation } = prepareIdentity(values, profile);
    const telephone = values.telephone.trim();
    const filiere = values.filiere.trim();
    if (!telephone) validation.telephone = 'Le téléphone est obligatoire.';
    if (!filiere) validation.filiere = 'La filière est obligatoire.';
    for (const name of ['telephone', 'filiere', 'niveau']) {
      if (values[name].trim().length > 255) validation[name] = 'Ce champ ne doit pas dépasser 255 caractères.';
    }
    setFieldErrors(validation); setError(''); setSuccess(false);
    const firstInvalid = Object.keys(validation)[0];
    if (firstInvalid) {
      event.currentTarget.elements.namedItem(firstInvalid)?.focus();
      return;
    }
    const payload = {
      ...changes,
      nom: trimOuterWhitespace(values.nom),
      prenom: trimOuterWhitespace(values.prenom),
      telephone, filiere, niveau: values.niveau.trim(),
    };
    setSaving(true);
    try {
      const updated = await modifierProfilEtudiant(payload);
      setProfile(updated); setValues(updated); setEditing(false); setSuccess(true);
    } catch (requestError) {
      setFieldErrors(getFieldErrors(requestError)); setError(getProfilErrorMessage(requestError));
    } finally { setSaving(false); }
  }

  const initials = profile ? `${profile.prenom.trim().charAt(0)}${profile.nom.trim().charAt(0)}`.toLocaleUpperCase('fr-FR') : '';

  return <section className="content-section profile-section">
    <div className="page-heading"><div><p className="eyebrow">Espace étudiant</p><h1>Mon profil</h1><p className="page-intro">Consultez et mettez à jour vos informations personnelles.</p></div></div>
    {loading ? <LoadingMessage>Chargement du profil…</LoadingMessage> : error && !profile ? <BackendError message={error} /> : profile && <>
    {editing ? <form className="profile-card profile-form" onSubmit={saveProfile} noValidate>
      <h2>Modifier mon profil</h2>
      <p className="form-hint">Les nouveaux champs sont facultatifs. Si vous laissez un nouveau champ vide, sa valeur déjà enregistrée sera conservée.</p>
      {FIELD_GROUPS.map(({ title, fields }) => <fieldset className="profile-fieldset" key={title} disabled={saving}>
        <legend>{title}</legend>
        <div className="profile-fields">
          {fields.map((field) => <StudentFormField key={field.name} field={field} prefix="profil"
            value={values[field.name]} error={fieldErrors[field.name]} onChange={updateField} />)}
        </div>
      </fieldset>)}
      <BackendError message={error} />
      <div className="form-actions"><button className="secondary-button" type="button" disabled={saving} onClick={cancelEdit}>Annuler</button><button className="primary-button form-submit" type="submit" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button></div>
    </form> : <article className="profile-card">
      <div className="profile-identity"><div className="profile-avatar" aria-hidden="true">{initials || 'É'}</div><div><h2>{profile.prenom} {profile.nom}</h2><p>{profile.email}</p></div></div>
      {success && <p className="profile-success" role="status">Profil mis à jour</p>}
      <dl className="profile-details">{DISPLAY_FIELDS.map(({ name, label, multiline }) => <div key={name} className={multiline ? 'profile-field-wide' : undefined}>
        <dt>{label}</dt><dd className="student-record-text">{profile[name] || 'Non renseigné'}</dd>
      </div>)}</dl>
      <button type="button" className="primary-button profile-edit-button" onClick={beginEdit}>Modifier mon profil</button>
      <Link className="profile-stage-link" to="/etudiant/candidatures?statut=TERMINEE">Voir mes stages terminés</Link>
    </article>}
    <ProfilCvSection initialProfile={profile} />
    </>}
  </section>;
}
