import { useEffect, useMemo, useState } from 'react';
import { basculerVisibiliteOffre, getOffresAdmin } from '../api/offresApi.js';
import { getApiErrorMessage } from '../api/apiError.js';
import { isInvalidApiResponse, objectArrayOrThrow } from '../api/responseGuards.js';
import BackendError from '../components/BackendError.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import StatutBadge from '../components/StatutBadge.jsx';
import OffreCapacity from '../components/OffreCapacity.jsx';
import { formatStageDate } from '../api/stageDates.js';

export default function AdminOffresPage() {
  const [offres, setOffres] = useState([]);
  const [recherche, setRecherche] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [operationError, setOperationError] = useState('');
  const [offreEnCours, setOffreEnCours] = useState(null);

  useEffect(() => {
    let active = true;
    getOffresAdmin().then((data) => {
      const liste = objectArrayOrThrow(data).filter((offre) => offre.id != null
        && typeof offre.titre === 'string' && typeof offre.secteur === 'string'
        && typeof offre.dateLimite === 'string' && typeof offre.statut === 'string'
        && typeof offre.visible === 'boolean' && typeof offre.nomEntreprise === 'string'
        && Number.isFinite(Number(offre.duree)) && Number.isFinite(Number(offre.nombreCandidatures)));
      if (active) setOffres(liste);
    }).catch((requestError) => {
      if (active) setError(isInvalidApiResponse(requestError) ? 'La réponse reçue pour les offres est invalide.' : getApiErrorMessage(requestError));
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const offresFiltrees = useMemo(() => {
    const terme = recherche.trim().toLocaleLowerCase('fr');
    return terme ? offres.filter((offre) => `${offre.titre} ${offre.nomEntreprise}`.toLocaleLowerCase('fr').includes(terme)) : offres;
  }, [offres, recherche]);

  async function basculerVisibilite(offre) {
    setOffreEnCours(offre.id); setOperationError('');
    try {
      const miseAJour = await basculerVisibiliteOffre(offre.id);
      setOffres((current) => current.map((item) => item.id === miseAJour.id ? { ...item, ...miseAJour } : item));
    } catch (requestError) { setOperationError(getApiErrorMessage(requestError)); }
    finally { setOffreEnCours(null); }
  }

  return <section className="content-section admin-page">
    <div className="page-heading"><div><p className="eyebrow">Espace administrateur</p><h1>Gestion des offres</h1><p className="page-intro">Consultez et gérez la visibilité des offres de stage.</p></div></div>
    <label className="admin-search">Rechercher un titre ou une entreprise
      <input type="search" value={recherche} onChange={(event) => setRecherche(event.target.value)} placeholder="Saisir un titre ou une entreprise" />
    </label>
    <BackendError message={error || operationError} />
    {loading ? <LoadingMessage>Chargement des offres…</LoadingMessage> : !error && <div className="table-wrap admin-table-wrap">
      <table className="admin-table admin-offers-table">
        <thead><tr><th>Titre</th><th>Entreprise</th><th>Secteur</th><th>Capacité</th><th>Lieu</th><th>Période du stage</th><th>Date limite</th><th>Candidatures</th><th>Statut</th><th>Visibilité</th><th>Actions</th></tr></thead>
        <tbody>{offresFiltrees.map((offre) => <tr key={offre.id}>
          <td className="table-title">{offre.titre}</td><td>{offre.nomEntreprise}</td><td>{offre.secteur}</td><td><OffreCapacity offre={offre} /></td><td>{typeof offre.lieu === 'string' && offre.lieu ? offre.lieu : 'Non précisé'}</td><td>{formatStageDate(offre.dateDebut)} – {formatStageDate(offre.dateFin)}</td><td>{offre.dateLimite}</td><td>{offre.nombreCandidatures}</td>
          <td><StatutBadge statut={offre.statut} /></td>
          <td><span className={`status-badge ${offre.visible ? 'visibility-visible' : 'visibility-hidden'}`}>{offre.visible ? 'Visible' : 'Masquée'}</span></td>
          <td><button type="button" className={`admin-action ${offre.visible ? 'admin-action-block' : 'admin-action-unblock'}`} disabled={offreEnCours !== null} onClick={() => basculerVisibilite(offre)}>{offreEnCours === offre.id ? 'Mise à jour…' : offre.visible ? 'Masquer' : 'Afficher'}</button></td>
        </tr>)}</tbody>
      </table>
      {offresFiltrees.length === 0 && <div className="admin-empty-state">{recherche.trim() ? 'Aucune offre ne correspond à votre recherche.' : 'Aucune offre enregistrée.'}</div>}
    </div>}
  </section>;
}
