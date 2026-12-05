import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const HOME_BY_ROLE = {
  ETUDIANT: { to: '/etudiant/offres', label: 'Retourner aux offres' },
  ENTREPRISE: { to: '/entreprise/offres', label: 'Retourner à mes offres' },
  ADMIN: { to: '/admin', label: 'Retourner à la gestion' },
};

export default function NotFoundPage() {
  const { user } = useAuth();
  const destination = user?.token ? HOME_BY_ROLE[user.role] : null;
  return <main className="not-found-page">
    <section className="not-found-card">
      <p className="eyebrow">StageFlow</p>
      <h1>Page introuvable</h1>
      <p>La page demandée n’existe pas ou n’est plus disponible.</p>
      <Link className="primary-button not-found-link" to={destination?.to || '/login'}>{destination?.label || 'Retour à la connexion'}</Link>
    </section>
  </main>;
}
