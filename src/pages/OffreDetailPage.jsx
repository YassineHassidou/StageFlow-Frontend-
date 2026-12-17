import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getOffre } from '../api/offresApi.js';
import { getMesCandidatures } from '../api/candidaturesApi.js';
import { getApiErrorMessage } from '../api/apiError.js';
import { localDateString } from '../api/identiteEtudiant.js';
import { isInvalidApiResponse, isObjectRecord, objectArrayOrThrow } from '../api/responseGuards.js';
import { formatStageDate } from '../api/stageDates.js';
import BackendError from '../components/BackendError.jsx';
import CandidatureForm from '../components/CandidatureForm.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import StatutBadge from '../components/StatutBadge.jsx';

export default function OffreDetailPage() {
  const { id } = useParams();
  return <OffreDetail key={id} id={id} />;
}

function OffreDetail({ id }) {
  const [offre, setOffre] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [offreIndisponible, setOffreIndisponible] = useState(false);
  const [candidature, setCandidature] = useState(null);
  const [formOuvert, setFormOuvert] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([getOffre(id), getMesCandidatures()]).then(([data, candidatureData]) => {
      if (!active) return;
      const candidatures = objectArrayOrThrow(candidatureData);
      if (!isObjectRecord(data) || data.id == null || typeof data.titre !== 'string' || typeof data.description !== 'string'
        || typeof data.secteur !== 'string' || typeof data.nomEntreprise !== 'string' || typeof data.dateLimite !== 'string'
        || typeof data.datePublication !== 'string' || !Number.isFinite(Number(data.duree))) {
        const invalidResponse = new Error('Réponse offre invalide.'); invalidResponse.code = 'INVALID_API_RESPONSE'; throw invalidResponse;
      }
      setOffre({
        ...data,
        places: Number.isInteger(Number(data.places)) && Number(data.places) >= 1 ? Number(data.places) : 1,
        lieu: typeof data.lieu === 'string' ? data.lieu : '',
        competences: typeof data.competences === 'string' ? data.competences : '',
      });
      const existing = candidatures.find((item) => String(item.offreId) === String(id));
      if (existing) setCandidature({ statut: existing.statut, dejaDeposee: true });
    }).catch((requestError) => {
      if (active && requestError?.response?.status === 404) setOffreIndisponible(true);
      else if (active) setError(isInvalidApiResponse(requestError) ? 'Les informations reçues pour cette offre sont invalides.' : getApiErrorMessage(requestError));
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  function candidatureDeposee(application, dejaDeposee = false) {
    const statut = !dejaDeposee ? application?.statut || 'EN_ATTENTE' : null;
    setCandidature({ statut, dejaDeposee, cvNomOriginal: application?.cvNomOriginal });
    setFormOuvert(false);
  }

  const offreFermee = offre?.visible === false || offre?.statut === 'FERMEE';
  const offreExpiree = offre && offre.dateLimite < localDateString();

  return <section className="content-section detail-section">
    <Link className="back-link" to="/etudiant/offres">← Retour aux offres</Link>
    {loading ? <LoadingMessage>Chargement de l'offre…</LoadingMessage> : offreIndisponible ? <div className="empty-state"><h2>Cette offre n'est plus disponible</h2><Link className="secondary-button empty-link" to="/etudiant/offres">Retourner au catalogue</Link></div> : error ? <BackendError message={error} /> : offre && <article className="detail-card">
      <div className="detail-topline"><span className="sector-chip">{offre.secteur}</span><span className="offer-duration">{offre.duree} mois</span></div>
      <h1>{offre.titre}</h1><p className="detail-company">{offre.nomEntreprise}</p>
      <div className="detail-dates"><p><span>Date de publication</span><time dateTime={offre.datePublication}>{offre.datePublication}</time></p><p><span>Date limite</span><time dateTime={offre.dateLimite}>{offre.dateLimite}</time></p></div>
      <div className="detail-dates">
        <p><span>Places</span><strong>{offre.places}</strong></p>
        <p><span>Lieu du stage</span><strong>{offre.lieu || 'Non précisé'}</strong></p>
        <p><span>Période du stage</span><strong>{formatStageDate(offre.dateDebut)} – {formatStageDate(offre.dateFin)}</strong></p>
      </div>
      <div className="detail-description"><h2>Description</h2><p>{offre.description}</p></div>
      {offre.competences && <div className="detail-description"><h2>Compétences recherchées</h2><p>{offre.competences}</p></div>}
      {candidature ? <p className="application-success" role="status">
        {candidature.dejaDeposee ? 'Vous avez déjà postulé à cette offre.' : 'Candidature envoyée'}
        {candidature.statut && <StatutBadge statut={candidature.statut} />}
        {candidature.cvNomOriginal && <span className="profile-cv-name">CV utilisé : {candidature.cvNomOriginal}</span>}
      </p> : offreFermee || offreExpiree ? <p className="application-unavailable">
        {offreFermee ? 'Cette offre n’accepte plus de candidatures.' : 'La date limite de cette offre est dépassée.'}
      </p> : formOuvert ? <CandidatureForm offreId={id} onCancel={() => setFormOuvert(false)} onSubmitted={candidatureDeposee} />
        : <button className="primary-button apply-button" type="button" onClick={() => setFormOuvert(true)}>Postuler</button>}
    </article>}
  </section>;
}
