import { useRef, useState } from 'react';
import { getConventionErrorMessage } from '../api/apiError.js';
import { downloadFile } from '../api/cvFile.js';
import BackendError from './BackendError.jsx';

export default function ConventionDownloadButton({ telecharger, fallback, label, disabled, onStart, onEnd, onMissing }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const inProgress = useRef(false);

  async function enregistrerFichier() {
    if (inProgress.current || disabled) return;
    inProgress.current = true;
    setLoading(true);
    setError('');
    onStart?.();
    try {
      const { blob, disposition } = await telecharger();
      downloadFile(blob, disposition, fallback);
    } catch (requestError) {
      const message = getConventionErrorMessage(requestError);
      if (requestError?.response?.status === 404 && onMissing) onMissing(message);
      else setError(message);
    } finally {
      inProgress.current = false;
      setLoading(false);
      onEnd?.();
    }
  }

  return <div className="convention-download">
    <button type="button" className="secondary-button" disabled={disabled || loading} onClick={enregistrerFichier}>
      {loading ? 'Téléchargement…' : label}
    </button>
    <BackendError message={error} />
  </div>;
}
