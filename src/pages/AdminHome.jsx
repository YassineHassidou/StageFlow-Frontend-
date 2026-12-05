import { useEffect, useMemo, useState } from 'react';
import {
  bloquerUtilisateur,
  debloquerUtilisateur,
  getEntreprisesAdmin,
  getEtudiantsAdmin,
  supprimerUtilisateur,
} from '../api/adminApi.js';
import { getAdminErrorMessage } from '../api/apiError.js';
import BackendError from '../components/BackendError.jsx';
import ConfirmationModal from '../components/ConfirmationModal.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import UserStatusBadge from '../components/UserStatusBadge.jsx';

const TABS = [
  { id: 'etudiants', label: 'Étudiants' },
  { id: 'entreprises', label: 'Entreprises' },
];

function nomUtilisateur(user, type) {
  return type === 'etudiants'
    ? `${user.prenom || ''} ${user.nom || ''}`.trim()
    : user.nomEntreprise || '';
}

export default function AdminHome() {
  const [onglet, setOnglet] = useState('etudiants');
  const [etudiants, setEtudiants] = useState([]);
  const [entreprises, setEntreprises] = useState([]);
  const [recherche, setRecherche] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [operationError, setOperationError] = useState('');
  const [operationEnCours, setOperationEnCours] = useState(false);
  const [operationUserId, setOperationUserId] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([getEtudiantsAdmin(), getEntreprisesAdmin()])
      .then(([listeEtudiants, listeEntreprises]) => {
        if (!active) return;
        if (!Array.isArray(listeEtudiants) || !Array.isArray(listeEntreprises)) {
          throw new Error('Réponse utilisateurs invalide');
        }
        setEtudiants(listeEtudiants.filter((user) => user && typeof user === 'object' && !Array.isArray(user)
          && user.id != null && typeof user.nom === 'string' && typeof user.prenom === 'string'
          && typeof user.filiere === 'string' && typeof user.email === 'string'
          && (user.telephone == null || typeof user.telephone === 'string') && typeof user.actif === 'boolean'));
        setEntreprises(listeEntreprises.filter((user) => user && typeof user === 'object' && !Array.isArray(user)
          && user.id != null && typeof user.nomEntreprise === 'string' && typeof user.secteur === 'string'
          && typeof user.email === 'string' && (user.siteWeb == null || typeof user.siteWeb === 'string')
          && typeof user.actif === 'boolean'));
      })
      .catch(() => { if (active) setError('Impossible de charger les utilisateurs'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const listeActive = onglet === 'etudiants' ? etudiants : entreprises;
  const listeFiltree = useMemo(() => {
    const terme = recherche.trim().toLocaleLowerCase('fr');
    if (!terme) return listeActive;
    return listeActive.filter((user) => [nomUtilisateur(user, onglet), user.email]
      .filter(Boolean).join(' ').toLocaleLowerCase('fr').includes(terme));
  }, [listeActive, onglet, recherche]);

  function mettreAJourUtilisateur(type, id, userMisAJour, actifParDefaut) {
    const setter = type === 'etudiants' ? setEtudiants : setEntreprises;
    const actif = typeof userMisAJour?.actif === 'boolean' ? userMisAJour.actif : actifParDefaut;
    setter((current) => current.map((user) => user.id === id
      ? { ...user, actif }
      : user));
  }

  async function executerAction(target = confirmation) {
    if (!target) return;
    setOperationEnCours(true);
    setOperationUserId(target.user.id);
    setOperationError('');
    try {
      if (target.action === 'supprimer') {
        await supprimerUtilisateur(target.user.id);
        const setter = target.type === 'etudiants' ? setEtudiants : setEntreprises;
        setter((current) => current.filter((user) => user.id !== target.user.id));
      } else {
        const actif = target.action === 'debloquer';
        const userMisAJour = actif
          ? await debloquerUtilisateur(target.user.id)
          : await bloquerUtilisateur(target.user.id);
        mettreAJourUtilisateur(target.type, target.user.id, userMisAJour, actif);
      }
      setConfirmation(null);
    } catch (requestError) {
      setOperationError(getAdminErrorMessage(requestError));
    } finally {
      setOperationEnCours(false);
      setOperationUserId(null);
    }
  }

  function demanderConfirmation(type, user, action) {
    setOperationError('');
    setConfirmation({ type, user, action });
  }

  const confirmationTitle = !confirmation ? '' : confirmation.action === 'supprimer'
    ? `Supprimer ${nomUtilisateur(confirmation.user, confirmation.type)} ?` : 'Bloquer cet utilisateur ?';
  const confirmationMessage = !confirmation ? '' : confirmation.action === 'supprimer'
    ? 'Toutes les données liées (offres, candidatures) seront supprimées.'
    : `L’accès de ${nomUtilisateur(confirmation.user, confirmation.type)} sera suspendu.`;

  return <section className="content-section admin-page">
    <div className="page-heading">
      <div><p className="eyebrow">Espace administrateur</p><h1>Gestion des utilisateurs</h1><p className="page-intro">Consultez et gérez les comptes de la plateforme.</p></div>
    </div>

    <div className="admin-counters" aria-label="Nombre de comptes">
      <div className="admin-counter"><span>Étudiants</span><strong>{etudiants.length}</strong></div>
      <div className="admin-counter"><span>Entreprises</span><strong>{entreprises.length}</strong></div>
    </div>

    <div className="admin-tabs" role="tablist" aria-label="Type d’utilisateur">
      {TABS.map((tab) => <button key={tab.id} type="button" role="tab" aria-selected={onglet === tab.id}
        className={`admin-tab${onglet === tab.id ? ' admin-tab-active' : ''}`} onClick={() => setOnglet(tab.id)}>{tab.label}</button>)}
    </div>

    <label className="admin-search">Rechercher un nom ou un e-mail
      <input type="search" value={recherche} onChange={(event) => setRecherche(event.target.value)} placeholder="Saisir un nom ou un e-mail" />
    </label>

    <BackendError message={error || (!confirmation ? operationError : '')} />
    {loading ? <LoadingMessage>Chargement...</LoadingMessage> : !error && <div className="table-wrap admin-table-wrap">
      {onglet === 'etudiants' ? <table className="admin-table">
        <thead><tr><th>Nom</th><th>Prénom</th><th>Filière</th><th>Email</th><th>Téléphone</th><th>Statut</th><th>Actions</th></tr></thead>
        <tbody>{listeFiltree.map((user) => <tr key={user.id}>
          <td>{user.nom}</td><td>{user.prenom}</td><td>{user.filiere}</td><td>{user.email}</td><td>{user.telephone || '—'}</td>
          <td><UserStatusBadge actif={user.actif} /></td>
          <td><div className="admin-actions">
            {user.actif
              ? <button type="button" className="admin-action admin-action-block" disabled={operationEnCours} onClick={() => demanderConfirmation(onglet, user, 'bloquer')}>Bloquer</button>
              : <button type="button" className="admin-action admin-action-unblock" disabled={operationEnCours} onClick={() => executerAction({ type: onglet, user, action: 'debloquer' })}>{operationUserId === user.id ? 'Traitement…' : 'Débloquer'}</button>}
            <button type="button" className="admin-action admin-action-delete" disabled={operationEnCours} onClick={() => demanderConfirmation(onglet, user, 'supprimer')}>Supprimer</button>
          </div></td>
        </tr>)}</tbody>
      </table> : <table className="admin-table">
        <thead><tr><th>Nom</th><th>Secteur</th><th>Email</th><th>Site web</th><th>Statut</th><th>Actions</th></tr></thead>
        <tbody>{listeFiltree.map((user) => <tr key={user.id}>
          <td>{user.nomEntreprise}</td><td>{user.secteur}</td><td>{user.email}</td><td>{user.siteWeb || '—'}</td>
          <td><UserStatusBadge actif={user.actif} /></td>
          <td><div className="admin-actions">
            {user.actif
              ? <button type="button" className="admin-action admin-action-block" disabled={operationEnCours} onClick={() => demanderConfirmation(onglet, user, 'bloquer')}>Bloquer</button>
              : <button type="button" className="admin-action admin-action-unblock" disabled={operationEnCours} onClick={() => executerAction({ type: onglet, user, action: 'debloquer' })}>{operationUserId === user.id ? 'Traitement…' : 'Débloquer'}</button>}
            <button type="button" className="admin-action admin-action-delete" disabled={operationEnCours} onClick={() => demanderConfirmation(onglet, user, 'supprimer')}>Supprimer</button>
          </div></td>
        </tr>)}</tbody>
      </table>}
      {listeFiltree.length === 0 && <div className="admin-empty-state">{recherche.trim()
        ? 'Aucun utilisateur ne correspond à votre recherche.'
        : onglet === 'etudiants' ? 'Aucun étudiant enregistré.' : 'Aucune entreprise enregistrée.'}</div>}
    </div>}

    {confirmation && <ConfirmationModal
      title={confirmationTitle}
      message={confirmationMessage}
      confirmLabel={confirmation.action === 'supprimer' ? 'Supprimer' : 'Bloquer'}
      error={operationError}
      loading={operationEnCours}
      onCancel={() => setConfirmation(null)}
      onConfirm={() => executerAction()}
    />}
  </section>;
}
