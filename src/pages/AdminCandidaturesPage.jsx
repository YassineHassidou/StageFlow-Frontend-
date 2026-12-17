import { useCallback, useEffect, useRef, useState } from 'react';
import { confirmerStage, getCandidaturesAdmin, relancerEnvoiConvention } from '../api/adminApi.js';
import { getAdminCandidatureErrorMessage, getConventionErrorMessage } from '../api/apiError.js';
import { getConventionOfficielle } from '../api/conventionApi.js';
import { formatStageDate } from '../api/stageDates.js';
import AdminConventionSection from '../components/AdminConventionSection.jsx';
import BackendError from '../components/BackendError.jsx';
import CandidatureDetails from '../components/CandidatureDetails.jsx';
import CandidatureStatusFilter from '../components/CandidatureStatusFilter.jsx';
import ConfirmationModal from '../components/ConfirmationModal.jsx';
import ConventionEnvoiSuivi, { AVERTISSEMENT_RELANCE } from '../components/ConventionEnvoiSuivi.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import StatutBadge from '../components/StatutBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const INTERVALLE_SUIVI = 2000;
const LIMITE_SUIVI = 30;
const FILTRE_ECHECS = 'ECHEC_ENVOI';

export default function AdminCandidaturesPage() {
  const { user } = useAuth();
  const [statut, setStatut] = useState('ACCEPTEE');
  const [dossiers, setDossiers] = useState([]);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [accesVerifie, setAccesVerifie] = useState(false);
  const [limiteAtteinte, setLimiteAtteinte] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [actionError, setActionError] = useState('');
  const [actualisationProposee, setActualisationProposee] = useState(false);
  const [modalError, setModalError] = useState('');
  const [selection, setSelection] = useState(null);
  const [relanceId, setRelanceId] = useState(null);
  const [detailsId, setDetailsId] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [depotEnCours, setDepotEnCours] = useState(false);
  const [convention, setConvention] = useState({ document: null, loading: true, error: '' });
  const filterRef = useRef(null);
  const mutation = useRef(false);
  const conventionRequest = useRef(0);
  const annulerLecture = useRef(null);
  const montee = useRef(false);

  const actualiserConvention = useCallback(async () => {
    const request = ++conventionRequest.current;
    setConvention((current) => ({ ...current, loading: true, error: '' }));
    try {
      const document = await getConventionOfficielle();
      if (request !== conventionRequest.current) return null;
      setConvention({ document, loading: false, error: '' });
      return document;
    } catch (requestError) {
      if (request === conventionRequest.current) {
        setConvention((current) => ({ ...current, loading: false, error: getConventionErrorMessage(requestError) }));
      }
      return null;
    }
  }, []);

  useEffect(() => {
    montee.current = true;
    actualiserConvention();
    return () => {
      montee.current = false;
      conventionRequest.current += 1;
    };
  }, [actualiserConvention]);

  function conventionDeposee(document) {
    conventionRequest.current += 1;
    setConvention({ document, loading: false, error: '' });
  }

  useEffect(() => {
    const controller = new AbortController();
    const filtreApi = statut === FILTRE_ECHECS ? '' : statut;
    let timer;
    let pending = false;
    let lectures = 0;

    function programmerLecture() {
      if (controller.signal.aborted || document.hidden || !pending || timer !== undefined) return;
      timer = window.setTimeout(() => {
        timer = undefined;
        if (document.hidden) return;
        pending = false;
        lectures += 1;
        lire();
      }, INTERVALLE_SUIVI);
    }

    async function lire() {
      try {
        const data = await getCandidaturesAdmin(filtreApi, controller.signal);
        if (controller.signal.aborted) return;
        setAccesVerifie(true);
        setDossiers(data);
        setDetailsId((id) => data.some((item) => item.id === id) ? id : null);
        const enAttente = data.some((item) => item.statutEnvoiConvention === 'EN_ATTENTE');
        pending = enAttente && lectures < LIMITE_SUIVI;
        setLimiteAtteinte(enAttente && !pending);
        programmerLecture();
      } catch (requestError) {
        if (controller.signal.aborted) return;
        if ([401, 403].includes(requestError?.response?.status)) setAccesVerifie(false);
        setError(getAdminCandidatureErrorMessage(requestError));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    function effacerTimer() {
      window.clearTimeout(timer);
      timer = undefined;
    }

    function gererVisibilite() {
      if (document.hidden) effacerTimer();
      else programmerLecture();
    }

    function annuler() {
      controller.abort();
      effacerTimer();
      document.removeEventListener('visibilitychange', gererVisibilite);
    }

    annulerLecture.current = annuler;
    document.addEventListener('visibilitychange', gererVisibilite);
    lire();
    return annuler;
  }, [statut, revision]);

  const candidatures = statut === FILTRE_ECHECS
    ? dossiers.filter((item) => item.statutEnvoiConvention === 'ECHEC')
    : dossiers;
  const details = dossiers.find((item) => item.id === detailsId);
  const relance = candidatures.find((item) => item.id === relanceId);

  function peutRelancer(item) {
    // Une lecture administrative réussie atteste l’activité des sessions sans champ actif.
    const actif = user?.actif ?? accesVerifie;
    return user?.role === 'ADMIN' && actif === true && accesVerifie
      && ['EN_COURS', 'TERMINEE'].includes(item?.statut) && item.conventionAssociee === true
      && item.statutEnvoiConvention === 'ECHEC';
  }

  function filtrer(value) {
    if (value === statut) return;
    annulerLecture.current?.();
    setLoading(true);
    setDossiers([]);
    setLimiteAtteinte(false);
    setError('');
    setActionError('');
    setActualisationProposee(false);
    setSuccess('');
    setDetailsId(null);
    setStatut(value);
  }

  function recharger() {
    annulerLecture.current?.();
    setError('');
    setLimiteAtteinte(false);
    setActualisationProposee(false);
    setRevision((current) => current + 1);
  }

  function appliquerDossier(updated, filtre = statut) {
    setDossiers((current) => filtre !== statut ? [updated] : current.some((item) => item.id === updated.id)
      ? current.map((item) => item.id === updated.id ? updated : item)
      : [...current, updated]);
    setStatut(filtre);
    recharger();
  }

  function commencerMutation() {
    mutation.current = true;
    setProcessing(true);
    setModalError('');
    setActionError('');
    setActualisationProposee(false);
    setSuccess('');
  }

  function terminerMutation() {
    mutation.current = false;
    if (montee.current) setProcessing(false);
  }

  async function confirmer() {
    if (!selection || mutation.current || depotEnCours) return;
    commencerMutation();
    try {
      const document = await actualiserConvention();
      if (!montee.current) return;
      if (!document?.disponible) {
        if (document) setActionError('Déposez une convention officielle valide avant de confirmer le stage.');
        setSelection(null);
        recharger();
        return;
      }
      if (document.id !== selection.conventionId) {
        setSelection((current) => ({ ...current, conventionId: document.id }));
        setModalError('La convention officielle a changé. Vérifiez le nouveau document avant de confirmer.');
        return;
      }
      const updated = await confirmerStage(selection.id);
      if (!montee.current) return;
      const date = updated.dateConfirmation ? ` le ${formatStageDate(updated.dateConfirmation)}` : '';
      setSuccess(`Stage confirmé${date}.`);
      setSelection(null);
      appliquerDossier(updated, statut === 'ACCEPTEE' ? 'EN_COURS' : statut);
    } catch (requestError) {
      if (!montee.current) return;
      const message = getAdminCandidatureErrorMessage(requestError);
      const status = requestError?.response?.status;
      if (!status || status >= 500 || [404, 409, 401].includes(status)) {
        setActionError(message);
        setSelection(null);
        setActualisationProposee(status !== 401);
        if (status === 404) actualiserConvention();
      } else setModalError(message);
    } finally {
      terminerMutation();
    }
  }

  async function relancer(item, risqueConfirme = false) {
    if (mutation.current) return;
    if (!peutRelancer(item)) {
      setRelanceId(null);
      setActionError('Le dossier a changé. Vérifiez son état avant de relancer l’envoi.');
      setActualisationProposee(true);
      return;
    }
    if (item.resultatIncertain && !risqueConfirme) {
      setRelanceId(item.id);
      return;
    }
    commencerMutation();
    try {
      const updated = await relancerEnvoiConvention(item.id);
      if (!montee.current) return;
      appliquerDossier(updated);
      setSuccess('Demande de relance enregistrée');
    } catch (requestError) {
      if (!montee.current) return;
      setActionError(getAdminCandidatureErrorMessage(requestError));
      const status = requestError?.response?.status;
      setActualisationProposee(!status || status === 409 || status >= 500);
      if ([401, 403].includes(status)) setAccesVerifie(false);
    } finally {
      if (montee.current) setRelanceId(null);
      terminerMutation();
    }
  }

  const confirmationIndisponible = convention.loading || convention.error || !convention.document?.disponible;
  const aideConfirmation = convention.loading ? 'Vérification de la convention officielle…'
    : convention.error ? 'Réessayez de charger la convention officielle avant de confirmer.'
      : 'Déposez une convention officielle valide avant de confirmer ce stage.';

  return <section className="content-section admin-page">
    <div className="page-heading page-heading-row">
      <div><p className="eyebrow">Espace administrateur</p><h1>Gestion des stages</h1><p className="page-intro">Consultez les candidatures et confirmez les stages acceptés par les entreprises.</p></div>
      <CandidatureStatusFilter value={statut} onChange={filtrer} selectRef={filterRef} admin disabled={processing} />
    </div>
    <AdminConventionSection meta={convention} actualiser={actualiserConvention} onDepose={conventionDeposee}
      onDepotEnCours={setDepotEnCours} confirmationEnCours={processing} />
    <BackendError message={error} />
    <BackendError message={actionError} />
    {success && <p className="profile-success stage-notice" role="status">{success}</p>}
    {limiteAtteinte && <p className="form-hint stage-notice" role="status">Des demandes sont toujours en attente. Actualisez pour consulter leur état.</p>}
    {!loading && (error || actualisationProposee || limiteAtteinte) && <button type="button"
      className="secondary-button stage-notice" disabled={processing} onClick={recharger}>Actualiser</button>}
    {loading ? <LoadingMessage>Chargement des candidatures…</LoadingMessage> : (
      candidatures.length ? <div className="table-wrap admin-table-wrap"><table className="admin-table admin-stages-table" role="table">
        <thead role="rowgroup"><tr role="row"><th role="columnheader">Étudiant</th><th role="columnheader">Offre</th>
          <th role="columnheader">Entreprise</th><th role="columnheader">Période du stage</th><th role="columnheader">Statut</th>
          <th role="columnheader">Envoi de la convention</th><th role="columnheader">Actions</th></tr></thead>
        <tbody role="rowgroup">{candidatures.map((item) => <tr key={item.id} role="row">
          <td role="cell"><strong>{item.etudiantPrenom} {item.etudiantNom}</strong><span className="student-email">{item.etudiantEmail}</span></td>
          <td role="cell" data-label="Offre">{item.offreTitre}</td><td role="cell" data-label="Entreprise">{item.nomEntreprise}</td>
          <td role="cell" data-label="Période du stage">{item.dateDebut || item.dateFin ? <>{formatStageDate(item.dateDebut)} – {formatStageDate(item.dateFin)}</> : 'Non renseignée'}</td>
          <td role="cell" data-label="Statut"><StatutBadge statut={item.statut} /></td>
          <td role="cell" data-label="Envoi de la convention"><ConventionEnvoiSuivi candidature={item} compact /></td>
          <td role="cell"><div className="admin-actions">
            <button type="button" className="text-button" onClick={() => setDetailsId(item.id)} aria-label={`Voir les détails du stage de ${item.etudiantPrenom} ${item.etudiantNom}`}>Voir les détails</button>
            {peutRelancer(item) && <button className="admin-action admin-action-edit" type="button"
              disabled={processing} onClick={() => relancer(item)}>Relancer l’envoi</button>}
            {item.statut === 'ACCEPTEE' && <div className="stage-decision">
              <button className="admin-action admin-action-unblock" type="button"
                disabled={processing || depotEnCours || Boolean(confirmationIndisponible)}
                aria-describedby={confirmationIndisponible ? `convention-aide-stage-${item.id}` : undefined}
                onClick={() => {
                  setModalError('');
                  setSelection({ ...item, conventionId: convention.document.id });
                }}>Confirmer le stage</button>
              {confirmationIndisponible && <p id={`convention-aide-stage-${item.id}`} className="form-hint">{aideConfirmation}</p>}
            </div>}
          </div></td>
        </tr>)}</tbody>
      </table></div> : !error && <div className="empty-state"><h2>{statut === 'ACCEPTEE' ? 'Aucun stage en attente de confirmation.'
        : statut === 'TERMINEE' ? 'Aucun stage terminé.'
          : statut === FILTRE_ECHECS ? 'Aucun échec d’envoi.' : 'Aucune candidature pour ce filtre.'}</h2></div>
    )}
    {details && <CandidatureDetails candidature={details} admin onClose={() => setDetailsId(null)} />}
    {relanceId !== null && <ConfirmationModal title="Relancer l’envoi de la convention ?"
      message={AVERTISSEMENT_RELANCE} confirmLabel="Confirmer la relance" loading={processing} returnFocusRef={filterRef}
      onCancel={() => setRelanceId(null)} onConfirm={() => relancer(relance, true)} />}
    {selection && <ConfirmationModal title="Confirmer ce stage ?" positive
      message={<>Vous êtes sur le point de confirmer le stage de {selection.etudiantPrenom} {selection.etudiantNom} chez {selection.nomEntreprise}
        {' '}pour l’offre « {selection.offreTitre} ». La convention officielle affichée est « {convention.document?.nomOriginal} ».
        {' '}Le serveur associera la version officielle courante lors de la validation. L’étudiant et l’entreprise pourront ensuite la télécharger.</>}
      confirmLabel="Confirmer le stage" error={modalError} loading={processing} returnFocusRef={filterRef}
      onCancel={() => setSelection(null)} onConfirm={confirmer} />}
  </section>;
}
