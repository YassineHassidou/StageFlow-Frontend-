import { Link } from 'react-router-dom';
import { formatStageDate } from '../api/stageDates.js';

export default function OfferCard({ offre }) {
  const places = Number.isInteger(Number(offre.places)) && Number(offre.places) >= 1 ? Number(offre.places) : 1;
  const lieu = typeof offre.lieu === 'string' && offre.lieu.trim() ? offre.lieu : 'Lieu non précisé';
  const competences = typeof offre.competences === 'string' ? offre.competences.trim() : '';
  return <article className="offer-card">
    <div className="offer-card-top"><span className="sector-chip">{offre.secteur}</span><span className="offer-duration">{offre.duree} mois</span></div>
    <h2>{offre.titre}</h2>
    <p className="offer-company">{offre.nomEntreprise}</p>
    <p>{places} place{places > 1 ? 's' : ''} · {lieu}</p>
    <p>Période du stage : {formatStageDate(offre.dateDebut)} – {formatStageDate(offre.dateFin)}</p>
    {competences && <p className="offer-competences">Compétences : {competences}</p>}
    <p className="offer-deadline">Date limite : <time dateTime={offre.dateLimite}>{offre.dateLimite}</time></p>
    <Link className="secondary-button" to={`/etudiant/offres/${offre.id}`}>Voir détails</Link>
  </article>;
}
