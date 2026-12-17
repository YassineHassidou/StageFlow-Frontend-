import axiosClient from './axiosClient.js';
import { adminCandidatureOrThrow, adminCandidaturesOrThrow, isAdminUserResponse, objectArrayOrThrow } from './responseGuards.js';

export async function getUtilisateursAdmin(recherche) {
  const { data } = await axiosClient.get('/api/admin/utilisateurs', recherche ? { params: { recherche } } : undefined);
  return objectArrayOrThrow(data).filter(isAdminUserResponse);
}

export async function modifierIdentifiantsAdmin(id, { email, motDePasse = '', confirmationMotDePasse }) {
  const payload = { email };
  if (motDePasse !== '') {
    payload.motDePasse = motDePasse;
    payload.confirmationMotDePasse = confirmationMotDePasse;
  }
  const { data } = await axiosClient.put(`/api/admin/utilisateurs/${id}`, payload);
  return data;
}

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

export async function getCandidaturesAdmin(statut, signal) {
  const { data } = await axiosClient.get('/api/admin/candidatures', {
    params: statut ? { statut } : undefined,
    signal,
  });
  return adminCandidaturesOrThrow(data);
}

export async function confirmerStage(id) {
  const { data } = await axiosClient.put(`/api/admin/candidatures/${id}/confirmer`);
  return adminCandidatureOrThrow(data, id);
}

export async function relancerEnvoiConvention(id) {
  const { data } = await axiosClient.post(`/api/admin/conventions/${id}/relancer`);
  return adminCandidatureOrThrow(data, id);
}
