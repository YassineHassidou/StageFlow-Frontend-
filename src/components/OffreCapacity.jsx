import { hasOffreCapacity } from '../api/responseGuards.js';

export default function OffreCapacity({ offre }) {
  if (!hasOffreCapacity(offre)) {
    const places = offre?.places;
    return <span className="muted-value">{Number.isInteger(places) && places > 0
      ? `${places} ${places === 1 ? 'place' : 'places'} au total`
      : 'Capacité non renseignée'}</span>;
  }
  const { places, placesAttribuees, placesRestantes } = offre;
  return <div className="offre-capacity">
    <span>{placesAttribuees} / {places} {places === 1 ? 'place attribuée' : 'places attribuées'}</span>
    {placesRestantes === 0 ? <span className="status-badge status-pending">Complet</span>
      : <span className="muted-value">{placesRestantes} {placesRestantes === 1 ? 'place restante' : 'places restantes'}</span>}
  </div>;
}
