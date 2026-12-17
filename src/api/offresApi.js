import axiosClient from './axiosClient.js';

export async function getOffres({ keyword, secteur } = {}, signal) {
  const params = {};
  if (keyword?.trim()) params.keyword = keyword.trim();
  if (secteur?.trim()) params.secteur = secteur.trim();
  const { data } = await axiosClient.get('/api/offres', { params, signal });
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

export async function getMesOffres(signal) {
  const { data } = await axiosClient.get('/api/entreprise/offres', { signal });
  return data;
}

export async function cloturerOffre(id) {
  const { data } = await axiosClient.patch(`/api/entreprise/offres/${id}/cloturer`);
  return data;
}

export async function getOffresAdmin() {
  const { data } = await axiosClient.get('/api/admin/offres');
  return data;
}

export async function basculerVisibiliteOffre(id) {
  const { data } = await axiosClient.patch(`/api/admin/offres/${id}/visibilite`);
  return data;
}
