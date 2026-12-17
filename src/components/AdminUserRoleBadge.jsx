const ROLE_LABELS = {
  ADMIN: 'Administrateur',
  ETUDIANT: 'Étudiant',
  ENTREPRISE: 'Entreprise',
};

export function nomUtilisateurAdmin(user) {
  if (user.role === 'ENTREPRISE') return user.nomEntreprise?.trim() || '—';
  return [user.prenom, user.nom].filter((name) => name?.trim()).join(' ').trim()
    || (user.role === 'ADMIN' ? ROLE_LABELS.ADMIN : '—');
}

export default function AdminUserRoleBadge({ role }) {
  return <span className="status-badge admin-role-badge">{ROLE_LABELS[role]}</span>;
}
