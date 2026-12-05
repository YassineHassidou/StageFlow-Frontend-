import axiosClient from './axiosClient.js';

export async function getEtudiantsAdmin() {
  const { data } = await axiosClient.get('/api/admin/etudiants');
  return data;
}

export async function getEntreprisesAdmin() {
  const { data } = await axiosClient.get('/api/admin/entreprises');
  return data;
}

export async function bloquerUtilisateur(id) {
  const { data } = await axiosClient.put(`/api/admin/utilisateurs/${id}/bloquer`);
  return data;
}

export async function debloquerUtilisateur(id) {
  const { data } = await axiosClient.put(`/api/admin/utilisateurs/${id}/debloquer`);
  return data;
}

export async function supprimerUtilisateur(id) {
  await axiosClient.delete(`/api/admin/utilisateurs/${id}`);
}
