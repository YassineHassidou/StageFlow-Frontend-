import { useEffect, useRef } from 'react';
import { telechargerConventionCandidature } from '../api/conventionApi.js';
import { formatStageDate } from '../api/stageDates.js';
import ConventionDownloadButton from './ConventionDownloadButton.jsx';
import ConventionEnvoiSuivi from './ConventionEnvoiSuivi.jsx';
import EvaluationDetails from './EvaluationDetails.jsx';
import OffreCapacity from './OffreCapacity.jsx';
import StatutBadge from './StatutBadge.jsx';

const ETUDIANT_MESSAGES = {
  ACCEPTEE: 'Votre candidature a été acceptée par l’entreprise. Votre stage est en attente de confirmation administrative.',
  EN_COURS: 'Votre stage a été confirmé par l’administration.',
  TERMINEE: 'Votre stage est terminé.',
};

export default function CandidatureDetails({ candidature, entreprise = false, admin = false, capacite = candidature, onClose }) {
  const dialog = useRef(null);
  const title = useRef(null);

  useEffect(() => {
    if (dialog.current && !dialog.current.open) {
      dialog.current.showModal();
      title.current.focus({ preventScroll: true });
      dialog.current.scrollTop = 0;
    }
  }, []);

  const { motivation, statut } = candidature;
  const message = Object.hasOwn(ETUDIANT_MESSAGES, statut) ? ETUDIANT_MESSAGES[statut] : null;
  const stageConfirme = ['EN_COURS', 'TERMINEE'].includes(statut);
  const conventionAssociee = candidature.conventionAssociee === true;
  return <dialog ref={dialog} className="confirm-modal candidature-details" aria-labelledby="candidature-details-title" onClose={onClose}>
    <h2 ref={title} tabIndex={-1} id="candidature-details-title">Détails de la candidature</h2>
    <p>{candidature.offreTitre}</p>
    {!entreprise && !admin && message && <p>{message}</p>}
    <dl className="profile-details candidature-details-list">
      {(entreprise || admin) && <>
        <div><dt>Étudiant</dt><dd>{candidature.etudiantPrenom} {candidature.etudiantNom}</dd></div>
        <div><dt>Filière</dt><dd>{candidature.etudiantFiliere || 'Non renseignée'}</dd></div>
        <div><dt>Adresse e-mail</dt><dd>{candidature.etudiantEmail}</dd></div>
        {entreprise && <>
          <div><dt>Téléphone</dt><dd>{candidature.etudiantTelephone || 'Non renseigné'}</dd></div>
          <div className="profile-field-wide"><dt>Diplômes du profil</dt><dd className="student-record-text">{candidature.diplomes || 'Non renseignés'}</dd></div>
          {candidature.diplome && <div className="profile-field-wide"><dt>Diplôme déclaré lors du dépôt</dt><dd className="student-record-text">{candidature.diplome}</dd></div>}
        </>}
      </>}
      {candidature.nomEntreprise && <div><dt>Entreprise</dt><dd>{candidature.nomEntreprise}</dd></div>}
      <div><dt>Statut</dt><dd><StatutBadge statut={candidature.statut} /></dd></div>
      <div><dt>Candidature déposée le</dt><dd>{formatStageDate(candidature.dateCandidature)}</dd></div>
      <div><dt>Début prévu</dt><dd>{formatStageDate(candidature.dateDebut)}</dd></div>
      <div><dt>Fin prévue</dt><dd>{formatStageDate(candidature.dateFin)}</dd></div>
      <div><dt>Confirmation administrative</dt><dd>{formatStageDate(candidature.dateConfirmation)}</dd></div>
      {(entreprise || admin) && <div><dt>Capacité de l’offre</dt><dd><OffreCapacity offre={capacite} /></dd></div>}
      {!admin && <>
      <div className="profile-field-wide"><dt>Motivation</dt><dd className="student-record-text">{motivation?.trim() ? motivation : 'Motivation non renseignée'}</dd></div>
      <div className="profile-field-wide">
        <dt>{candidature.sourceCv === 'PROFIL' ? 'CV de profil'
          : candidature.sourceCv === 'CANDIDATURE' ? 'CV spécifique à cette candidature' : 'CV'}</dt>
        <dd className="student-record-text">{candidature.aCv ? candidature.cvNomOriginal || 'CV disponible' : 'CV indisponible'}</dd>
        {candidature.aCv && candidature.sourceCv === 'PROFIL' && <dd className="form-hint">Version actuelle du CV de profil.</dd>}
      </div>
      </>}
    </dl>
    {(stageConfirme || (!admin && statut === 'ACCEPTEE')) && <section className="candidature-convention">
      <h3>Convention de stage</h3>
      {stageConfirme && conventionAssociee && !admin
        ? <ConventionDownloadButton telecharger={() => telechargerConventionCandidature(candidature.id)}
          fallback={`Convention_Stage_${candidature.id}.pdf`}
          label={entreprise ? 'Télécharger la convention' : 'Télécharger ma convention'} />
        : <p className="form-hint">{!stageConfirme ? 'La convention sera accessible après confirmation administrative du stage.'
          : conventionAssociee ? 'Une convention est associée à ce stage.'
            : 'Aucune convention n’est associée à ce stage.'}</p>}
    </section>}
    {admin && <section className="candidature-convention convention-envoi-details">
      <h3>Suivi de l’envoi de la convention</h3>
      <ConventionEnvoiSuivi candidature={candidature} />
    </section>}
    {statut === 'TERMINEE' && <EvaluationDetails evaluation={candidature.evaluation} dateFinReelle={candidature.dateFinReelle} />}
    <form method="dialog" className="modal-actions">
      <button type="submit" className="secondary-button">Fermer</button>
    </form>
  </dialog>;
}
