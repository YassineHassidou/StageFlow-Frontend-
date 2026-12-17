import axiosClient from './axiosClient.js';
import { readCvResponse } from './cvFile.js';
import { IDENTITY_FIELDS } from './identiteEtudiant.js';
import { isObjectRecord } from './responseGuards.js';

const OPTIONAL_FIELDS = [
  'telephone', 'filiere', 'niveau',
  ...Object.keys(IDENTITY_FIELDS).filter((name) => name !== 'nom' && name !== 'prenom'),
];

function normalizeProfile(data, requireCv = false) {
  if (!isObjectRecord(data) || ['nom', 'prenom', 'email'].some((name) => typeof data[name] !== 'string')
    || OPTIONAL_FIELDS.some((name) => data[name] != null && typeof data[name] !== 'string')
    || (data.aCvProfil != null && typeof data.aCvProfil !== 'boolean')
    || (data.cvProfilNomOriginal != null && typeof data.cvProfilNomOriginal !== 'string')
    || (requireCv && (data.aCvProfil !== true || !data.cvProfilNomOriginal?.trim()))) {
    const error = new Error('Les informations reçues pour le profil sont invalides.');
    error.code = 'INVALID_API_RESPONSE';
    throw error;
  }
  const optionalValues = Object.fromEntries(OPTIONAL_FIELDS.map((name) => [name, data[name] ?? '']));
  return {
    id: data.id, nom: data.nom, prenom: data.prenom, email: data.email, ...optionalValues,
    aCvProfil: data.aCvProfil === true, cvProfilNomOriginal: data.cvProfilNomOriginal ?? null,
  };
}

export async function getProfilEtudiant() {
  const { data } = await axiosClient.get('/api/etudiant/profil');
  return normalizeProfile(data);
}

export async function modifierProfilEtudiant(profil) {
  const { data } = await axiosClient.put('/api/etudiant/profil', profil);
  return normalizeProfile(data);
}

export async function enregistrerCvProfil(cv) {
  const formData = new FormData();
  formData.append('cv', cv);
  const { data } = await axiosClient.post('/api/etudiant/profil/cv', formData);
  return normalizeProfile(data, true);
}

export function telechargerCvProfil() {
  return readCvResponse(axiosClient.get('/api/etudiant/profil/cv', { responseType: 'blob' }));
}
