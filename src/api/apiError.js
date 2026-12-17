export function getApiErrorMessage(error) {
  const status = error?.response?.status;
  if (status === 401) return 'Votre session a expiré. Veuillez vous reconnecter.';
  if (status === 403) return 'Vous n’êtes pas autorisé à effectuer cette action.';
  if (status === 404) return 'Cette offre est introuvable ou n’existe plus.';
  if (status === 409) return 'Vous avez déjà postulé à cette offre';
  if (status === 400) return error.response?.data?.message || 'Veuillez vérifier les champs saisis.';
  if (!error?.response) return 'Impossible de contacter le serveur. Vérifiez votre connexion.';
  return 'Une erreur est survenue. Veuillez réessayer.';
}

export function getCandidatureErrorMessage(error) {
  const { status, data } = error?.response ?? {};
  if ([400, 403, 404, 409].includes(status) && typeof data?.message === 'string' && data.message.trim()) {
    return data.message;
  }
  if (status === 403) return 'Vous n’êtes pas autorisé à consulter ou modifier cette candidature.';
  if (status === 404) return 'Cette candidature est introuvable ou n’existe plus.';
  if (status === 400) return 'Cette candidature ne peut plus être traitée.';
  if (status === 409) return 'La candidature a changé. Vérifiez son statut avant de réessayer.';
  return getApiErrorMessage(error);
}

export function getEvaluationErrorMessage(error) {
  const { status, data } = error?.response ?? {};
  if (typeof data?.message === 'string' && data.message.trim()) return data.message;
  if (status === 415) return 'Le format de l’évaluation est invalide.';
  return getCandidatureErrorMessage(error);
}

export function getAdminCandidatureErrorMessage(error) {
  if (error?.code === 'INVALID_API_RESPONSE') return error.message;
  const { status, data } = error?.response ?? {};
  if (status >= 500) return 'Une erreur interne est survenue. Actualisez la liste pour vérifier l’état du dossier.';
  if (status === 404 && !(typeof data?.message === 'string' && data.message.trim())) {
    return 'Cette candidature ou sa convention PDF est introuvable.';
  }
  return getCandidatureErrorMessage(error);
}

export function getConventionErrorMessage(error) {
  const { status, data } = error?.response ?? {};
  const fichier = getFieldErrors(error).fichier;
  if (Array.isArray(fichier) && fichier.length) return fichier.join(' ');
  if (typeof fichier === 'string' && fichier.trim()) return fichier;
  if (typeof data?.message === 'string' && data.message.trim()) return data.message;
  if (error?.code === 'INVALID_API_RESPONSE') return error.message;
  if (status === 404) return 'Cette convention est indisponible.';
  if (status === 415) return 'Le format de la requête de dépôt est invalide.';
  return getApiErrorMessage(error);
}

export function getProfilErrorMessage(error) {
  if (error?.code === 'INVALID_API_RESPONSE') return error.message;
  const { status, data } = error?.response ?? {};
  if (status === 404) return 'Ce profil étudiant est introuvable.';
  if (status === 409) return data?.message || 'Un identifiant est déjà utilisé.';
  return getApiErrorMessage(error);
}

export function getOffreConflictMessage(error) {
  return error?.response?.status === 409
    ? error.response.data?.message || 'L’offre ne peut pas être modifiée dans son état actuel.'
    : getApiErrorMessage(error);
}

export function getCvProfilErrorMessage(error) {
  const { status, data } = error?.response ?? {};
  const field = getFieldErrors(error).cv;
  if (Array.isArray(field) && field.length) return field.join(' ');
  if (typeof field === 'string' && field) return field;
  if (error?.code === 'INVALID_API_RESPONSE') return error.message;
  if (status === 413) return 'Le fichier est trop volumineux. Choisissez un CV de 5 Mo maximum.';
  if (status === 415) return 'Le format de la requête est invalide. Sélectionnez à nouveau votre CV.';
  if (status === 403) return 'Vous n’êtes pas autorisé à accéder à ce CV.';
  if (status === 404) return data?.message || 'Le CV du profil est introuvable.';
  if (status >= 500) return data?.message || 'Le serveur n’a pas pu traiter votre CV. Réessayez.';
  return getApiErrorMessage(error);
}

export function getAdminErrorMessage(error) {
  const { status, data } = error?.response ?? {};
  if (typeof data?.message === 'string' && data.message.trim()) return data.message;
  if (status === 403) return 'Vous n’êtes pas autorisé à gérer ces utilisateurs.';
  if (status === 404) return 'Cet utilisateur est introuvable ou n’existe plus.';
  if (status === 409) return 'Les données ont changé. Actualisez la liste avant de réessayer.';
  return getApiErrorMessage(error);
}

export function getFieldErrors(error) {
  const fields = error?.response?.data?.fieldErrors;
  return fields && typeof fields === 'object' ? fields : {};
}
