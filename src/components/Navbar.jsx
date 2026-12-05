import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const NAVIGATION = {
  ETUDIANT: [
    { label: 'Offres', to: '/etudiant/offres' },
    { label: 'Mes candidatures', to: '/etudiant/candidatures' },
  ],
  ENTREPRISE: [
    { label: 'Mes offres', to: '/entreprise/offres' },
    { label: 'Candidatures', to: '/entreprise/candidatures' },
  ],
  ADMIN: [{ label: 'Gestion', to: '/admin' }],
};

const ROLE_LABEL = { ETUDIANT: 'Étudiant', ENTREPRISE: 'Entreprise', ADMIN: 'Admin' };

export default function Navbar() {
  const { user, logout } = useAuth();
  const home = user?.role === 'ETUDIANT' ? '/etudiant/offres'
    : user?.role === 'ENTREPRISE' ? '/entreprise/offres' : '/admin';

  return <header className="navbar">
    <Link className="navbar-brand" to={home}>StageFlow</Link>
    <nav className="navbar-links" aria-label="Navigation principale">
      {(NAVIGATION[user?.role] || []).map((item) => item.disabled
        ? <span className="nav-link nav-link-disabled" key={item.label} aria-disabled="true" title="Bientôt disponible">{item.label}</span>
        : <NavLink className={({ isActive }) => `nav-link${isActive ? ' nav-link-active' : ''}`} to={item.to} key={item.label}>{item.label}</NavLink>)}
    </nav>
    <div className="navbar-account">
      <span className="navbar-user"><span className="navbar-role">{ROLE_LABEL[user?.role]}</span>{user?.email}</span>
      <button type="button" className="logout-button" onClick={logout}>Se déconnecter</button>
    </div>
  </header>;
}
