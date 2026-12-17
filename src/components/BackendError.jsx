export function getBackendError(error) {
  const status = error?.response?.status;
  const data = error?.response?.data;
  const backendMessage = typeof data?.message === 'string' ? data.message
    : typeof data?.detail === 'string' ? data.detail : '';
  if ((status === 401 || status === 403) && /(bloqu|désactiv|desactiv|suspend|inactif|non[\s_-]*actif|locked|disabled)/i.test(backendMessage)) return backendMessage;
  if (status === 401) return backendMessage || 'Adresse e-mail ou mot de passe incorrect.';
  if (status === 403) return backendMessage || 'Vous n’êtes pas autorisé à vous connecter.';
  if (status === 409) return 'Cet email est déjà utilisé';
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
