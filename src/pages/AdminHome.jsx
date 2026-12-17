import { useEffect, useRef, useState } from 'react';
import {
  bloquerUtilisateur,
  debloquerUtilisateur,
  getEntreprisesAdmin,
  getEtudiantsAdmin,
  getUtilisateursAdmin,
  modifierIdentifiantsAdmin,
  supprimerUtilisateur,
} from '../api/adminApi.js';
import { getAdminErrorMessage, getFieldErrors } from '../api/apiError.js';
import { isInvalidApiResponse, objectArrayOrThrow } from '../api/responseGuards.js';
import AdminUserEditModal from '../components/AdminUserEditModal.jsx';
import AdminUserRoleBadge, { nomUtilisateurAdmin } from '../components/AdminUserRoleBadge.jsx';
import BackendError from '../components/BackendError.jsx';
import ConfirmationModal from '../components/ConfirmationModal.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import UserStatusBadge from '../components/UserStatusBadge.jsx';

const TABS = [
  { id: 'tous', label: 'Tous les utilisateurs' },
  { id: 'etudiants', label: 'Étudiants', role: 'ETUDIANT', load: getEtudiantsAdmin },
  { id: 'entreprises', label: 'Entreprises', role: 'ENTREPRISE', load: getEntreprisesAdmin },
];

const ACTIONS = {
  bloquer: {
    titre: 'Bloquer cet utilisateur ?',
    message: 'Ses sessions actuelles seront invalidées.',
    label: 'Bloquer',
    succes: 'Le compte a été bloqué.',
    effectuer: bloquerUtilisateur,
  },
  debloquer: {
    titre: 'Débloquer cet utilisateur ?',
    message: 'Il pourra de nouveau se connecter.',
    label: 'Débloquer',
    succes: 'Le compte a été débloqué.',
    effectuer: debloquerUtilisateur,
  },
  supprimer: {
    titre: 'Supprimer cet utilisateur ?',
    message: 'Cette action est définitive et supprimera le compte ainsi que ses données associées selon les règles de StageFlow. Cette opération ne peut pas être annulée.',
    label: 'Supprimer définitivement',
    succes: 'Le compte a été supprimé.',
    effectuer: supprimerUtilisateur,
  },
};

function useListeAdmin(load, revision, recherche = '', delai = 0) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!load) return;
    let active = true;
    const charger = async () => {
      try {
        const users = objectArrayOrThrow(await load(recherche));
        if (active) setResult({ load, revision, recherche, users, error: '' });
      } catch (error) {
        const message = isInvalidApiResponse(error) ? 'La liste des utilisateurs reçue est invalide.' : getAdminErrorMessage(error);
        if (active) setResult({ load, revision, recherche, users: [], error: message });
      }
    };
    const timer = window.setTimeout(charger, delai);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [load, revision, recherche, delai]);

  if (result?.load !== load || result?.revision !== revision || result?.recherche !== recherche) {
    return { users: [], error: '', loading: Boolean(load) };
  }
  return result;
}

function texteOuTiret(value) {
  return typeof value === 'string' && value.trim() ? value : '—';
}

