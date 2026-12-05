import axiosClient from './axiosClient.js';

export async function getOffres({ keyword, secteur } = {}) {
  const params = {};
  if (keyword?.trim()) params.keyword = keyword.trim();
  if (secteur?.trim()) params.secteur = secteur.trim();
  const { data } = await axiosClient.get('/api/offres', { params });
  return data;
}

export async function getOffre(id) {
  const { data } = await axiosClient.get(`/api/offres/${id}`);
  return data;
}

export async function createOffre(payload) {
  const { data } = await axiosClient.post('/api/offres', payload);
  return data;
}

export async function updateOffre(id, payload) {
  const { data } = await axiosClient.put(`/api/offres/${id}`, payload);
  return data;
}

export async function deleteOffre(id) {
  await axiosClient.delete(`/api/offres/${id}`);
}

export async function getMesOffres() {
  const { data } = await axiosClient.get('/api/entreprise/offres');
  return data;
}
