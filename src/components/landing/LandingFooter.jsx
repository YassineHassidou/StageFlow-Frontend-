import { Link } from 'react-router-dom';

export default function LandingFooter() {
  return <footer className="landing-footer">
    <div className="landing-footer-main">
      <div className="landing-footer-brand"><Link to="/" className="landing-logo">StageFlow<span>.</span></Link><p>Le chemin le plus simple vers votre prochain stage.</p></div>
      <nav className="landing-footer-links" aria-label="Liens de pied de page">
        <a href="#fonctionnalites">Fonctionnalités</a><a href="#comment-ca-marche">Comment ça marche</a><a href="#pour-qui">Pour qui ?</a>
      </nav>
      <div className="landing-footer-auth"><Link to="/login">Se connecter</Link><Link to="/register">Créer un compte</Link></div>
    </div>
    <div className="landing-footer-bottom"><span>© 2026 StageFlow</span><span>Conçu pour rapprocher les talents et les opportunités.</span></div>
  </footer>;
}
