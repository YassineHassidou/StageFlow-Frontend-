const STATUTS = {
  EN_ATTENTE: { label: 'En attente', className: 'status-pending' },
  ACCEPTEE: { label: 'Acceptée', className: 'status-accepted' },
  REFUSEE: { label: 'Refusée', className: 'status-refused' },
};

export default function StatutBadge({ statut }) {
  const status = STATUTS[statut] || { label: statut || 'Inconnu', className: 'status-unknown' };
  return <span className={`status-badge ${status.className}`}>{status.label}</span>;
}
