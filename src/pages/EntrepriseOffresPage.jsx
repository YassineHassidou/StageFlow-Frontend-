import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteOffre, getMesOffres } from '../api/offresApi.js';
import { getApiErrorMessage } from '../api/apiError.js';
import { isInvalidApiResponse, objectArrayOrThrow } from '../api/responseGuards.js';
import BackendError from '../components/BackendError.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';

export default function EntrepriseOffresPage() {
  const [offres, setOffres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selection, setSelection] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  async function chargerOffres() {
    setLoading(true);
    setError('');
    try { setOffres(objectArrayOrThrow(await getMesOffres()).filter((offre) =>
      offre.id != null && typeof offre.titre === 'string' && typeof offre.secteur === 'string'
      && typeof offre.dateLimite === 'string' && Number.isFinite(Number(offre.duree))
      && Number.isFinite(Number(offre.nombreCandidatures)))); }
    catch (requestError) { setError(isInvalidApiResponse(requestError) ? 'La réponse reçue pour les offres est invalide.' : getApiErrorMessage(requestError)); }
    finally { setLoading(false); }
  }

  useEffect(() => { chargerOffres(); }, []);

  async function confirmerSuppression() {
    if (!selection) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteOffre(selection.id);
      setOffres((current) => current.filter((offre) => offre.id !== selection.id));
      setSelection(null);
    } catch (requestError) {
      setDeleteError(getApiErrorMessage(requestError));
    } finally { setDeleting(false); }
  }

  return <section className="content-section">
    <div className="page-heading page-heading-row">
      <div><p className="eyebrow">Espace entreprise</p><h1>Mes offres</h1><p className="page-intro">Gérez vos offres de stage publiées.</p></div>
      <Link className="primary-button new-offer-button" to="/entreprise/offres/nouvelle">+ Nouvelle offre</Link>
    </div>
    <BackendError message={error} />
    {loading ? <LoadingMessage>Chargement de vos offres…</LoadingMessage> : !error && (offres.length ? <div className="table-wrap"><table className="offers-table">
      <thead><tr><th>Titre</th><th>Secteur</th><th>Durée</th><th>Date limite</th><th>Nombre de candidatures</th><th>Actions</th></tr></thead>
      <tbody>{offres.map((offre) => <tr key={offre.id}>
        <td className="table-title">{offre.titre}</td><td>{offre.secteur}</td><td>{offre.duree} mois</td><td>{offre.dateLimite}</td><td><Link to={`/entreprise/candidatures?offreId=${offre.id}`}>{offre.nombreCandidatures}</Link></td>
        <td><div className="table-actions"><Link to={`/entreprise/offres/${offre.id}/modifier`}>Modifier</Link><button type="button" className="text-danger" onClick={() => { setSelection(offre); setDeleteError(''); }}>Supprimer</button></div></td>
      </tr>)}</tbody>
    </table></div> : <div className="empty-state"><h2>Vous n’avez pas encore d’offre</h2><p>Créez une offre pour la publier auprès des étudiants.</p></div>)}

    {selection && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !deleting) setSelection(null); }}>
      <section className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="delete-title">
        <h2 id="delete-title">Supprimer cette offre ?</h2><p>L’offre « {selection.titre} » sera supprimée.</p>
        <BackendError message={deleteError} />
        <div className="modal-actions"><button type="button" className="secondary-button" disabled={deleting} onClick={() => setSelection(null)}>Annuler</button><button type="button" className="danger-button" disabled={deleting} onClick={confirmerSuppression}>{deleting ? 'Suppression…' : 'Supprimer'}</button></div>
      </section>
    </div>}
  </section>;
}
