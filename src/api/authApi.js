import axiosClient from './axiosClient.js';

export const login = (email, motDePasse) => axiosClient.post('/api/auth/login', { email, motDePasse });
export const registerEtudiant = (data) => axiosClient.post('/api/auth/register/etudiant', data);
export const registerEntreprise = (data) => axiosClient.post('/api/auth/register/entreprise', data);
