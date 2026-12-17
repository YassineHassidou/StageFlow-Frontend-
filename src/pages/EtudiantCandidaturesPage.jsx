import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getMesCandidatures } from '../api/candidaturesApi.js';
import { getCandidatureErrorMessage } from '../api/apiError.js';
import { hasCandidatureCvMetadata, hasCandidatureStageMetadata, isInvalidApiResponse, objectArrayOrThrow } from '../api/responseGuards.js';
import { formatStageDate } from '../api/stageDates.js';
import BackendError from '../components/BackendError.jsx';
import CandidatureDetails from '../components/CandidatureDetails.jsx';
import CandidatureCvButton from '../components/CandidatureCvButton.jsx';
import CandidatureStatusFilter from '../components/CandidatureStatusFilter.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import StatutBadge from '../components/StatutBadge.jsx';

export default function EtudiantCandidaturesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const statut = searchParams.get('statut') || '';
  const [candidatures, setCandidatures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cvError, setCvError] = useState('');
  const [loadedStatut, setLoadedStatut] = useState(null);
  const [detailsId, setDetailsId] = useState(null);
  const details = candidatures.find((item) => item.id === detailsId);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setCvError('');
    setDetailsId(null);
    getMesCandidatures(statut).then((data) => { if (active) setCandidatures(objectArrayOrThrow(data).filter((item) =>
      item.id != null && item.offreId != null && typeof item.offreTitre === 'string' && typeof item.nomEntreprise === 'string'
      && typeof item.dateCandidature === 'string' && typeof item.statut === 'string' && hasCandidatureCvMetadata(item)
      && hasCandidatureStageMetadata(item) && (item.motivation == null || typeof item.motivation === 'string'))); })
      .catch((requestError) => { if (active) setError(isInvalidApiResponse(requestError) ? 'La réponse reçue pour les candidatures est invalide.' : getCandidatureErrorMessage(requestError)); })
      .finally(() => {
        if (!active) return;
        setLoadedStatut(statut);
        setLoading(false);
      });
    return () => { active = false; };
  }, [statut]);

  function filtrer(value) {
    if (value === statut) return;
    setSearchParams(value ? { statut: value } : {});
  }

  function updateCandidature(id, changes) {
    setCandidatures((current) => current.map((item) => item.id === id ? { ...item, ...changes } : item));
  }

  const chargement = loading || loadedStatut !== statut;
  return <section className="content-section">
    <div className="page-heading page-heading-row"><div><p className="eyebrow">Espace étudiant</p><h1>Mes candidatures</h1><p className="page-intro">Suivez l’avancement de vos candidatures.</p></div>
      <CandidatureStatusFilter value={statut} onChange={filtrer} />
    </div>
    <BackendError message={error || cvError} />
    {chargement ? <LoadingMessage>Chargement de vos candidatures…</LoadingMessage> : !error && (candidatures.length ? <div className="table-wrap"><table className="applications-table">
      <thead><tr><th>Offre</th><th>Entreprise</th><th>Date de candidature</th><th>CV</th><th>Statut</th><th>Détails</th></tr></thead>
      <tbody>{candidatures.map((candidature) => <tr key={candidature.id}>
        <td><Link to={`/etudiant/offres/${candidature.offreId}`}>{candidature.offreTitre}</Link></td>
        <td>{candidature.nomEntreprise}</td><td><time dateTime={candidature.dateCandidature}>{formatStageDate(candidature.dateCandidature)}</time></td>
        <td><CandidatureCvButton candidature={candidature} onUpdate={updateCandidature} onError={setCvError} /></td>
        <td><StatutBadge statut={candidature.statut} /></td>
        <td><button className="text-button" type="button" onClick={() => setDetailsId(candidature.id)} aria-label={`Voir les détails de la candidature pour ${candidature.offreTitre}`}>Voir les détails</button></td>
      </tr>)}</tbody>
    </table></div> : <div className="empty-state">{statut ? <h2>{statut === 'TERMINEE' ? 'Aucun stage terminé' : 'Aucune candidature pour ce statut'}</h2>
      : <><h2>Vous n’avez pas encore postulé</h2><p>Parcourez les offres de stage pour envoyer votre première candidature.</p><Link className="secondary-button empty-link" to="/etudiant/offres">Voir les offres</Link></>}</div>)}
    {!chargement && details && <CandidatureDetails candidature={details} onClose={() => setDetailsId(null)} />}
  </section>;
}
