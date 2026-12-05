import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getOffre } from '../api/offresApi.js';
import { getMesCandidatures, postuler } from '../api/candidaturesApi.js';
import { getApiErrorMessage } from '../api/apiError.js';
import { isInvalidApiResponse, isObjectRecord, objectArrayOrThrow } from '../api/responseGuards.js';
import BackendError from '../components/BackendError.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';

export default function OffreDetailPage() {
  const { id } = useParams();
  const [offre, setOffre] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [candidatureEnvoyee, setCandidatureEnvoyee] = useState(false);
  const [formOuvert, setFormOuvert] = useState(false);
  const [cv, setCv] = useState('');
  const [diplome, setDiplome] = useState('');
  const [envoiEnCours, setEnvoiEnCours] = useState(false);
  const [erreurCandidature, setErreurCandidature] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setOffre(null);
    setError('');
    setCandidatureEnvoyee(false);
    setFormOuvert(false);
    setErreurCandidature('');
    Promise.all([getOffre(id), getMesCandidatures()]).then(([data, candidatureData]) => {
      if (!active) return;
      const candidatures = objectArrayOrThrow(candidatureData);
      if (!isObjectRecord(data) || data.id == null || typeof data.titre !== 'string'
        || typeof data.description !== 'string' || typeof data.secteur !== 'string'
        || typeof data.nomEntreprise !== 'string' || typeof data.dateLimite !== 'string'
        || typeof data.datePublication !== 'string' || !Number.isFinite(Number(data.duree))) {
        const invalidResponse = new Error('Réponse offre invalide.');
        invalidResponse.code = 'INVALID_API_RESPONSE';
        throw invalidResponse;
      }
      setOffre(data);
      setCandidatureEnvoyee(candidatures.some((candidature) => String(candidature?.offreId) === String(id)));
    })
      .catch((requestError) => { if (active) setError(isInvalidApiResponse(requestError) ? 'Les informations reçues pour cette offre sont invalides.' : getApiErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  async function envoyerCandidature(event) {
    event.preventDefault();
    setEnvoiEnCours(true);
    setErreurCandidature('');
    try {
      await postuler(id, { cv, diplome });
      setCandidatureEnvoyee(true);
      setFormOuvert(false);
    } catch (requestError) {
      const status = requestError?.response?.status;
      if (status === 409) setErreurCandidature('Vous avez déjà postulé à cette offre');
      else if (status === 400) setErreurCandidature('La date limite de cette offre est dépassée.');
      else setErreurCandidature(getApiErrorMessage(requestError));
    } finally { setEnvoiEnCours(false); }
  }

  return <section className="content-section detail-section">
    <Link className="back-link" to="/etudiant/offres">← Retour aux offres</Link>
    {loading ? <LoadingMessage>Chargement de l’offre…</LoadingMessage> : error ? <BackendError message={error} /> : offre && <article className="detail-card">
      <div className="detail-topline"><span className="sector-chip">{offre.secteur}</span><span className="offer-duration">{offre.duree} mois</span></div>
      <h1>{offre.titre}</h1>
      <p className="detail-company">{offre.nomEntreprise}</p>
      <div className="detail-dates"><p><span>Date de publication</span><time dateTime={offre.datePublication}>{offre.datePublication}</time></p><p><span>Date limite</span><time dateTime={offre.dateLimite}>{offre.dateLimite}</time></p></div>
      <div className="detail-description"><h2>Description</h2><p>{offre.description}</p></div>
      {candidatureEnvoyee ? <p className="application-success" role="status">Candidature envoyée</p> : formOuvert ? <form className="application-form" onSubmit={envoyerCandidature}>
        <h2>Votre candidature</h2>
        <label className="form-field"><span>Lien du CV</span><input type="url" value={cv} onChange={(event) => setCv(event.target.value)} placeholder="https://…" /></label>
        <label className="form-field"><span>Diplôme</span><input value={diplome} onChange={(event) => setDiplome(event.target.value)} /></label>
        <BackendError message={erreurCandidature} />
        <div className="application-actions"><button className="secondary-button" type="button" disabled={envoiEnCours} onClick={() => { setFormOuvert(false); setErreurCandidature(''); }}>Annuler</button><button className="primary-button apply-button" type="submit" disabled={envoiEnCours}>{envoiEnCours ? 'Envoi…' : 'Envoyer ma candidature'}</button></div>
      </form> : <button className="primary-button apply-button" type="button" onClick={() => setFormOuvert(true)}>Postuler</button>}
    </article>}
  </section>;
}
