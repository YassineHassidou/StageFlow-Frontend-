import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { accepterCandidature, getCandidaturesEntreprise, refuserCandidature, terminerStage } from '../api/candidaturesApi.js';
import { getMesOffres } from '../api/offresApi.js';
import { getCandidatureErrorMessage, getEvaluationErrorMessage } from '../api/apiError.js';
import { hasCandidatureCvMetadata, hasCandidatureStageMetadata, hasOffreCapacity, isInvalidApiResponse, objectArrayOrThrow } from '../api/responseGuards.js';
import { formatStageDate } from '../api/stageDates.js';
import BackendError from '../components/BackendError.jsx';
import CandidatureDetails from '../components/CandidatureDetails.jsx';
import CandidatureCvButton from '../components/CandidatureCvButton.jsx';
import CandidatureStatusFilter from '../components/CandidatureStatusFilter.jsx';
import ConfirmationModal from '../components/ConfirmationModal.jsx';
import EvaluationModal from '../components/EvaluationModal.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import OffreCapacity from '../components/OffreCapacity.jsx';
import StatutBadge from '../components/StatutBadge.jsx';

export default function EntrepriseCandidaturesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const offreId = searchParams.get('offreId') || '';
  const statut = searchParams.get('statut') || '';
  const query = JSON.stringify([offreId, statut]);
  const [offres, setOffres] = useState([]);
  const [candidatures, setCandidatures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadedQuery, setLoadedQuery] = useState(null);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [decision, setDecision] = useState(null);
  const [evaluationTarget, setEvaluationTarget] = useState(null);
  const [modalError, setModalError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState('');
  const mutation = useRef(false);
  const filterRef = useRef(null);
  const [cvError, setCvError] = useState('');
  const [detailsId, setDetailsId] = useState(null);
  const details = candidatures.find((item) => item.id === detailsId);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([getCandidaturesEntreprise(offreId, statut), getMesOffres()])
      .then(([applications, companyOffers]) => {
        if (!active) return;
        setCandidatures(objectArrayOrThrow(applications).filter((item) => item.id != null && item.offreId != null
          && typeof item.etudiantNom === 'string' && typeof item.etudiantPrenom === 'string'
          && (item.etudiantFiliere == null || typeof item.etudiantFiliere === 'string') && typeof item.etudiantEmail === 'string'
          && typeof item.offreTitre === 'string' && typeof item.dateCandidature === 'string'
          && typeof item.statut === 'string' && (item.etudiantTelephone == null || typeof item.etudiantTelephone === 'string')
          && hasCandidatureCvMetadata(item) && hasCandidatureStageMetadata(item)
          && [item.motivation, item.diplomes, item.diplome].every((value) => value == null || typeof value === 'string')));
        setOffres(objectArrayOrThrow(companyOffers).filter((item) => item.id != null && typeof item.titre === 'string'));
      })
      .catch((requestError) => { if (active) setError(isInvalidApiResponse(requestError) ? 'La réponse reçue pour les candidatures ou les offres est invalide.' : getCandidatureErrorMessage(requestError)); })
      .finally(() => { if (active) { setLoadedQuery(query); setLoading(false); } });
    return () => { active = false; };
  }, [offreId, statut, query, revision]);

  function filtrer(prochaineOffre, prochainStatut) {
    if (prochaineOffre === offreId && prochainStatut === statut) return;
    setDetailsId(null);
    setActionError(''); setCvError(''); setSuccess('');
    const params = {};
    if (prochaineOffre) params.offreId = prochaineOffre;
    if (prochainStatut) params.statut = prochainStatut;
    setSearchParams(params);
  }

  function recharger() {
    setLoading(true);
    setRevision((current) => current + 1);
  }

  function updateCandidature(id, changes) {
    setCandidatures((current) => current.map((item) => item.id === id ? { ...item, ...changes } : item));
  }

  function demanderDecision(candidature, refus) {
    setModalError('');
    setDecision({ candidature, refus, query });
  }

  async function traiterCandidature() {
    if (!decision || decision.query !== query || mutation.current) return;
    const { candidature, refus } = decision;
    mutation.current = true;
    setProcessing(true);
    setActionError(''); setModalError(''); setSuccess('');
    try {
      if (refus) await refuserCandidature(candidature.id);
      else await accepterCandidature(candidature.id);
      setDecision(null);
      setSuccess(refus ? 'Candidature refusée.' : 'Candidature acceptée. En attente de confirmation administrative.');
      recharger();
    } catch (requestError) {
      const message = getCandidatureErrorMessage(requestError);
      if ([404, 409].includes(requestError?.response?.status)) {
        setDecision(null); setActionError(message); recharger();
      } else setModalError(message);
    } finally {
      mutation.current = false;
      setProcessing(false);
    }
  }

  async function enregistrerEvaluation(evaluation) {
    if (evaluationTarget?.query !== query || mutation.current) return;
    mutation.current = true;
    setProcessing(true);
    setSuccess('');
    setActionError('');
    try {
      await terminerStage(evaluationTarget.candidature.id, evaluation);
      setEvaluationTarget(null);
      setSuccess('Le stage a été terminé et l’évaluation a été enregistrée avec succès.');
      recharger();
    } catch (requestError) {
      const status = requestError?.response?.status;
      if (status === 400 || status === 415) throw requestError;
      const message = getEvaluationErrorMessage(requestError);
      setEvaluationTarget(null);
      setActionError(!status || status >= 500
        ? `${message} Consultez le statut actualisé du stage avant de réessayer.`
        : message);
      // Le résultat du POST peut être incertain. La liste rechargée détermine les actions disponibles.
      recharger();
    } finally {
      mutation.current = false;
      setProcessing(false);
    }
  }

  const chargement = loading || loadedQuery !== query;
  const offresParId = new Map(offres.map((offre) => [String(offre.id), offre]));

  return <section className="content-section">
    <div className="page-heading page-heading-row">
      <div><p className="eyebrow">Espace entreprise</p><h1>Candidatures reçues</h1><p className="page-intro">Consultez les profils et répondez aux candidatures.</p></div>
      <div className="stage-filters"><label className="offer-filter">Filtrer par offre
        <select ref={filterRef} value={offreId} disabled={processing} onChange={(event) => filtrer(event.target.value, statut)}>
          <option value="">Toutes les offres</option>
          {offres.map((offre) => <option key={offre.id} value={offre.id}>{offre.titre}</option>)}
        </select>
      </label>
      <CandidatureStatusFilter value={statut} onChange={(value) => filtrer(offreId, value)} allLabel="Tous les statuts" disabled={processing} />
      {(offreId || statut) && <button type="button" className="secondary-button" disabled={processing} onClick={() => filtrer('', '')}>Réinitialiser les filtres</button>}
      </div>
    </div>
    <BackendError message={actionError || cvError} />
    <BackendError message={error} />
    {success && <p className="profile-success stage-notice" role="status">{success}</p>}
    {!chargement && error && <button type="button" className="secondary-button" onClick={recharger}>Réessayer</button>}
    {chargement ? <LoadingMessage>Chargement des candidatures…</LoadingMessage> : !error && (candidatures.length ? <div className="table-wrap"><table className="applications-table company-applications-table">
      <thead><tr><th>Étudiant</th><th>Filière</th><th>Offre</th><th>Date</th><th>CV</th><th>Statut</th><th>Détails</th><th>Actions</th></tr></thead>
      <tbody>{candidatures.map((candidature) => {
        const offre = offresParId.get(String(candidature.offreId));
        const capacite = hasOffreCapacity(candidature) ? candidature : offre;
        const blocage = offre?.statut === 'FERMEE' ? 'Cette offre est clôturée.'
          : capacite?.placesRestantes === 0 ? 'Toutes les places de cette offre sont déjà attribuées.'
          : offre?.statut !== 'OUVERTE' || !hasOffreCapacity(capacite) ? 'Les informations de cette offre sont indisponibles.' : '';
        return <tr key={candidature.id}>
        <td className="table-title">{candidature.etudiantPrenom} {candidature.etudiantNom}<span className="student-email">{candidature.etudiantEmail}</span>{candidature.etudiantTelephone && <span className="student-email">{candidature.etudiantTelephone}</span>}</td>
        <td>{candidature.etudiantFiliere || 'Non renseignée'}</td><td className="table-title">{candidature.offreTitre}<OffreCapacity offre={capacite} /></td><td><time dateTime={candidature.dateCandidature}>{formatStageDate(candidature.dateCandidature)}</time></td>
        <td><CandidatureCvButton candidature={candidature} onUpdate={updateCandidature} onError={setCvError} /></td>
        <td><StatutBadge statut={candidature.statut} /></td>
        <td><button className="text-button" type="button" onClick={() => setDetailsId(candidature.id)} aria-label={`Voir les détails de la candidature de ${candidature.etudiantPrenom} ${candidature.etudiantNom}`}>Voir les détails</button></td>
        <td>{candidature.statut === 'EN_ATTENTE' ? <div className="stage-decision"><div className="decision-actions">
          <button type="button" className="accept-button" disabled={processing || Boolean(blocage)} aria-describedby={blocage ? `blocage-${candidature.id}` : undefined} onClick={() => demanderDecision(candidature, false)}>Accepter</button>
          <button type="button" className="refuse-button" disabled={processing} onClick={() => demanderDecision(candidature, true)}>Refuser</button>
        </div>{blocage && <p className="form-hint" id={`blocage-${candidature.id}`}>{blocage}</p>}</div>
          : candidature.statut === 'EN_COURS' && candidature.evaluation == null
            ? <div className="stage-decision">
              <span className="muted-value">Stage confirmé</span>
              <button type="button" className="secondary-button stage-evaluation-action" disabled={processing}
                onClick={(event) => {
                  event.currentTarget.focus();
                  setEvaluationTarget({ candidature, query });
                }}>Terminer et évaluer</button>
            </div> : <span className="muted-value">{candidature.statut === 'ACCEPTEE' ? 'En attente de confirmation administrative'
              : candidature.statut === 'EN_COURS' ? 'Stage confirmé' : 'Aucune action'}</span>}</td>
      </tr>;
      })}</tbody>
    </table></div> : <div className="empty-state"><h2>Aucune candidature pour le moment</h2><p>Les candidatures correspondant à ce filtre apparaîtront ici.</p></div>)}

    {!chargement && !error && details && <CandidatureDetails candidature={details} entreprise
      capacite={hasOffreCapacity(details) ? details : offresParId.get(String(details.offreId))}
      onClose={() => setDetailsId(null)} />}

    {decision?.query === query && <ConfirmationModal
      title={decision.refus ? 'Refuser cette candidature ?' : 'Accepter cette candidature ?'}
      message={<>{decision.candidature.etudiantPrenom} {decision.candidature.etudiantNom} a postulé à l’offre « {decision.candidature.offreTitre} ». {decision.refus
        ? 'Sa candidature sera refusée.' : 'Cette décision attribuera une place à ce candidat.'}</>}
      confirmLabel={decision.refus ? 'Confirmer le refus' : 'Accepter la candidature'}
      error={modalError} loading={processing} positive={!decision.refus} returnFocusRef={filterRef}
      onCancel={() => setDecision(null)} onConfirm={traiterCandidature} />}
    {evaluationTarget?.query === query && <EvaluationModal candidature={evaluationTarget.candidature}
      loading={processing} returnFocusRef={filterRef} onCancel={() => setEvaluationTarget(null)} onSubmit={enregistrerEvaluation} />}
  </section>;
}
