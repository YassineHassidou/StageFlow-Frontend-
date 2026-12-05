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
  const status = error?.response?.status;
  if (status === 403) return 'Vous n’êtes pas autorisé à consulter ou modifier cette candidature.';
  if (status === 404) return 'Cette candidature est introuvable ou n’existe plus.';
  if (status === 400) return error.response?.data?.message || 'Cette candidature ne peut plus être traitée.';
  return getApiErrorMessage(error);
}

export function getAdminErrorMessage(error) {
  const status = error?.response?.status;
  const data = error?.response?.data;
  if (status === 400) {
    const fieldErrors = data?.fieldErrors && typeof data.fieldErrors === 'object'
      ? Object.values(data.fieldErrors).flat().join(' ')
      : '';
    return [data?.message, fieldErrors].filter(Boolean).join(' ') || 'Cette action ne peut pas être effectuée.';
  }
  if (status === 403) return 'Vous n’êtes pas autorisé à gérer ces utilisateurs.';
  if (status === 404) return 'Cet utilisateur est introuvable ou n’existe plus.';
  return getApiErrorMessage(error);
}

export function getFieldErrors(error) {
  const fields = error?.response?.data?.fieldErrors;
  return fields && typeof fields === 'object' ? fields : {};
}
