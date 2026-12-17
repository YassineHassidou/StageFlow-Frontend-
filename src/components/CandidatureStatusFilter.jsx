const OPTIONS = [
  ['EN_ATTENTE', 'En attente'], ['ACCEPTEE', 'Acceptées'], ['REFUSEE', 'Refusées'],
  ['EN_COURS', 'En cours'], ['TERMINEE', 'Terminées'],
];

export default function CandidatureStatusFilter({ value, onChange, selectRef, admin = false, allLabel = 'Toutes les candidatures', disabled }) {
  return <label className="offer-filter">Filtrer par statut
    <select ref={selectRef} value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled}>
      <option value="">{allLabel}</option>
      {OPTIONS.map(([status, label]) => <option key={status} value={status}>{admin && status === 'ACCEPTEE' ? 'À confirmer' : label}</option>)}
      {admin && <option value="ECHEC_ENVOI">Échecs d’envoi</option>}
    </select>
  </label>;
}
