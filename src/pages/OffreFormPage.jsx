import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createOffre, getOffre, updateOffre } from '../api/offresApi.js';
import { getApiErrorMessage, getFieldErrors, getOffreConflictMessage } from '../api/apiError.js';
import { isInvalidApiResponse, isObjectRecord } from '../api/responseGuards.js';
import BackendError from '../components/BackendError.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';

const EMPTY_FORM = { titre: '', description: '', duree: '', secteur: '', dateLimite: '', places: '1', lieu: '', competences: '', dateDebut: '', dateFin: '' };
const FIELDS = [
  ['titre', 'Titre', 'text'],
  ['description', 'Description', 'textarea'],
  ['duree', 'Durée en mois', 'number'],
  ['secteur', 'Secteur', 'text'],
  ['dateLimite', 'Date limite', 'date'],
  ['places', 'Nombre de places', 'number'],
  ['lieu', 'Lieu du stage', 'text', false],
  ['competences', 'Compétences requises', 'textarea', false],
  ['dateDebut', 'Date de début du stage', 'date', false],
  ['dateFin', 'Date de fin du stage', 'date', false],
];

function FieldError({ children, id }) {
  if (!children) return null;
  return <span className="field-error" id={id}>{Array.isArray(children) ? children.join(' ') : children}</span>;
}

