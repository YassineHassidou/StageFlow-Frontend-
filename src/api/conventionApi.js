import axiosClient from './axiosClient.js';
import { readFileResponse } from './cvFile.js';
import { conventionDocumentOrThrow } from './responseGuards.js';

const ROUTE_OFFICIELLE = '/api/admin/convention-document';
export const CONVENTION_ACCEPT = '.pdf,application/pdf';
const TAILLE_MAXIMALE = 10 * 1024 * 1024;

export function validerConvention(fichier) {
  if (!fichier) return 'Veuillez sélectionner un fichier PDF.';
  if (!fichier.size) return 'Le fichier sélectionné est vide.';
  if (!/^.+\.pdf$/i.test(fichier.name)) return 'Seuls les fichiers PDF sont acceptés.';
  if (fichier.size > TAILLE_MAXIMALE) return 'La convention ne doit pas dépasser 10 Mio.';
  return '';
}

export async function getConventionOfficielle() {
  const { data } = await axiosClient.get(ROUTE_OFFICIELLE);
  return conventionDocumentOrThrow(data);
}

export async function deposerConvention(fichier) {
  const formData = new FormData();
  formData.append('fichier', fichier);
  const { data } = await axiosClient.post(ROUTE_OFFICIELLE, formData);
  return conventionDocumentOrThrow(data);
}

export function telechargerConventionOfficielle() {
  return readFileResponse(axiosClient.get(`${ROUTE_OFFICIELLE}/telecharger`, { responseType: 'blob' }));
}

export function telechargerConventionCandidature(candidatureId) {
  return readFileResponse(axiosClient.get(`/api/candidatures/${candidatureId}/convention`, { responseType: 'blob' }));
}
