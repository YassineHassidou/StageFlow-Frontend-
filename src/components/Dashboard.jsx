import { useAuth } from '../context/AuthContext.jsx';

export default function Dashboard({ role }) {
  const { user } = useAuth();
  return <section className="dashboard"><div className="dashboard-card"><h1>StageFlow</h1><p className="welcome">Bienvenue, {user?.email}</p><p>Rôle : {role}</p></div></section>;
}
