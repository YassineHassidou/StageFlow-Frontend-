export function getBackendError(error) {
  const status = error?.response?.status;
  if (status === 401) return 'Email ou mot de passe incorrect';
  if (status === 409) return 'Cet email est déjà utilisé';
  const data = error?.response?.data;
  if (status === 400) {
    const fields = data?.errors || data?.fieldErrors;
    if (Array.isArray(fields)) return fields.map((item) => `${item.field || item.champ || 'Champ'} : ${item.defaultMessage || item.message || 'valeur invalide'}`).join(' · ');
    if (fields && typeof fields === 'object') return Object.entries(fields).map(([field, message]) => `${field} : ${message}`).join(' · ');
    if (typeof data?.message === 'string') return data.message;
    return 'Veuillez vérifier les champs saisis.';
  }
  return data?.message || 'Une erreur est survenue. Veuillez réessayer.';
}

export default function BackendError({ message }) {
  return message ? <p className="error-message" role="alert">{message}</p> : null;
}
