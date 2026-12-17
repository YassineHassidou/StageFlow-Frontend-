import axiosClient from './axiosClient.js';
import { readCvResponse } from './cvFile.js';
import { IDENTITY_FIELDS, trimOuterWhitespace } from './identiteEtudiant.js';

const MAX_CANDIDATURE_SIZE = 6 * 1024 * 1024;

export async function postuler(offreId, { cv, motivation, diplome, identityChanges }) {
  const formData = new FormData();
  if (cv) formData.append('cv', cv);
  formData.append('motivation', trimOuterWhitespace(motivation));
  const historicalDiploma = trimOuterWhitespace(diplome);
  if (historicalDiploma) formData.append('diplome', historicalDiploma);
  for (const name of Object.keys(IDENTITY_FIELDS)) {
    const value = identityChanges[name];
    if (value) formData.append(name, value);
  }
  // La sérialisation du navigateur inclut les en-têtes et séparateurs multipart.
  const multipart = await new Response(formData).blob();
  if (multipart.size > MAX_CANDIDATURE_SIZE) {
    const error = new Error('La candidature complète dépasse 6 Mo. Réduisez la taille du document ou du texte saisi.');
    error.code = 'MULTIPART_TOO_LARGE';
    throw error;
  }
  const { data } = await axiosClient.post(`/api/offres/${offreId}/candidatures`, formData);
  return data;
}

export function telechargerCvCandidature(id) {
  return readCvResponse(axiosClient.get(`/api/candidatures/${id}/cv`, { responseType: 'blob' }));
}

export async function getMesCandidatures(statut) {
  const { data } = await axiosClient.get('/api/etudiant/candidatures', statut ? { params: { statut } } : undefined);
  return data;
}

export async function getCandidaturesEntreprise(offreId, statut) {
  const params = {};
  if (offreId) params.offreId = offreId;
  if (statut) params.statut = statut;
  const { data } = await axiosClient.get('/api/entreprise/candidatures', { params });
  return data;
}

export async function accepterCandidature(id) {
  const { data } = await axiosClient.put(`/api/candidatures/${id}/accepter`);
  return data;
}

export async function refuserCandidature(id) {
  const { data } = await axiosClient.put(`/api/candidatures/${id}/refuser`);
  return data;
}

export async function terminerStage(id, { note, commentaire }) {
  const { data } = await axiosClient.post(`/api/entreprise/candidatures/${id}/terminer`, { note, commentaire });
  return data;
}
