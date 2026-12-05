import { Link } from 'react-router-dom';

export default function OfferCard({ offre }) {
  return <article className="offer-card">
    <div className="offer-card-top"><span className="sector-chip">{offre.secteur}</span><span className="offer-duration">{offre.duree} mois</span></div>
    <h2>{offre.titre}</h2>
    <p className="offer-company">{offre.nomEntreprise}</p>
    <p className="offer-deadline">Date limite : <time dateTime={offre.dateLimite}>{offre.dateLimite}</time></p>
    <Link className="secondary-button" to={`/etudiant/offres/${offre.id}`}>Voir détails</Link>
  </article>;
}
