import { useEffect, useRef, useState } from 'react';
import { getCvProfilErrorMessage } from '../api/apiError.js';
import { CV_FILE_ACCEPT, downloadCvFile, formatFileSize, validateCv } from '../api/cvFile.js';
import { enregistrerCvProfil, telechargerCvProfil } from '../api/profilApi.js';
import BackendError from './BackendError.jsx';
import LandingIcon from './landing/LandingIcon.jsx';

export default function ProfilCvSection({ initialProfile }) {
  const [savedName, setSavedName] = useState(() => initialProfile.aCvProfil
    ? initialProfile.cvProfilNomOriginal || 'CV du profil' : null);
  const [replacing, setReplacing] = useState(false);
  const [selected, setSelected] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [downloadError, setDownloadError] = useState('');
  const [missingFile, setMissingFile] = useState(false);
  const [success, setSuccess] = useState('');
  const fileInput = useRef(null);
  const chooseButton = useRef(null);
  const replaceButton = useRef(null);
  const uploadInProgress = useRef(false);
  const downloadInProgress = useRef(false);

  useEffect(() => {
    if (replacing) chooseButton.current?.focus();
  }, [replacing]);

  function chooseFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const error = validateCv(file);
    setSelected(error ? null : file);
    setUploadError(error);
    setSuccess('');
  }

  function clearSelection() {
    setSelected(null);
    setUploadError('');
  }

  function cancelReplacement() {
    clearSelection();
    setReplacing(false);
    window.requestAnimationFrame(() => replaceButton.current?.focus());
  }

  async function saveCv(event) {
    event.preventDefault();
    if (uploadInProgress.current || downloadInProgress.current) return;
    const validation = validateCv(selected);
    setUploadError(validation);
    if (validation) return;

    uploadInProgress.current = true;
    setUploading(true);
    setSuccess('');
    setDownloadError('');
    try {
      const updated = await enregistrerCvProfil(selected);
      setSavedName(updated.cvProfilNomOriginal);
      setMissingFile(false);
      clearSelection();
      setReplacing(false);
      setSuccess(savedName ? 'Votre CV a été remplacé.' : 'Votre CV a été enregistré.');
      window.requestAnimationFrame(() => replaceButton.current?.focus());
    } catch (error) {
      setUploadError(getCvProfilErrorMessage(error));
    } finally {
      uploadInProgress.current = false;
      setUploading(false);
    }
  }

  async function downloadCv() {
    if (downloadInProgress.current || uploadInProgress.current) return;
    downloadInProgress.current = true;
    setDownloading(true);
    setDownloadError('');
    try {
      const { blob, disposition } = await telechargerCvProfil();
      downloadCvFile(blob, disposition, savedName);
      setMissingFile(false);
    } catch (error) {
      if (error?.response?.status === 404) {
        setMissingFile(true);
        setDownloadError('Le fichier de votre CV est introuvable. Vous pouvez le remplacer en déposant un nouveau fichier.');
      } else {
        setDownloadError(getCvProfilErrorMessage(error));
      }
    } finally {
      downloadInProgress.current = false;
      setDownloading(false);
    }
  }

  return <section className="profile-card profile-cv" aria-labelledby="profil-cv-title">
    <h2 id="profil-cv-title">Mon CV</h2>
    {!savedName && <p className="form-hint">Ajoutez votre CV à votre profil étudiant.</p>}
    {savedName && <div className="profile-cv-row">
      <span className="profile-cv-icon"><LandingIcon name="file" size={22} /></span>
      <div className="profile-cv-file">
        <strong className="profile-cv-name">{savedName}</strong>
        <span className={`status-badge ${missingFile ? 'status-unknown' : 'status-accepted'}`}>
          {missingFile ? 'Fichier indisponible' : 'CV enregistré'}
        </span>
      </div>
      <div className="profile-cv-actions">
        <button type="button" className="secondary-button" disabled={downloading || uploading} onClick={downloadCv}>
          {downloading ? 'Téléchargement…' : 'Télécharger'}
        </button>
        {!replacing && <button ref={replaceButton} type="button" className="secondary-button" onClick={() => {
          setSuccess(''); setReplacing(true);
        }}>Remplacer mon CV</button>}
      </div>
    </div>}
    <BackendError message={downloadError} />
    {success && <p className="profile-success" role="status">{success}</p>}
    {(!savedName || replacing) && <form className="profile-cv-picker" aria-label={replacing ? 'Remplacement du CV' : 'Dépôt du CV'} onSubmit={saveCv}>
      <div className="profile-cv-row">
        {!savedName && <span className="profile-cv-icon"><LandingIcon name="file" size={22} /></span>}
        <div className="profile-cv-file">
          <input ref={fileInput} type="file" name="cv" accept={CV_FILE_ACCEPT} disabled={uploading} onChange={chooseFile} hidden />
          <button ref={chooseButton} type="button" className="secondary-button" disabled={uploading}
            aria-describedby={uploadError ? 'profil-cv-aide profil-cv-erreur' : 'profil-cv-aide'}
            onClick={() => fileInput.current.click()}>Choisir un fichier</button>
          <p id="profil-cv-aide" className="form-hint">PDF, DOC ou DOCX, 5 Mo maximum.</p>
        </div>
      </div>
      {selected && <div className="selected-file profile-cv-selection">
        <span className="profile-cv-name">{selected.name} · {formatFileSize(selected.size)}</span>
        <button type="button" className="text-button" disabled={uploading} onClick={() => {
          clearSelection(); chooseButton.current?.focus();
        }}>Retirer la sélection</button>
      </div>}
      {uploadError && <p id="profil-cv-erreur" className="field-error profile-cv-error" role="alert">{uploadError}</p>}
      <div className="profile-cv-actions">
        {replacing && <button type="button" className="secondary-button" disabled={uploading} onClick={cancelReplacement}>Annuler le remplacement</button>}
        <button type="submit" className="primary-button form-submit" disabled={!selected || uploading || downloading}>
          {uploading ? 'Enregistrement…' : replacing ? 'Enregistrer le nouveau CV' : 'Enregistrer mon CV'}
        </button>
      </div>
    </form>}
  </section>;
}
