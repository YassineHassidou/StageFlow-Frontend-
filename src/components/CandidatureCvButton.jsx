import { useRef, useState } from 'react';
import { getCandidatureErrorMessage } from '../api/apiError.js';
import { telechargerCvCandidature } from '../api/candidaturesApi.js';
import { downloadCvFile } from '../api/cvFile.js';

export default function CandidatureCvButton({ candidature, onUpdate, onError }) {
  const [downloading, setDownloading] = useState(false);
  const inProgress = useRef(false);

  async function download() {
    if (inProgress.current) return;
    inProgress.current = true;
    setDownloading(true);
    onError('');
    try {
      const { blob, disposition } = await telechargerCvCandidature(candidature.id);
      const filename = downloadCvFile(blob, disposition, candidature.cvNomOriginal);
      if ((disposition || candidature.cvNomOriginal) && filename !== candidature.cvNomOriginal) {
        onUpdate(candidature.id, { cvNomOriginal: filename });
      }
    } catch (error) {
      if (error?.response?.status === 404) {
        onUpdate(candidature.id, { aCv: false, cvNomOriginal: null });
        onError('Le CV associé à cette candidature est indisponible.');
      } else {
        onError(getCandidatureErrorMessage(error));
      }
    } finally {
      inProgress.current = false;
      setDownloading(false);
    }
  }

  if (!candidature.aCv) return <span className="muted-value">CV indisponible</span>;
  return <button type="button" className="download-button" disabled={downloading} onClick={download}>
    {downloading ? 'Téléchargement…' : 'Télécharger le CV'}
  </button>;
}
