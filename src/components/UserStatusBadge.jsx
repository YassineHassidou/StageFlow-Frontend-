export default function UserStatusBadge({ actif }) {
  return <span className={`user-status-badge ${actif ? 'user-status-active' : 'user-status-blocked'}`}>
    {actif ? 'Actif' : 'Bloqué'}
  </span>;
}
