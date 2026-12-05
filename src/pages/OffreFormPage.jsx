import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createOffre, getOffre, updateOffre } from '../api/offresApi.js';
import { getApiErrorMessage, getFieldErrors } from '../api/apiError.js';
import { isInvalidApiResponse, isObjectRecord } from '../api/responseGuards.js';
import BackendError from '../components/BackendError.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';

const EMPTY_FORM = { titre: '', description: '', duree: '', secteur: '', dateLimite: '' };
const FIELDS = [
  ['titre', 'Titre', 'text'],
  ['description', 'Description', 'textarea'],
  ['duree', 'Durée en mois', 'number'],
  ['secteur', 'Secteur', 'text'],
  ['dateLimite', 'Date limite', 'date'],
];

function FieldError({ children }) {
  if (!children) return null;
  return <span className="field-error">{Array.isArray(children) ? children.join(' ') : children}</span>;
}

export default function OffreFormPage({ mode }) {
  const edition = mode === 'edition';
  const { id } = useParams();
  const navigate = useNavigate();
  const [values, setValues] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(edition);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!edition) return undefined;
    let active = true;
    getOffre(id).then((offre) => {
      if (active && !isObjectRecord(offre)) {
        const invalidResponse = new Error('Réponse offre invalide.');
        invalidResponse.code = 'INVALID_API_RESPONSE';
        throw invalidResponse;
      }
      if (active) setValues({ titre: typeof offre.titre === 'string' ? offre.titre : '', description: typeof offre.description === 'string' ? offre.description : '', duree: Number.isFinite(Number(offre.duree)) ? String(offre.duree) : '', secteur: typeof offre.secteur === 'string' ? offre.secteur : '', dateLimite: typeof offre.dateLimite === 'string' ? offre.dateLimite : '' });
    }).catch((requestError) => { if (active) setError(isInvalidApiResponse(requestError) ? 'Les informations reçues pour cette offre sont invalides.' : getApiErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [edition, id]);

  function modifierChamp(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function enregistrer(event) {
    event.preventDefault();
    setError(''); setFieldErrors({}); setSaving(true);
    const payload = { ...values, duree: Number(values.duree) };
    try {
      if (edition) await updateOffre(id, payload);
      else await createOffre(payload);
      navigate('/entreprise/offres', { replace: true });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
      setFieldErrors(getFieldErrors(requestError));
    } finally { setSaving(false); }
  }

  if (loading) return <section className="content-section"><LoadingMessage>Chargement de l’offre…</LoadingMessage></section>;

  return <section className="content-section form-section">
    <div className="page-heading"><div><p className="eyebrow">Espace entreprise</p><h1>{edition ? 'Modifier une offre' : 'Nouvelle offre'}</h1><p className="page-intro">{edition ? 'Mettez à jour les informations de votre offre.' : 'Renseignez les détails du stage à proposer.'}</p></div></div>
    <form className="offer-form" onSubmit={enregistrer}>
      <BackendError message={error} />
      {FIELDS.map(([name, label, type]) => <label className="form-field" key={name}>
        <span>{label}</span>
        {type === 'textarea'
          ? <textarea rows="6" required value={values[name]} onChange={(event) => modifierChamp(name, event.target.value)} aria-invalid={Boolean(fieldErrors[name])} />
          : <input type={type} required min={type === 'number' ? 1 : undefined} step={type === 'number' ? 1 : undefined} value={values[name]} onChange={(event) => modifierChamp(name, event.target.value)} aria-invalid={Boolean(fieldErrors[name])} />}
        <FieldError>{fieldErrors[name]}</FieldError>
      </label>)}
      <div className="form-actions"><Link className="secondary-button" to="/entreprise/offres">Annuler</Link><button type="submit" className="primary-button form-submit" disabled={saving}>{saving ? 'Enregistrement…' : edition ? 'Enregistrer' : 'Publier l’offre'}</button></div>
    </form>
  </section>;
}
