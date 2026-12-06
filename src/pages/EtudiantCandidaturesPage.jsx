import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMesCandidatures, telechargerCvCandidature } from '../api/candidaturesApi.js';
import { getCandidatureErrorMessage } from '../api/apiError.js';
import { isInvalidApiResponse, objectArrayOrThrow } from '../api/responseGuards.js';
import BackendError from '../components/BackendError.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import StatutBadge from '../components/StatutBadge.jsx';

export default function EtudiantCandidaturesPage() {
  const [candidatures, setCandidatures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cvEnCours, setCvEnCours] = useState(null);
  const [cvError, setCvError] = useState('');

  useEffect(() => {
    let active = true;
    getMesCandidatures().then((data) => { if (active) setCandidatures(objectArrayOrThrow(data).filter((item) =>
      item.id != null && item.offreId != null && typeof item.offreTitre === 'string' && typeof item.nomEntreprise === 'string'
      && typeof item.dateCandidature === 'string' && typeof item.statut === 'string' && typeof item.aCv === 'boolean'
      && (item.cvNomOriginal == null || typeof item.cvNomOriginal === 'string'))); })
      .catch((requestError) => { if (active) setError(isInvalidApiResponse(requestError) ? 'La réponse reçue pour les candidatures est invalide.' : getCandidatureErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function telecharger(candidature) {
    setCvEnCours(candidature.id); setCvError('');
    try {
      const blob = await telechargerCvCandidature(candidature.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a'); link.href = url; link.download = candidature.cvNomOriginal || 'cv';
      document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
    } catch (requestError) { setCvError(getCandidatureErrorMessage(requestError)); }
    finally { setCvEnCours(null); }
  }

  return <section className="content-section">
    <div className="page-heading"><div><p className="eyebrow">Espace étudiant</p><h1>Mes candidatures</h1><p className="page-intro">Suivez l’avancement de vos candidatures.</p></div></div>
    <BackendError message={error || cvError} />
    {loading ? <LoadingMessage>Chargement de vos candidatures…</LoadingMessage> : !error && (candidatures.length ? <div className="table-wrap"><table className="applications-table">
      <thead><tr><th>Offre</th><th>Entreprise</th><th>Date de candidature</th><th>CV</th><th>Statut</th></tr></thead>
      <tbody>{candidatures.map((candidature) => <tr key={candidature.id}>
        <td><Link to={`/etudiant/offres/${candidature.offreId}`}>{candidature.offreTitre}</Link></td>
        <td>{candidature.nomEntreprise}</td><td><time dateTime={candidature.dateCandidature}>{candidature.dateCandidature}</time></td>
        <td>{candidature.aCv ? <button type="button" className="download-button" disabled={cvEnCours === candidature.id} onClick={() => telecharger(candidature)}>{cvEnCours === candidature.id ? 'Téléchargement…' : 'Télécharger le CV'}</button> : <span className="muted-value">Aucun CV</span>}</td>
        <td><StatutBadge statut={candidature.statut} /></td>
      </tr>)}</tbody>
    </table></div> : <div className="empty-state"><h2>Vous n’avez pas encore postulé</h2><p>Parcourez les offres de stage pour envoyer votre première candidature.</p><Link className="secondary-button empty-link" to="/etudiant/offres">Voir les offres</Link></div>)}
  </section>;
}
