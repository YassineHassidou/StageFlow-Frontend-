import { useRef, useState } from 'react';
import { getConventionErrorMessage } from '../api/apiError.js';
import { CONVENTION_ACCEPT, deposerConvention, telechargerConventionOfficielle, validerConvention } from '../api/conventionApi.js';
import { formatFileSize } from '../api/cvFile.js';
import { formatStageDate } from '../api/stageDates.js';
import BackendError from './BackendError.jsx';
import ConfirmationModal from './ConfirmationModal.jsx';
import ConventionDownloadButton from './ConventionDownloadButton.jsx';
import LoadingMessage from './LoadingMessage.jsx';
import LandingIcon from './landing/LandingIcon.jsx';

export default function AdminConventionSection({ meta, actualiser, onDepose, onDepotEnCours, confirmationEnCours }) {
  const { document, loading, error } = meta;
  const [selected, setSelected] = useState(null);
  const [replacing, setReplacing] = useState(false);
  const [confirmReplacement, setConfirmReplacement] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [downloadError, setDownloadError] = useState('');
  const [success, setSuccess] = useState('');
  const inputRef = useRef(null);
  const chooseRef = useRef(null);
  const replaceRef = useRef(null);
  const titleRef = useRef(null);
  const upload = useRef(false);
  const disponible = document?.disponible === true;
  const disabled = uploading || downloading || loading || confirmationEnCours || Boolean(error);

  function resetSelection() {
    setSelected(null);
    setUploadError('');
  }

  function choisirFichier(event) {
    const fichier = event.target.files?.[0];
    event.target.value = '';
    if (!fichier) return;
    const validation = validerConvention(fichier);
    setSelected(validation ? null : fichier);
    setUploadError(validation);
    setSuccess('');
  }

  async function envoyer() {
    if (upload.current || disabled || !selected) return;
    upload.current = true;
    setUploading(true);
    onDepotEnCours(true);
    setUploadError('');
    setDownloadError('');
    setSuccess('');
    try {
      const nouveauDocument = await deposerConvention(selected);
      onDepose(nouveauDocument);
      resetSelection();
      setReplacing(false);
      setSuccess(disponible ? 'La convention officielle a été remplacée avec succès.' : 'La convention officielle a été déposée avec succès.');
    } catch (requestError) {
      setUploadError(getConventionErrorMessage(requestError));
      const status = requestError?.response?.status;
      if (!status || status >= 500) await actualiser();
    } finally {
      upload.current = false;
      setUploading(false);
      onDepotEnCours(false);
      if (confirmReplacement) setConfirmReplacement(false);
      else window.requestAnimationFrame(() => (replaceRef.current || chooseRef.current)?.focus());
    }
  }

  function validerDepot(event) {
    event.preventDefault();
    if (disabled || !selected) return;
    if (disponible) setConfirmReplacement(true);
    else envoyer();
  }

  return <section className="profile-card profile-cv admin-convention" aria-labelledby="convention-officielle-titre">
    <h2 ref={titleRef} id="convention-officielle-titre" tabIndex={-1}>Convention officielle</h2>
    {loading && <LoadingMessage>Vérification de la convention…</LoadingMessage>}
    <BackendError message={error} />
    {error && <button type="button" className="secondary-button admin-convention-retry" onClick={actualiser}>Réessayer</button>}
    {document && <div className="profile-cv-row">
      <span className="profile-cv-icon" aria-hidden="true"><LandingIcon name="file" size={22} /></span>
      <div className="profile-cv-file">
        <span className={`status-badge ${disponible ? 'status-accepted' : 'status-unknown'}`}>{disponible ? 'Disponible' : 'Indisponible'}</span>
        {disponible ? <>
          <strong className="profile-cv-name">{document.nomOriginal}</strong>
          <p className="form-hint">{formatFileSize(document.taille)} · Dépôt {formatStageDate(document.dateDepot)}</p>
          <p className="form-hint">Cette convention sera associée aux prochaines confirmations de stage.</p>
        </> : <p className="form-hint">Aucune convention officielle valide n’est disponible. Déposez un fichier PDF pour pouvoir confirmer les stages.</p>}
      </div>
      {disponible && <div className="profile-cv-actions">
        <ConventionDownloadButton telecharger={telechargerConventionOfficielle} fallback={document.nomOriginal}
          label="Télécharger" disabled={uploading || loading || confirmationEnCours || Boolean(error)}
          onStart={() => { setDownloading(true); setDownloadError(''); }} onEnd={() => setDownloading(false)}
          onMissing={(message) => { setDownloadError(message); actualiser(); }} />
        {!replacing && <button ref={replaceRef} type="button" className="secondary-button" disabled={disabled} onClick={() => {
          setSuccess('');
          setReplacing(true);
          window.requestAnimationFrame(() => chooseRef.current?.focus());
        }}>Remplacer la convention</button>}
      </div>}
    </div>}
    <BackendError message={downloadError} />
    {success && <p className="profile-success" role="status">{success}</p>}
    {document && (!disponible || replacing) && <form className="profile-cv-picker" onSubmit={validerDepot}>
      <div className="profile-cv-row">
        <input ref={inputRef} type="file" name="fichier" accept={CONVENTION_ACCEPT} disabled={disabled} onChange={choisirFichier} hidden />
        <button ref={chooseRef} type="button" className="secondary-button" disabled={disabled}
          aria-describedby={uploadError ? 'convention-aide convention-erreur' : 'convention-aide'}
          onClick={() => inputRef.current.click()}>Choisir un fichier</button>
        <p id="convention-aide" className="form-hint">Fichier PDF uniquement, 10 Mo maximum.</p>
      </div>
      {selected && <div className="selected-file profile-cv-selection">
        <span className="profile-cv-icon" aria-hidden="true"><LandingIcon name="file" size={18} /></span>
        <span className="profile-cv-name">{selected.name} · {formatFileSize(selected.size)}</span>
        <button type="button" className="text-button" disabled={uploading} onClick={() => {
          resetSelection();
          chooseRef.current?.focus();
        }}>Retirer la sélection</button>
      </div>}
      {uploadError && <p id="convention-erreur" className="field-error profile-cv-error" role="alert">{uploadError}</p>}
      <div className="profile-cv-actions">
        {replacing && <button type="button" className="secondary-button" disabled={uploading} onClick={() => {
          resetSelection();
          setReplacing(false);
          window.requestAnimationFrame(() => replaceRef.current?.focus());
        }}>Annuler le remplacement</button>}
        <button type="submit" className="primary-button form-submit" disabled={!selected || disabled}>
          {uploading ? 'Dépôt en cours…' : disponible ? 'Valider le remplacement' : 'Déposer la convention'}
        </button>
      </div>
    </form>}
    {confirmReplacement && <ConfirmationModal title="Remplacer la convention officielle ?" positive
      message={<>Le nouveau document « {selected.name} » sera utilisé pour les prochaines confirmations.
        Les stages déjà confirmés conserveront leur convention actuelle.</>}
      confirmLabel="Confirmer le remplacement" loading={uploading} returnFocusRef={titleRef}
      onCancel={() => setConfirmReplacement(false)} onConfirm={envoyer} />}
  </section>;
}
