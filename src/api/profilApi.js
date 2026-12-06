import axiosClient from './axiosClient.js';

export async function getProfilEtudiant() {
  const { data } = await axiosClient.get('/api/etudiant/profil');
  return data;
}

export async function modifierProfilEtudiant(profil) {
  const { data } = await axiosClient.put('/api/etudiant/profil', profil);
  return data;
}
