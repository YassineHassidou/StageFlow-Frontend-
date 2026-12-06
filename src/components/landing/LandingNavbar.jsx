import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import LandingIcon from './LandingIcon.jsx';

const SPACE_BY_ROLE = { ETUDIANT: '/etudiant', ENTREPRISE: '/entreprise', ADMIN: '/admin' };

export default function LandingNavbar() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);
  return <header className="landing-nav">
    <div className="landing-nav-inner">
      <Link to="/" className="landing-logo" aria-label="StageFlow, accueil">StageFlow<span>.</span></Link>
      <button className="landing-menu-toggle" type="button" aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}><span /><span /><span /></button>
      <nav className={`landing-nav-links${menuOpen ? ' is-open' : ''}`} aria-label="Navigation principale">
        <a href="#fonctionnalites" onClick={closeMenu}>Fonctionnalités</a>
        <a href="#comment-ca-marche" onClick={closeMenu}>Comment ça marche</a>
        <a href="#pour-qui" onClick={closeMenu}>Pour qui ?</a>
        <div className="landing-nav-actions">
          {user?.token ? <Link className="landing-button landing-button-primary" to={SPACE_BY_ROLE[user.role] || '/login'} onClick={closeMenu}>Accéder à mon espace <LandingIcon name="arrow" size={17} /></Link> : <>
            <Link className="landing-button landing-button-outline" to="/login" onClick={closeMenu}>Se connecter</Link>
            <Link className="landing-button landing-button-primary" to="/register" onClick={closeMenu}>Créer un compte</Link>
          </>}
        </div>
      </nav>
    </div>
  </header>;
}
