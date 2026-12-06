import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { accepterCandidature, getCandidaturesEntreprise, refuserCandidature, telechargerCvCandidature } from '../api/candidaturesApi.js';
import { getMesOffres } from '../api/offresApi.js';
import { getApiErrorMessage, getCandidatureErrorMessage } from '../api/apiError.js';
import { isInvalidApiResponse, objectArrayOrThrow } from '../api/responseGuards.js';
import BackendError from '../components/BackendError.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import StatutBadge from '../components/StatutBadge.jsx';

export default function EntrepriseCandidaturesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const offreId = searchParams.get('offreId') || '';
  const [offres, setOffres] = useState([]);
  const [candidatures, setCandidatures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [selectionRefus, setSelectionRefus] = useState(null);
  const [erreurRefus, setErreurRefus] = useState('');
  const [candidatureEnCours, setCandidatureEnCours] = useState(null);
  const [cvEnCours, setCvEnCours] = useState(null);
  const [cvError, setCvError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setActionError('');
    Promise.all([getCandidaturesEntreprise(offreId), getMesOffres()])
      .then(([applications, companyOffers]) => {
        if (!active) return;
        setCandidatures(objectArrayOrThrow(applications).filter((item) => item.id != null
          && typeof item.etudiantNom === 'string' && typeof item.etudiantPrenom === 'string'
          && typeof item.etudiantFiliere === 'string' && typeof item.etudiantEmail === 'string'
          && typeof item.offreTitre === 'string' && typeof item.dateCandidature === 'string'
          && typeof item.statut === 'string' && (item.etudiantTelephone == null || typeof item.etudiantTelephone === 'string')
          && typeof item.aCv === 'boolean' && (item.cvNomOriginal == null || typeof item.cvNomOriginal === 'string')));
        setOffres(objectArrayOrThrow(companyOffers).filter((item) => item.id != null && typeof item.titre === 'string'));
      })
      .catch((requestError) => { if (active) setError(isInvalidApiResponse(requestError) ? 'La réponse reçue pour les candidatures ou les offres est invalide.' : getApiErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [offreId]);

  function filtrer(event) {
    const value = event.target.value;
    setSearchParams(value ? { offreId: value } : {});
  }

  async function telecharger(candidature) {
    setCvEnCours(candidature.id); setCvError('');
    try {
      const blob = await telechargerCvCandidature(candidature.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = candidature.cvNomOriginal || 'cv';
      document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
    } catch (requestError) { setCvError(getCandidatureErrorMessage(requestError)); }
    finally { setCvEnCours(null); }
  }

  async function traiterCandidature(candidature, decision) {
    const refuser = decision === 'REFUSEE';
    setCandidatureEnCours(candidature.id);
    setActionError('');
    setErreurRefus('');
    try {
      const updated = refuser
        ? await refuserCandidature(candidature.id)
        : await accepterCandidature(candidature.id);
      const updatedStatus = ['EN_ATTENTE', 'ACCEPTEE', 'REFUSEE'].includes(updated?.statut)
        ? updated.statut : decision;
      setCandidatures((current) => current.map((item) => item.id === candidature.id
        ? { ...item, statut: updatedStatus }
        : item));
      if (refuser) setSelectionRefus(null);
    } catch (requestError) {
      const message = getCandidatureErrorMessage(requestError);
      if (refuser) setErreurRefus(message);
      else setActionError(message);
    } finally { setCandidatureEnCours(null); }
  }

  return <section className="content-section">
    <div className="page-heading page-heading-row">
      <div><p className="eyebrow">Espace entreprise</p><h1>Candidatures reçues</h1><p className="page-intro">Consultez les profils et répondez aux candidatures.</p></div>
      <label className="offer-filter">Filtrer par offre
        <select value={offreId} onChange={filtrer}>
          <option value="">Toutes les offres</option>
          {offres.map((offre) => <option key={offre.id} value={offre.id}>{offre.titre}</option>)}
        </select>
      </label>
    </div>
    <BackendError message={error || actionError || cvError} />
    {loading ? <LoadingMessage>Chargement des candidatures…</LoadingMessage> : !error && (candidatures.length ? <div className="table-wrap"><table className="applications-table company-applications-table">
      <thead><tr><th>Étudiant</th><th>Filière</th><th>Offre</th><th>Date</th><th>CV</th><th>Statut</th><th>Actions</th></tr></thead>
      <tbody>{candidatures.map((candidature) => <tr key={candidature.id}>
        <td className="table-title">{candidature.etudiantPrenom} {candidature.etudiantNom}<span className="student-email">{candidature.etudiantEmail}</span>{candidature.etudiantTelephone && <span className="student-email">{candidature.etudiantTelephone}</span>}</td>
        <td>{candidature.etudiantFiliere}</td><td>{candidature.offreTitre}</td><td><time dateTime={candidature.dateCandidature}>{candidature.dateCandidature}</time></td>
        <td>{candidature.aCv ? <button type="button" className="download-button" disabled={cvEnCours === candidature.id} onClick={() => telecharger(candidature)}>{cvEnCours === candidature.id ? 'Téléchargement…' : 'Télécharger le CV'}</button> : <span className="muted-value">Aucun CV</span>}</td>
        <td><StatutBadge statut={candidature.statut} /></td>
        <td>{candidature.statut === 'EN_ATTENTE' ? <div className="decision-actions">
          <button type="button" className="accept-button" disabled={candidatureEnCours === candidature.id} onClick={() => traiterCandidature(candidature, 'ACCEPTEE')}>{candidatureEnCours === candidature.id ? 'Mise à jour…' : 'Accepter'}</button>
          <button type="button" className="refuse-button" disabled={candidatureEnCours === candidature.id} onClick={() => { setSelectionRefus(candidature); setErreurRefus(''); }}>Refuser</button>
        </div> : <span className="muted-value">Aucune action</span>}</td>
      </tr>)}</tbody>
    </table></div> : <div className="empty-state"><h2>Aucune candidature pour le moment</h2><p>Les candidatures correspondant à ce filtre apparaîtront ici.</p></div>)}

    {selectionRefus && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !candidatureEnCours) setSelectionRefus(null); }}>
      <section className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="refuse-title">
        <h2 id="refuse-title">Refuser cette candidature ?</h2>
        <p>La candidature de {selectionRefus.etudiantPrenom} {selectionRefus.etudiantNom} sera refusée.</p>
        <BackendError message={erreurRefus} />
        <div className="modal-actions"><button type="button" className="secondary-button" disabled={candidatureEnCours === selectionRefus.id} onClick={() => setSelectionRefus(null)}>Annuler</button><button type="button" className="danger-button" disabled={candidatureEnCours === selectionRefus.id} onClick={() => traiterCandidature(selectionRefus, 'REFUSEE')}>{candidatureEnCours === selectionRefus.id ? 'Mise à jour…' : 'Confirmer le refus'}</button></div>
      </section>
    </div>}
  </section>;
}