export default function AdminHome() {
  const [onglet, setOnglet] = useState(TABS[0]);
  const [recherche, setRecherche] = useState('');
  const [revision, setRevision] = useState(0);
  const [selection, setSelection] = useState(null);
  const [operationError, setOperationError] = useState('');
  const [confirmationError, setConfirmationError] = useState('');
  const [success, setSuccess] = useState('');
  const [processing, setProcessing] = useState(false);
  const mutation = useRef(false);
  const searchRef = useRef(null);
  const tabsRef = useRef(null);

  const terme = recherche.trim();
  const comptes = useListeAdmin(getUtilisateursAdmin, revision);
  const rechercheServeur = useListeAdmin(terme ? getUtilisateursAdmin : null, revision, terme, 250);
  const profils = useListeAdmin(onglet.load ?? null, revision);
  const resultats = terme ? rechercheServeur : comptes;
  const liste = onglet.role ? resultats.users.filter((user) => user.role === onglet.role) : resultats.users;
  const profilsParId = new Map(profils.users.map((user) => [user.id, user]));
  const error = resultats.error || profils.error || comptes.error;
  const loading = resultats.loading || profils.loading;
  const action = selection && ACTIONS[selection.action];
  const tabIndex = TABS.indexOf(onglet);

  function recharger() {
    setRevision((version) => version + 1);
  }

  function ouvrirAction(event, user, actionDemandee) {
    event.currentTarget.focus();
    setOperationError('');
    setConfirmationError('');
    setSelection({ user, action: actionDemandee });
  }

  async function executer(payload) {
    if (!selection || selection.user.role === 'ADMIN' || mutation.current) return;
    const { user } = selection;
    mutation.current = true;
    setProcessing(true);
    setSuccess('');
    setConfirmationError('');
    try {
      if (action) await action.effectuer(user.id);
      else await modifierIdentifiantsAdmin(user.id, payload);
      setSelection(null);
      setSuccess(action?.succes || 'Les identifiants ont été mis à jour avec succès.');
      recharger();
    } catch (error) {
      const status = error?.response?.status;
      if (status === 404 || (status === 409 && !getFieldErrors(error).email)) {
        setOperationError(getAdminErrorMessage(error));
        setSelection(null);
        recharger();
      } else if (action) {
        setConfirmationError(getAdminErrorMessage(error));
      } else {
        throw error;
      }
    } finally {
      mutation.current = false;
      setProcessing(false);
    }
  }

  function naviguerOnglets(event) {
    const nextIndex = {
      ArrowLeft: (tabIndex + TABS.length - 1) % TABS.length,
      ArrowRight: (tabIndex + 1) % TABS.length,
      Home: 0,
      End: TABS.length - 1,
    }[event.key];
    if (typeof nextIndex !== 'number') return;
    event.preventDefault();
    setOnglet(TABS[nextIndex]);
    tabsRef.current.querySelectorAll('[role="tab"]')[nextIndex]?.focus();
  }

  return <section className="content-section admin-page">
    <div className="page-heading">
      <div><p className="eyebrow">Espace administrateur</p><h1>Gestion des utilisateurs</h1><p className="page-intro">Consultez et gérez les comptes de la plateforme.</p></div>
    </div>

    <div className="admin-counters" aria-label="Nombre de comptes">
      {TABS.filter((tab) => tab.role).map((tab) => <div key={tab.id} className="admin-counter">
        <span>{tab.label}</span><strong>{comptes.loading || comptes.error ? '—' : comptes.users.filter((user) => user.role === tab.role).length}</strong>
      </div>)}
    </div>

    <div ref={tabsRef} className="admin-tabs admin-user-tabs" role="tablist" aria-label="Type d’utilisateur" onKeyDown={naviguerOnglets}>
      {TABS.map((tab) => <button key={tab.id} id={'admin-user-tab-' + tab.id} type="button" role="tab" aria-selected={onglet === tab}
        aria-controls="admin-user-panel" tabIndex={onglet === tab ? 0 : -1}
        className={'admin-tab' + (onglet === tab ? ' admin-tab-active' : '')} onClick={() => setOnglet(tab)}>{tab.label}</button>)}
    </div>

    <div className="admin-user-search">
      <label className="admin-search">Rechercher un utilisateur
        <input ref={searchRef} type="search" value={recherche} onChange={(event) => setRecherche(event.target.value)}
          placeholder="Rechercher par nom, e-mail ou rôle…" />
      </label>
      {recherche && <button type="button" className="secondary-button" onClick={() => {
        setRecherche('');
        searchRef.current.focus();
      }}>Réinitialiser la recherche</button>}
    </div>

    <BackendError message={operationError} />
    {success && <p className="profile-success stage-notice" role="status">{success}</p>}
    <div id="admin-user-panel" role="tabpanel" aria-labelledby={'admin-user-tab-' + onglet.id}>
      <BackendError message={error} />
      {error && <button type="button" className="secondary-button" onClick={recharger}>Réessayer</button>}
      {loading ? <LoadingMessage>Chargement des utilisateurs…</LoadingMessage> : !error && <div className="table-wrap admin-table-wrap">
        <table className="admin-table admin-users-table">
          <thead><tr><th>Utilisateur</th><th>Adresse e-mail</th>
            {!onglet.role && <th>Rôle</th>}
            {onglet.role === 'ETUDIANT' && <th>Filière</th>}
            {onglet.role !== 'ENTREPRISE' && <th>Téléphone</th>}
            {onglet.role === 'ENTREPRISE' && <><th>Secteur</th><th>Site web</th></>}
            <th>État</th><th>Actions</th>
          </tr></thead>
          <tbody>{liste.map((user) => {
            const profil = profilsParId.get(user.id);
            const actionEtat = user.actif ? 'bloquer' : 'debloquer';
            return <tr key={user.id}>
              <td>{nomUtilisateurAdmin(user)}</td><td>{texteOuTiret(user.email)}</td>
              {!onglet.role && <td><AdminUserRoleBadge role={user.role} /></td>}
              {onglet.role === 'ETUDIANT' && <td>{texteOuTiret(profil?.filiere)}</td>}
              {onglet.role !== 'ENTREPRISE' && <td>{texteOuTiret(user.telephone)}</td>}
              {onglet.role === 'ENTREPRISE' && <><td>{texteOuTiret(profil?.secteur)}</td><td>{texteOuTiret(profil?.siteWeb)}</td></>}
              <td><UserStatusBadge actif={user.actif} /></td>
              <td>{user.role === 'ADMIN' ? <span className="form-hint">Compte protégé</span> : <div className="admin-actions">
                <button type="button" className="admin-action admin-action-edit" disabled={processing}
                  onClick={(event) => ouvrirAction(event, user, 'modifier')}>Modifier</button>
                <button type="button" className={'admin-action ' + (user.actif ? 'admin-action-block' : 'admin-action-unblock')} disabled={processing}
                  onClick={(event) => ouvrirAction(event, user, actionEtat)}>{ACTIONS[actionEtat].label}</button>
                <button type="button" className="admin-action admin-action-delete" disabled={processing}
                  onClick={(event) => ouvrirAction(event, user, 'supprimer')}>Supprimer</button>
              </div>}</td>
            </tr>;
          })}</tbody>
        </table>
        {liste.length === 0 && <div className="admin-empty-state">
          {terme ? 'Aucun utilisateur ne correspond à votre recherche.' : 'Aucun compte dans cet onglet.'}
        </div>}
      </div>}
    </div>

    {action && <ConfirmationModal title={action.titre} message={<>
      {nomUtilisateurAdmin(selection.user)} ({selection.user.email}). {action.message}
    </>} confirmLabel={action.label} positive={selection.action === 'debloquer'}
      loading={processing} error={confirmationError} returnFocusRef={searchRef}
      onCancel={() => setSelection(null)} onConfirm={() => executer()} />}
    {selection?.action === 'modifier' && <AdminUserEditModal key={selection.user.id} user={selection.user}
      loading={processing} returnFocusRef={searchRef} onCancel={() => setSelection(null)} onSubmit={executer} />}
  </section>;
}
