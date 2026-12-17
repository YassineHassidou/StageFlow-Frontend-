import { useEffect, useRef, useState } from 'react';
import { getProfilEtudiant } from '../api/profilApi.js';
import { postuler } from '../api/candidaturesApi.js';
import { CV_FILE_ACCEPT, formatFileSize, validateCv } from '../api/cvFile.js';
import { getApiErrorMessage, getFieldErrors, getProfilErrorMessage } from '../api/apiError.js';
import { IDENTITY_FIELDS, prepareIdentity, trimOuterWhitespace } from '../api/identiteEtudiant.js';
import BackendError from './BackendError.jsx';
import LoadingMessage from './LoadingMessage.jsx';
import StudentFormField from './StudentFormField.jsx';
import LandingIcon from './landing/LandingIcon.jsx';

const { nom, prenom, cne, cni, diplomes, province, ville, dateNaissance, lieuNaissance } = IDENTITY_FIELDS;
const PERSONAL_FIELDS = [nom, prenom, cne, cni, dateNaissance, lieuNaissance, province, ville];
const MOTIVATION_FIELD = { name: 'motivation', label: 'Votre motivation', multiline: true, required: true };
const DIPLOMA_FIELD = { name: 'diplome', limit: 255, label: 'Diplôme de candidature (facultatif)' };
const MIN_MOTIVATION = 20;
const MAX_MOTIVATION = 3000;