export default function OffreFormPage({ mode }) {
  const edition = mode === 'edition';
  const { id } = useParams();
  const navigate = useNavigate();
  const [values, setValues] = useState(EMPTY_FORM);
  const [datesInitiales, setDatesInitiales] = useState({ dateDebut: '', dateFin: '' });
  const [initialPlaces, setInitialPlaces] = useState(null);
  const [assignedPlaces, setAssignedPlaces] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(edition);
  const [saving, setSaving] = useState(false);
  const enregistrement = useRef(false);

  useEffect(() => {
    if (!edition) return undefined;
    let active = true;
    setLoading(true);
    setInitialPlaces(null);
    setError('');
    getOffre(id).then((offre) => {
      if (active && !isObjectRecord(offre)) {
        const invalidResponse = new Error('Réponse offre invalide.');
        invalidResponse.code = 'INVALID_API_RESPONSE';
        throw invalidResponse;
      }
      const places = Number.isInteger(offre?.places) && offre.places >= 1 ? offre.places : 1;
      if (active) {
        setInitialPlaces(places);
        setAssignedPlaces(Number.isInteger(offre.placesAttribuees) ? offre.placesAttribuees : null);
        setValues({
        titre: typeof offre.titre === 'string' ? offre.titre : '',
        description: typeof offre.description === 'string' ? offre.description : '',
        duree: Number.isFinite(Number(offre.duree)) ? String(offre.duree) : '',
        secteur: typeof offre.secteur === 'string' ? offre.secteur : '',
        dateLimite: typeof offre.dateLimite === 'string' ? offre.dateLimite : '',
        places: String(places),
        lieu: typeof offre.lieu === 'string' ? offre.lieu : '',
        competences: typeof offre.competences === 'string' ? offre.competences : '',
        dateDebut: typeof offre.dateDebut === 'string' ? offre.dateDebut : '',
        dateFin: typeof offre.dateFin === 'string' ? offre.dateFin : '',
        });
      }
      if (active) setDatesInitiales({
        dateDebut: typeof offre.dateDebut === 'string' ? offre.dateDebut : '',
        dateFin: typeof offre.dateFin === 'string' ? offre.dateFin : '',
      });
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
    if (enregistrement.current) return;
    setError(''); setFieldErrors({});
    const places = Number(values.places);
    if (!Number.isInteger(places) || places < 1) {
      const message = 'Le nombre de places doit être au moins égal à 1.';
      setFieldErrors({ places: message });
      setError(message);
      return;
    }
    if (edition && places !== initialPlaces && assignedPlaces !== null && places < assignedPlaces) {
      setFieldErrors({ places: 'Le nombre de places ne peut pas être inférieur au nombre déjà attribué.' });
      return;
    }
    const dateDebutEffective = values.dateDebut || (edition ? datesInitiales.dateDebut : '');
    const dateFinEffective = values.dateFin || (edition ? datesInitiales.dateFin : '');
    if (dateDebutEffective && dateFinEffective && dateFinEffective < dateDebutEffective) {
      const message = 'La date de fin doit être égale ou postérieure à la date de début.';
      setFieldErrors({ dateFin: message });
      setError(message);
      return;
    }
    enregistrement.current = true;
    setSaving(true);
    const payload = {
      ...values,
      duree: Number(values.duree),
      places,
    };
    if (edition && places === initialPlaces) delete payload.places;
    ['lieu', 'competences', 'dateDebut', 'dateFin'].forEach((name) => {
      if (values[name].trim()) payload[name] = values[name].trim();
      else if (edition && ['lieu', 'competences'].includes(name)) payload[name] = '';
      else delete payload[name];
    });
    try {
      if (edition) await updateOffre(id, payload);
      else await createOffre(payload);
      navigate('/entreprise/offres', { replace: true });
    } catch (requestError) {
      const errors = getFieldErrors(requestError);
      setError(getOffreConflictMessage(requestError));
      setFieldErrors(errors);
      if (edition && requestError?.response?.status === 409 && errors.places) {
        try {
          const offre = await getOffre(id);
          if (Number.isInteger(offre?.placesAttribuees)) setAssignedPlaces(offre.placesAttribuees);
        } catch { /* Conserver le message original et les saisies. */ }
      }
    } finally {
      enregistrement.current = false;
      setSaving(false);
    }
  }

  if (loading) return <section className="content-section"><LoadingMessage>Chargement de l’offre…</LoadingMessage></section>;

  if (edition && initialPlaces === null) return <section className="content-section">
    <BackendError message={error} />
    <Link className="secondary-button" to="/entreprise/offres">Retour aux offres</Link>
  </section>;

  return <section className="content-section form-section">
    <div className="page-heading"><div><p className="eyebrow">Espace entreprise</p><h1>{edition ? 'Modifier une offre' : 'Nouvelle offre'}</h1><p className="page-intro">{edition ? 'Mettez à jour les informations de votre offre.' : 'Renseignez les détails du stage à proposer.'}</p></div></div>
    <form className="offer-form" onSubmit={enregistrer}>
      <BackendError message={error} />
      {FIELDS.map(([name, label, type, required = true]) => <label className="form-field" key={name}>
        <span>{label}</span>
        {type === 'textarea'
          ? <textarea name={name} maxLength={5000} rows="6" required={required} value={values[name]} readOnly={saving} onChange={(event) => modifierChamp(name, event.target.value)} aria-invalid={Boolean(fieldErrors[name])} />
          : <input name={name} maxLength={type === 'text' ? 255 : undefined} type={type} required={required} min={type === 'number' ? 1 : undefined} step={type === 'number' ? 1 : undefined} value={values[name]} readOnly={saving} onChange={(event) => modifierChamp(name, event.target.value)} aria-invalid={Boolean(fieldErrors[name])}
            aria-describedby={[name === 'places' && assignedPlaces !== null && 'offre-places-aide', fieldErrors[name] && `offre-${name}-erreur`].filter(Boolean).join(' ') || undefined} />}
        {name === 'places' && assignedPlaces !== null && <span className="form-hint" id="offre-places-aide">
          {assignedPlaces === 1 ? '1 place est déjà attribuée à cette offre.' : `${assignedPlaces} places sont déjà attribuées à cette offre.`}
        </span>}
        <FieldError id={`offre-${name}-erreur`}>{fieldErrors[name]}</FieldError>
      </label>)}
      <div className="form-actions"><Link className="secondary-button" to="/entreprise/offres">Annuler</Link><button type="submit" className="primary-button form-submit" disabled={saving}>{saving ? 'Enregistrement…' : edition ? 'Enregistrer' : 'Publier l’offre'}</button></div>
    </form>
  </section>;
}
