import { useEffect, useMemo, useRef, useState } from 'react';
import { getOffres } from '../api/offresApi.js';
import { getApiErrorMessage } from '../api/apiError.js';
import { isInvalidApiResponse, objectArrayOrThrow } from '../api/responseGuards.js';
import BackendError from '../components/BackendError.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import OfferCard from '../components/OfferCard.jsx';

export default function EtudiantOffresPage() {
  const [offres, setOffres] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [secteur, setSecteur] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const secteurs = useMemo(() => [...new Set(offres.map((offre) => offre.secteur).filter(Boolean))].sort(), [offres]);

  const lecture = useRef(null);

  async function chargerOffres(filtres = {}) {
    lecture.current?.abort();
    const controller = new AbortController();
    lecture.current = controller;
    setLoading(true);
    setError('');
    try {
      const resultats = await getOffres(filtres, controller.signal);
      if (controller.signal.aborted) return;
      setOffres(objectArrayOrThrow(resultats).filter((offre) =>
        (typeof offre.id === 'number' || typeof offre.id === 'string')
        && typeof offre.titre === 'string' && typeof offre.nomEntreprise === 'string'
        && typeof offre.secteur === 'string' && Number.isFinite(Number(offre.duree))
        && typeof offre.dateLimite === 'string'));
    } catch (requestError) {
      if (!controller.signal.aborted) setError(isInvalidApiResponse(requestError) ? 'La réponse reçue pour les offres est invalide.' : getApiErrorMessage(requestError));
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    chargerOffres();
    return () => lecture.current?.abort();
  }, []);

  function rechercher(event) {
    event.preventDefault();
    chargerOffres({ keyword, secteur });
  }

  return <section className="content-section">
    <div className="page-heading">
      <div><p className="eyebrow">Espace étudiant</p><h1>Offres de stage</h1><p className="page-intro">Trouvez le stage qui correspond à votre parcours.</p></div>
    </div>
    <form className="search-panel" onSubmit={rechercher}>
      <label className="search-field">Mot-clé<input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="Titre ou description" /></label>
      <label className="search-field">Secteur<input list="secteurs-offres" value={secteur} onChange={(event) => setSecteur(event.target.value)} placeholder="Tous les secteurs" /><datalist id="secteurs-offres">{secteurs.map((item) => <option key={item} value={item} />)}</datalist></label>
      <button className="primary-button search-button" type="submit" disabled={loading}>Rechercher</button>
    </form>
    <BackendError message={error} />
    {loading ? <LoadingMessage>Chargement des offres…</LoadingMessage> : !error && (offres.length
      ? <div className="offer-grid">{offres.map((offre) => <OfferCard key={offre.id} offre={offre} />)}</div>
      : <div className="empty-state"><h2>Aucune offre trouvée</h2><p>Essayez de modifier votre recherche ou revenez plus tard.</p></div>)}
  </section>;
}
