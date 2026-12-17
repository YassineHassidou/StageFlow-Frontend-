import { useEffect, useId, useRef, useState } from 'react';
import { getEvaluationErrorMessage, getFieldErrors } from '../api/apiError.js';
import { formatStageDate } from '../api/stageDates.js';
import BackendError from './BackendError.jsx';

const LIMITE_COMMENTAIRE = 5000;
const longueurFrancaise = new Intl.NumberFormat('fr-FR');

function erreurNote(saisie, saisieInvalide) {
  if (saisieInvalide) return 'La note doit être un nombre entier.';
  if (!saisie.trim()) return 'La note est obligatoire.';
  const note = Number(saisie);
  if (!/^-?\d+$/.test(saisie) || !Number.isInteger(note)) return 'La note doit être un nombre entier.';
  if (note < 0 || note > 20) return 'La note doit être comprise entre 0 et 20.';
  return '';
}

export default function EvaluationModal({ candidature, loading, returnFocusRef, onCancel, onSubmit }) {
  const dialog = useRef(null);
  const noteInput = useRef(null);
  const titleId = useId();
  const [note, setNote] = useState('');
  const [commentaire, setCommentaire] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement;
    element.showModal();
    noteInput.current.focus();
    return () => {
      element.close();
      window.requestAnimationFrame(() => {
        if (element.isConnected || document.querySelector('dialog[open]')) return;
        if (opener?.isConnected && !opener.disabled) opener.focus();
        else returnFocusRef.current?.focus();
      });
    };
  }, [returnFocusRef]);

  function modifierChamp(name, setValue, value) {
    setValue(value);
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
    setError('');
  }

  async function soumettre(event) {
    event.preventDefault();
    if (loading) return;
    const form = event.currentTarget;
    const errors = {
      note: erreurNote(note, noteInput.current.validity.badInput),
      commentaire: commentaire.length > LIMITE_COMMENTAIRE ? 'Le commentaire ne doit pas dépasser 5 000 caractères.' : '',
    };
    setFieldErrors(errors);
    setError('');
    const champInvalide = Object.keys(errors).find((name) => errors[name]);
    if (champInvalide) {
      form.elements.namedItem(champInvalide)?.focus();
      return;
    }

    try {
      await onSubmit({ note: Number(note), commentaire: commentaire.trim() ? commentaire : null });
    } catch (requestError) {
      const errorsReponse = getFieldErrors(requestError);
      setFieldErrors(errorsReponse);
      setError(getEvaluationErrorMessage(requestError));
      const champ = ['note', 'commentaire'].find((name) => errorsReponse[name]);
      if (champ) form.elements.namedItem(champ)?.focus();
    }
  }

  const noteErrorId = `${titleId}-note-erreur`;
  const commentaireErrorId = `${titleId}-commentaire-erreur`;
  return <dialog ref={dialog} className="confirm-modal stage-confirmation evaluation-modal" aria-labelledby={titleId} onCancel={(event) => {
    event.preventDefault();
    if (!loading) onCancel();
  }}>
    <h2 id={titleId}>Terminer et évaluer le stage</h2>
    <dl className="profile-details candidature-details-list">
      <div><dt>Stagiaire</dt><dd>{candidature.etudiantPrenom} {candidature.etudiantNom}</dd></div>
      <div><dt>Offre</dt><dd>{candidature.offreTitre}</dd></div>
      {candidature.etudiantFiliere && <div className="profile-field-wide"><dt>Filière</dt><dd>{candidature.etudiantFiliere}</dd></div>}
      <div><dt>Début prévu</dt><dd>{formatStageDate(candidature.dateDebut)}</dd></div>
      <div><dt>Fin prévue</dt><dd>{formatStageDate(candidature.dateFin)}</dd></div>
    </dl>
    <form className="evaluation-form" onSubmit={soumettre} noValidate aria-busy={loading}>
      <BackendError message={error} />
      <div className="form-field">
        <label htmlFor={`${titleId}-note`}>Note du stagiaire</label>
        <div className="evaluation-note">
          <input type="number" id={`${titleId}-note`} name="note" min="0" max="20" step="1" required ref={noteInput}
            value={note} readOnly={loading} aria-invalid={Boolean(fieldErrors.note)}
            aria-describedby={`${titleId}-note-aide${fieldErrors.note ? ` ${noteErrorId}` : ''}`}
            onChange={(event) => modifierChamp('note', setNote, event.target.value)} />
          <span>/ 20</span>
        </div>
        <p className="form-hint" id={`${titleId}-note-aide`}>Saisissez une note entière comprise entre 0 et 20.</p>
        {fieldErrors.note && <p className="field-error" role="alert" id={noteErrorId}>{fieldErrors.note}</p>}
      </div>
      <div className="form-field">
        <label htmlFor={`${titleId}-commentaire`}>Commentaire de l’évaluation <span className="form-hint">(facultatif)</span></label>
        <textarea id={`${titleId}-commentaire`} name="commentaire" rows="4" value={commentaire} readOnly={loading}
          placeholder="Décrivez les compétences, l’implication et les progrès du stagiaire pendant son stage."
          aria-invalid={Boolean(fieldErrors.commentaire)}
          aria-describedby={`${titleId}-compteur${fieldErrors.commentaire ? ` ${commentaireErrorId}` : ''}`}
          onChange={(event) => modifierChamp('commentaire', setCommentaire, event.target.value)} />
        <p id={`${titleId}-compteur`} className="form-hint evaluation-counter">
          {longueurFrancaise.format(commentaire.length)} / {longueurFrancaise.format(LIMITE_COMMENTAIRE)} caractères
        </p>
        {fieldErrors.commentaire && <p className="field-error" role="alert" id={commentaireErrorId}>{fieldErrors.commentaire}</p>}
      </div>
      <p className="form-hint">La validation de cette évaluation terminera le stage. La note et le commentaire ne pourront plus être modifiés.</p>
      <div className="modal-actions">
        <button className="secondary-button" type="button" disabled={loading} onClick={onCancel}>Annuler</button>
        <button className="primary-button form-submit" type="submit" disabled={loading}>
          {loading ? 'Enregistrement en cours…' : 'Valider l’évaluation et terminer le stage'}
        </button>
      </div>
    </form>
  </dialog>;
}