export default function CandidatureForm({ offreId, onCancel, onSubmitted }) {
  const [profile, setProfile] = useState(null);
  const [profileError, setProfileError] = useState('');
  const [profileLoad, setProfileLoad] = useState(0);
  const [values, setValues] = useState({});
  const [specificCv, setSpecificCv] = useState(false);
  const [cv, setCv] = useState(null);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const submitting = useRef(false);
  const profileRequest = useRef(null);

  useEffect(() => {
    let active = true;
    profileRequest.current ??= getProfilEtudiant();
    profileRequest.current.then((result) => {
      if (active) { setProfile(result); setValues(result); }
    }).catch((requestError) => {
      if (active) setProfileError(getProfilErrorMessage(requestError));
    });
    return () => { active = false; };
  }, [profileLoad]);

  function updateField(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  function updateCv(file) {
    setCv(file);
    setErrors((current) => ({ ...current, cv: file ? validateCv(file) : undefined }));
  }

  function selectCvMode(useSpecificCv) {
    setSpecificCv(useSpecificCv);
    updateCv(null);
  }

  const motivationLength = trimOuterWhitespace(values.motivation).length;
  const usesProfileCv = profile?.aCvProfil && !specificCv;

  async function submit(event) {
    event.preventDefault();
    if (!profile || submitting.current) return;
    const { changes, errors: validation } = prepareIdentity(values, profile, true);
    if (motivationLength < MIN_MOTIVATION || motivationLength > MAX_MOTIVATION) {
      validation.motivation = 'La motivation doit contenir entre 20 et 3 000 caractères.';
    }
    if (trimOuterWhitespace(values.diplome).length > DIPLOMA_FIELD.limit) {
      validation.diplome = 'Le diplôme ne doit pas dépasser 255 caractères.';
    }
    const fileError = usesProfileCv ? '' : validateCv(cv);
    if (fileError) validation.cv = fileError;
    setErrors(validation);
    setError('');
    const firstInvalid = Object.keys(validation)[0];
    if (firstInvalid) {
      event.currentTarget.elements.namedItem(firstInvalid)?.focus();
      return;
    }

    submitting.current = true;
    setSending(true);
    try {
      const application = await postuler(offreId, {
        cv: usesProfileCv ? null : cv, motivation: values.motivation, diplome: values.diplome, identityChanges: changes,
      });
      onSubmitted(application);
    } catch (requestError) {
      const { status, data } = requestError?.response ?? {};
      const fieldErrors = getFieldErrors(requestError);
      if (status === 409 && Object.keys(fieldErrors).length === 0) {
        onSubmitted(null, true);
      } else if (requestError?.code === 'MULTIPART_TOO_LARGE' || status === 413) {
        setErrors({ cv: requestError?.code === 'MULTIPART_TOO_LARGE' ? requestError.message : 'La candidature complète dépasse 6 Mo.' });
      } else {
        setErrors(fieldErrors);
        if (status === 409) setError(data?.message || 'Un identifiant est déjà utilisé.');
        else if (!fieldErrors.cv || Object.keys(fieldErrors).length > 1) setError(getApiErrorMessage(requestError));
      }
    } finally {
      submitting.current = false;
      setSending(false);
    }
  }

  if (!profile) return <section className="application-form">
    <h2>Votre candidature</h2>
    {profileError ? <BackendError message={profileError} /> : <LoadingMessage>Chargement du profil…</LoadingMessage>}
    <div className="application-actions">
      <button className="secondary-button" type="button" onClick={onCancel}>Annuler</button>
      {profileError && <button className="primary-button apply-button" type="button" onClick={() => {
        profileRequest.current = null;
        setProfileError(''); setProfileLoad((current) => current + 1);
      }}>Réessayer</button>}
    </div>
  </section>;

  const cvError = Array.isArray(errors.cv) ? errors.cv.join(' ') : errors.cv;

  return <form className="application-form" onSubmit={submit} noValidate>
    <h2>Votre candidature</h2>
    <p className="form-hint">Les modifications de vos informations personnelles seront également enregistrées dans votre profil après l’envoi de votre candidature. Un champ d’identité laissé vide reprend la valeur déjà enregistrée.</p>
    <fieldset className="profile-fieldset" disabled={sending}>
      <legend>Informations personnelles</legend>
      <div className="profile-fields">{PERSONAL_FIELDS.map((field) => <StudentFormField key={field.name}
        field={field} prefix="candidature" value={values[field.name]} error={errors[field.name]} onChange={updateField} />)}</div>
    </fieldset>
    <fieldset className="profile-fieldset" disabled={sending}>
      <legend>Informations académiques</legend>
      <StudentFormField field={diplomes} prefix="candidature" value={values.diplomes} error={errors.diplomes} onChange={updateField} />
    </fieldset>
    <fieldset className="profile-fieldset application-fields" disabled={sending}>
      <legend>Ma candidature</legend>
      <StudentFormField field={MOTIVATION_FIELD} prefix="candidature" value={values.motivation} error={errors.motivation} onChange={updateField}
        hint={<div className="motivation-hint"><span>De 20 à 3 000 caractères, hors espaces en début et en fin.</span><span>{motivationLength} / 3000 caractères</span></div>} />
      <fieldset className="profile-fieldset candidature-cv" aria-describedby={cvError ? 'candidature-cv-erreur' : undefined}>
        <legend>Curriculum vitæ (CV)</legend>
        {profile.aCvProfil ? <div className="candidature-cv-options">
          <label className="candidature-cv-option">
            <input type="radio" name="choix-cv" value="PROFIL" checked={usesProfileCv} onChange={() => selectCvMode(false)}
              aria-labelledby="cv-profil-label" aria-describedby="cv-profil-nom cv-profil-aide" />
            <span className="profile-cv-icon"><LandingIcon name="file" size={19} /></span>
            <span className="candidature-cv-option-text">
              <strong id="cv-profil-label">Utiliser mon CV de profil</strong>
              <span id="cv-profil-nom" className="profile-cv-name">{profile.cvProfilNomOriginal || 'CV du profil'}</span>
              <span id="cv-profil-aide" className="form-hint">L’entreprise pourra consulter votre CV de profil actuel. Si vous le remplacez ultérieurement, elle aura accès à la nouvelle version.</span>
            </span>
          </label>
          <label className="candidature-cv-option">
            <input type="radio" name="choix-cv" value="CANDIDATURE" checked={!usesProfileCv} onChange={() => selectCvMode(true)}
              aria-labelledby="cv-specifique-label" aria-describedby="cv-specifique-aide" />
            <span className="candidature-cv-option-text">
              <strong id="cv-specifique-label">Joindre un autre CV</strong>
              <span id="cv-specifique-aide" className="form-hint">Ce CV sera utilisé uniquement pour cette candidature. Votre CV de profil restera inchangé.</span>
            </span>
          </label>
        </div> : <p className="form-hint">Vous ne possédez pas encore de CV dans votre profil. Veuillez joindre un CV pour postuler à cette offre.</p>}
        {!usesProfileCv && <div className="form-field profile-cv-picker">
          <label htmlFor="candidature-cv">Choisir un fichier (obligatoire)</label>
          <input id="candidature-cv" name="cv" className="file-input" type="file" accept={CV_FILE_ACCEPT} required
            onChange={(event) => { const file = event.target.files?.[0]; if (file) updateCv(file); event.target.value = ''; }}
            aria-invalid={Boolean(cvError)} aria-describedby={cvError ? 'candidature-cv-aide candidature-cv-erreur' : 'candidature-cv-aide'} />
          <span id="candidature-cv-aide" className="form-hint">PDF, DOC ou DOCX, 5 Mo maximum.</span>
          {cv && <div className="selected-file profile-cv-selection"><span className="profile-cv-name">{cv.name} · {formatFileSize(cv.size)}</span><button type="button" className="text-button" onClick={() => updateCv(null)}>Retirer la sélection</button></div>}
          {cvError && <span id="candidature-cv-erreur" className="field-error" role="alert">{cvError}</span>}
        </div>}
        {usesProfileCv && cvError && <span id="candidature-cv-erreur" className="field-error" role="alert">{cvError}</span>}
      </fieldset>
      <StudentFormField field={DIPLOMA_FIELD} prefix="candidature" value={values.diplome} error={errors.diplome} onChange={updateField} />
    </fieldset>
    <BackendError message={error} />
    <div className="application-actions">
      <button className="secondary-button" type="button" disabled={sending} onClick={onCancel}>Annuler</button>
      <button className="primary-button apply-button" type="submit" disabled={sending}>{sending ? 'Envoi…' : 'Envoyer ma candidature'}</button>
    </div>
  </form>;
}
