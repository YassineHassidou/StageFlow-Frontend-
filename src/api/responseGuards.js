import { readStageDateParts } from './stageDates.js';

export function objectArrayOrThrow(value) {
  if (!Array.isArray(value)) {
    const error = new Error('Réponse de liste invalide.');
    error.code = 'INVALID_API_RESPONSE';
    throw error;
  }
  return value.filter((item) => item !== null && typeof item === 'object' && !Array.isArray(item));
}

export function isObjectRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function isInvalidApiResponse(error) {
  return error?.code === 'INVALID_API_RESPONSE';
}

export function isAdminUserResponse(user) {
  return isObjectRecord(user) && Number.isInteger(user.id) && ['ADMIN', 'ETUDIANT', 'ENTREPRISE'].includes(user.role)
    && typeof user.email === 'string' && typeof user.actif === 'boolean'
    && [user.nom, user.prenom, user.nomEntreprise, user.telephone].every((value) => value == null || typeof value === 'string');
}

export function hasCandidatureCvMetadata({ aCv, cvNomOriginal, sourceCv }) {
  return typeof aCv === 'boolean' && (cvNomOriginal == null || typeof cvNomOriginal === 'string')
    && (sourceCv == null || sourceCv === 'PROFIL' || sourceCv === 'CANDIDATURE');
}

export function hasCandidatureStageMetadata({ dateDebut, dateFin, dateConfirmation, dateFinReelle, evaluation, conventionAssociee }) {
  return [dateDebut, dateFin, dateConfirmation, dateFinReelle].every((value) => value == null || typeof value === 'string')
    && (conventionAssociee === undefined || typeof conventionAssociee === 'boolean')
    && (evaluation == null || isEvaluationResponse(evaluation));
}

function isNullableLocalDateTime(value) {
  return value === null || Boolean(readStageDateParts(value)?.hour);
}

function hasAdminConventionTracking(candidature) {
  const { statutEnvoiConvention, dateEnvoiConvention, dateDerniereTentativeConvention,
    nombreTentativesConvention, erreurEnvoiConvention, envoiSimule, resultatIncertain } = candidature;
  const fields = [statutEnvoiConvention, dateEnvoiConvention, dateDerniereTentativeConvention,
    nombreTentativesConvention, erreurEnvoiConvention, envoiSimule, resultatIncertain];
  if (fields.every((value) => value === undefined)) return true;
  return [null, 'EN_ATTENTE', 'ENVOYE', 'ECHEC'].includes(statutEnvoiConvention)
    && [dateEnvoiConvention, dateDerniereTentativeConvention].every(isNullableLocalDateTime)
    && Number.isInteger(nombreTentativesConvention) && nombreTentativesConvention >= 0
    && (erreurEnvoiConvention === null || typeof erreurEnvoiConvention === 'string')
    && typeof envoiSimule === 'boolean' && typeof resultatIncertain === 'boolean';
}

export function isAdminCandidatureResponse(item) {
  return isObjectRecord(item) && item.id != null && item.offreId != null
    && [item.offreTitre, item.nomEntreprise, item.etudiantNom, item.etudiantPrenom, item.etudiantEmail,
      item.statut, item.dateCandidature].every((value) => typeof value === 'string')
    && hasCandidatureStageMetadata(item) && hasAdminConventionTracking(item);
}

export function adminCandidaturesOrThrow(data) {
  if (Array.isArray(data) && data.every(isAdminCandidatureResponse)) return data;
  const error = new Error('La liste des dossiers reçue est invalide. Actualisez la page.');
  error.code = 'INVALID_API_RESPONSE';
  throw error;
}

export function adminCandidatureOrThrow(item, id) {
  if (isAdminCandidatureResponse(item) && item.id === id) return item;
  const error = new Error('La réponse reçue pour le dossier est invalide. Actualisez la liste pour vérifier son état.');
  error.code = 'INVALID_API_RESPONSE';
  throw error;
}

export function conventionDocumentOrThrow(document) {
  if (isObjectRecord(document)) {
    const { disponible, id, nomOriginal, taille, dateDepot } = document;
    if (disponible === false && [id, nomOriginal, taille, dateDepot].every((value) => value === null)) return document;
    if (disponible === true && Number.isInteger(id) && id > 0 && typeof nomOriginal === 'string' && nomOriginal.trim()
      && Number.isInteger(taille) && taille > 0 && typeof dateDepot === 'string') return document;
  }
  const error = new Error('Les informations reçues pour la convention officielle sont invalides.');
  error.code = 'INVALID_API_RESPONSE';
  throw error;
}

function isEvaluationResponse(evaluation) {
  if (!isObjectRecord(evaluation)) return false;
  const { id, note, commentaire, dateEvaluation } = evaluation;
  return (id == null || Number.isInteger(id)) && Number.isInteger(note) && note >= 0 && note <= 20
    && (commentaire == null || typeof commentaire === 'string')
    && (dateEvaluation == null || typeof dateEvaluation === 'string');
}

export function hasOffreCapacity(offre) {
  if (!isObjectRecord(offre)) return false;
  const { places, placesAttribuees, placesRestantes } = offre;
  return Number.isInteger(places) && places >= 1 && [placesAttribuees, placesRestantes]
    .every((value) => Number.isInteger(value) && value >= 0);
}
