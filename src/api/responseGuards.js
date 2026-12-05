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
