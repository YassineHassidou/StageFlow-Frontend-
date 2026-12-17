import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const NAVIGATION = {
  ETUDIANT: [
    { label: 'Offres', to: '/etudiant/offres' },
    { label: 'Mes candidatures', to: '/etudiant/candidatures' },
    { label: 'Mon profil', to: '/etudiant/profil', icon: 'user' },
  ],
  ENTREPRISE: [
    { label: 'Mes offres', to: '/entreprise/offres' },
    { label: 'Candidatures', to: '/entreprise/candidatures' },
  ],
  ADMIN: [{ label: 'Gestion', to: '/admin', end: true }, { label: 'Offres', to: '/admin/offres' }, { label: 'Stages', to: '/admin/candidatures' }],
};

const ROLE_LABEL = { ETUDIANT: 'Étudiant', ENTREPRISE: 'Entreprise', ADMIN: 'Admin' };

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  function handleLogout() { logout(); navigate('/'); }
  const home = user?.role === 'ETUDIANT' ? '/etudiant/offres'
    : user?.role === 'ENTREPRISE' ? '/entreprise/offres' : '/admin';

  return <header className="navbar">
    <Link className="navbar-brand" to={home}>StageFlow</Link>
    <nav className="navbar-links" aria-label="Navigation principale">
      {(NAVIGATION[user?.role] || []).map((item) => <NavLink
        className={({ isActive }) => `nav-link${isActive ? ' nav-link-active' : ''}`}
        to={item.to}
        end={item.end}
        key={item.label}
      >{item.icon === 'user' && <svg className="nav-user-icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6.5 7a6.5 6.5 0 0 1 13 0v.5h-13V17Z" fill="currentColor" /></svg>}{item.label}</NavLink>)}
    </nav>
    <div className="navbar-account">
      <span className="navbar-user"><span className="navbar-role">{ROLE_LABEL[user?.role]}</span>{user?.email}</span>
      <button type="button" className="logout-button" onClick={handleLogout}>Se déconnecter</button>
    </div>
  </header>;
}
