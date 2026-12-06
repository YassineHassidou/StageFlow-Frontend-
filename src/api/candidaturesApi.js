import axiosClient from './axiosClient.js';

export async function postuler(offreId, formData) {
  const { data } = await axiosClient.post(`/api/offres/${offreId}/candidatures`, formData);
  return data;
}

export async function telechargerCvCandidature(id) {
  const { data } = await axiosClient.get(`/api/candidatures/${id}/cv`, { responseType: 'blob' });
  return data;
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
