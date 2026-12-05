import axiosClient from './axiosClient.js';

export async function postuler(offreId, data = {}) {
  const { data: candidature } = await axiosClient.post(`/api/offres/${offreId}/candidatures`, data);
  return candidature;
}

export async function getMesCandidatures() {
  const { data } = await axiosClient.get('/api/etudiant/candidatures');
  return data;
}

export async function getCandidaturesEntreprise(offreId) {
  const config = offreId ? { params: { offreId } } : {};
  const { data } = await axiosClient.get('/api/entreprise/candidatures', config);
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
