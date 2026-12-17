import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cloturerOffre, deleteOffre, getMesOffres } from '../api/offresApi.js';
import { getApiErrorMessage } from '../api/apiError.js';
import { isInvalidApiResponse, objectArrayOrThrow } from '../api/responseGuards.js';
import BackendError from '../components/BackendError.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import StatutBadge from '../components/StatutBadge.jsx';
import OffreCapacity from '../components/OffreCapacity.jsx';
import { formatStageDate } from '../api/stageDates.js';
import ConfirmationModal from '../components/ConfirmationModal.jsx';

export default function EntrepriseOffresPage() {
  const [offres, setOffres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selection, setSelection] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [selectionCloture, setSelectionCloture] = useState(null);
  const [clotureEnCours, setClotureEnCours] = useState(false);
  const [erreurCloture, setErreurCloture] = useState('');

  async function chargerOffres(signal) {
    setLoading(true);
    setError('');
    try {
      const resultats = await getMesOffres(signal);
      if (signal.aborted) return;
      setOffres(objectArrayOrThrow(resultats).filter((offre) =>
      offre.id != null && typeof offre.titre === 'string' && typeof offre.secteur === 'string'
      && typeof offre.dateLimite === 'string' && Number.isFinite(Number(offre.duree))
      && Number.isFinite(Number(offre.nombreCandidatures)))); }
    catch (requestError) { if (!signal.aborted) setError(isInvalidApiResponse(requestError) ? 'La réponse reçue pour les offres est invalide.' : getApiErrorMessage(requestError)); }
    finally { if (!signal.aborted) setLoading(false); }
  }

  useEffect(() => {
    const controller = new AbortController();
    chargerOffres(controller.signal);
    return () => controller.abort();
  }, []);

  async function confirmerSuppression() {
    if (!selection) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteOffre(selection.id);
      setOffres((current) => current.filter((offre) => offre.id !== selection.id));
      setSelection(null);
    } catch (requestError) {
      setDeleteError(requestError?.response?.status === 409 && requestError?.response?.data?.message
        ? requestError.response.data.message : getApiErrorMessage(requestError));
    } finally { setDeleting(false); }
  }

  async function confirmerCloture() {
    if (!selectionCloture) return;
    setClotureEnCours(true); setErreurCloture('');
    try {
      const offre = await cloturerOffre(selectionCloture.id);
      setOffres((current) => current.map((item) => item.id === offre.id ? { ...item, ...offre } : item));
      setSelectionCloture(null);
    } catch (requestError) { setErreurCloture(getApiErrorMessage(requestError)); }
    finally { setClotureEnCours(false); }
  }

  return <section className="content-section">
    <div className="page-heading page-heading-row">
      <div><p className="eyebrow">Espace entreprise</p><h1>Mes offres</h1><p className="page-intro">Gérez vos offres de stage publiées.</p></div>
      <Link className="primary-button new-offer-button" to="/entreprise/offres/nouvelle">+ Nouvelle offre</Link>
    </div>
    <BackendError message={error} />
    {loading ? <LoadingMessage>Chargement de vos offres…</LoadingMessage> : !error && (offres.length ? <div className="table-wrap"><table className="offers-table">
      <thead><tr><th>Titre</th><th>Secteur</th><th>Durée</th><th>Capacité</th><th>Lieu</th><th>Période du stage</th><th>Date limite</th><th>Nombre de candidatures</th><th>Statut</th><th>Actions</th></tr></thead>
      <tbody>{offres.map((offre) => <tr key={offre.id}>
        <td className="table-title">{offre.titre}</td><td>{offre.secteur}</td><td>{offre.duree} mois</td><td><OffreCapacity offre={offre} /></td><td>{typeof offre.lieu === 'string' && offre.lieu ? offre.lieu : 'Non précisé'}</td><td>{formatStageDate(offre.dateDebut)} – {formatStageDate(offre.dateFin)}</td><td>{offre.dateLimite}</td><td><Link to={`/entreprise/candidatures?offreId=${offre.id}`}>{offre.nombreCandidatures}</Link></td>
        <td><div className="offre-capacity"><StatutBadge statut={offre.statut || 'OUVERTE'} />{offre.visible === false && <span className="status-badge visibility-hidden">Masquée</span>}</div></td>
        <td><div className="table-actions"><Link to={`/entreprise/offres/${offre.id}/modifier`}>Modifier</Link>{offre.statut !== 'FERMEE' && <button type="button" onClick={() => { setSelectionCloture(offre); setErreurCloture(''); }}>Clôturer</button>}<button type="button" className="text-danger" onClick={() => { setSelection(offre); setDeleteError(''); }}>Supprimer</button></div></td>
      </tr>)}</tbody>
    </table></div> : <div className="empty-state"><h2>Vous n’avez pas encore d’offre</h2><p>Créez une offre pour la publier auprès des étudiants.</p></div>)}

    {selection && <ConfirmationModal title="Supprimer cette offre ?"
      message={<>L’offre « {selection.titre} » sera supprimée.</>} confirmLabel="Supprimer"
      error={deleteError} loading={deleting} onCancel={() => setSelection(null)} onConfirm={confirmerSuppression} />}
    {selectionCloture && <ConfirmationModal title="Clôturer cette offre ?" message="Les étudiants ne pourront plus postuler à cette offre" confirmLabel="Clôturer" error={erreurCloture} loading={clotureEnCours} onCancel={() => setSelectionCloture(null)} onConfirm={confirmerCloture} />}
  </section>;
}
