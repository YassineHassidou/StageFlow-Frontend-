const STATUTS = {
  OUVERTE: { label: 'Ouverte', className: 'status-open' },
  FERMEE: { label: 'Clôturée', className: 'status-closed' },
  EN_ATTENTE: { label: 'En attente', className: 'status-pending' },
  ACCEPTEE: { label: 'Acceptée', className: 'status-accepted' },
  REFUSEE: { label: 'Refusée', className: 'status-refused' },
  EN_COURS: { label: 'En cours', className: 'status-in-progress' },
  TERMINEE: { label: 'Terminée', className: 'status-completed' },
};

export default function StatutBadge({ statut }) {
  const status = Object.hasOwn(STATUTS, statut) ? STATUTS[statut] : { label: 'Inconnu', className: 'status-unknown' };
  return <span className={`status-badge ${status.className}`}>{status.label}</span>;
}
