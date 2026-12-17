import { useEffect, useId, useRef, useState } from 'react';
import { getAdminErrorMessage, getFieldErrors } from '../api/apiError.js';
import AdminUserRoleBadge, { nomUtilisateurAdmin } from './AdminUserRoleBadge.jsx';
import BackendError from './BackendError.jsx';
import UserStatusBadge from './UserStatusBadge.jsx';

const FIELDS = [
  { name: 'email', label: 'Adresse e-mail', type: 'email', autoComplete: 'off' },
  { name: 'motDePasse', label: 'Nouveau mot de passe', type: 'password', autoComplete: 'new-password',
    hint: 'Laissez ce champ vide pour conserver le mot de passe actuel.' },
  { name: 'confirmationMotDePasse', label: 'Confirmer le nouveau mot de passe', type: 'password', autoComplete: 'new-password' },
];

function validerIdentifiants({ email, motDePasse, confirmationMotDePasse }, emailActuel) {
  const errors = {};
  if (!email) errors.email = 'L’adresse e-mail est obligatoire.';
  else if (email.length > 255) errors.email = 'L’adresse e-mail ne doit pas dépasser 255 caractères.';
  else if (email !== emailActuel && !/^(?:"[^"]+"|[^@\s]+)@[^@\s]+$/u.test(email)) errors.email = 'L’adresse e-mail est invalide.';

  if (motDePasse !== '') {
    if (/^[\p{Z}\t-\r\u001c-\u001f]+$/u.test(motDePasse)) errors.motDePasse = 'Le mot de passe ne peut pas être composé uniquement de blancs.';
    else if (motDePasse.length < 8) errors.motDePasse = 'Le mot de passe doit contenir au moins 8 caractères.';
    else if (new TextEncoder().encode(motDePasse).length > 72) errors.motDePasse = 'Le mot de passe ne doit pas dépasser 72 octets UTF-8.';
    if (confirmationMotDePasse === '') errors.confirmationMotDePasse = 'La confirmation du mot de passe est obligatoire.';
    else if (motDePasse !== confirmationMotDePasse) errors.confirmationMotDePasse = 'Les mots de passe ne correspondent pas.';
  } else if (confirmationMotDePasse !== '') {
    errors.confirmationMotDePasse = 'Saisissez un nouveau mot de passe avant de le confirmer.';
  }
  return errors;
}

export default function AdminUserEditModal({ user, loading, returnFocusRef, onCancel, onSubmit }) {
  const dialog = useRef(null);
  const emailInput = useRef(null);
  const titleId = useId();
  const [valeurs, setValeurs] = useState({ email: user.email, motDePasse: '', confirmationMotDePasse: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement;
    element.showModal();
    emailInput.current.focus();
    return () => {
      element.close();
      window.requestAnimationFrame(() => {
        if (element.isConnected || document.querySelector('dialog[open]')) return;
        if (opener?.isConnected && !opener.disabled) opener.focus();
        else returnFocusRef.current?.focus();
      });
    };
  }, [returnFocusRef]);

  function modifierChamp(name, value) {
    setValeurs((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined,
      ...(name === 'motDePasse' ? { confirmationMotDePasse: undefined } : {}) }));
    setError('');
  }

  async function enregistrer(event) {
    event.preventDefault();
    if (loading) return;
    const form = event.currentTarget;
    const payload = { ...valeurs, email: valeurs.email.trim() };
    const validation = validerIdentifiants(payload, user.email);
    setError('');
    setFieldErrors(validation);
    const premierChamp = FIELDS.find(({ name }) => validation[name]);
    if (premierChamp) {
      form.elements.namedItem(premierChamp.name)?.focus();
      return;
    }
    try {
      await onSubmit(payload);
    } catch (requestError) {
      const errors = getFieldErrors(requestError);
      setFieldErrors(errors);
      const champ = FIELDS.find(({ name }) => errors[name]);
      if (champ) form.elements.namedItem(champ.name)?.focus();
      else setError(getAdminErrorMessage(requestError));
    }
  }

  return <dialog ref={dialog} className="confirm-modal stage-confirmation admin-user-edit" aria-labelledby={titleId}
    onCancel={(event) => {
      event.preventDefault();
      if (!loading) onCancel();
    }}>
    <h2 id={titleId}>Modifier les identifiants</h2>
    <p>{nomUtilisateurAdmin(user)}</p>
    <div className="admin-user-summary"><AdminUserRoleBadge role={user.role} /><UserStatusBadge actif={user.actif} /></div>
    <form className="admin-user-edit-form" onSubmit={enregistrer} noValidate aria-busy={loading}>
      <BackendError message={error} />
      {FIELDS.map(({ name, label, type, autoComplete, hint }) => {
        const id = `${titleId}-${name}`;
        const fieldError = fieldErrors[name];
        return <div className="form-field" key={name}>
          <label htmlFor={id}>{label}</label>
          <input id={id} name={name} type={type} autoComplete={autoComplete}
            ref={name === 'email' ? emailInput : undefined} value={valeurs[name]} readOnly={loading}
            required={name === 'email' || (name === 'confirmationMotDePasse' && valeurs.motDePasse !== '')}
            aria-invalid={Boolean(fieldError)} aria-describedby={[
              hint && `${id}-aide`, fieldError && `${id}-erreur`,
            ].filter(Boolean).join(' ') || undefined}
            onChange={(event) => modifierChamp(name, event.target.value)} />
          {hint && <p className="form-hint" id={`${id}-aide`}>{hint}</p>}
          {fieldError && <p className="field-error" role="alert" id={`${id}-erreur`}>
            {Array.isArray(fieldError) ? fieldError.join(' ') : fieldError}
          </p>}
        </div>;
      })}
      <p className="form-hint">La modification des identifiants déconnectera l’utilisateur de ses sessions actuelles.
        {!user.actif && ' Le compte restera bloqué.'}</p>
      <div className="modal-actions">
        <button className="secondary-button" type="button" disabled={loading} onClick={onCancel}>Annuler</button>
        <button className="primary-button form-submit" type="submit" disabled={loading}>
          {loading ? 'Enregistrement…' : 'Enregistrer les modifications'}
        </button>
      </div>
    </form>
  </dialog>;
}
