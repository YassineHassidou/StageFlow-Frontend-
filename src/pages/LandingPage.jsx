import { Link } from 'react-router-dom';
import LandingFooter from '../components/landing/LandingFooter.jsx';
import LandingIcon from '../components/landing/LandingIcon.jsx';
import LandingNavbar from '../components/landing/LandingNavbar.jsx';
import '../styles/landing.css';

const FEATURES = [
  { icon: 'briefcase', title: 'Publier des offres', text: 'Présentez vos missions et trouvez les profils qui correspondent à vos besoins.' },
  { icon: 'file', title: 'Postuler avec son CV', text: 'Préparez votre dossier et envoyez votre candidature en quelques instants.' },
  { icon: 'chart', title: 'Suivre ses candidatures', text: 'Retrouvez vos candidatures et consultez leur évolution au même endroit.' },
  { icon: 'check', title: 'Répondre aux candidatures', text: 'Étudiez chaque profil, puis acceptez ou refusez une candidature simplement.' },
  { icon: 'users', title: 'Gérer les comptes', text: 'Les administrateurs disposent d’une vue claire sur les utilisateurs.' },
  { icon: 'shield', title: 'Un espace sécurisé par rôle', text: 'Chaque personne accède aux outils adaptés à son rôle sur la plateforme.' },
];

const STEPS = [
  { title: 'Créer un compte', text: 'Rejoignez StageFlow en tant qu’étudiant ou entreprise.', icon: 'userPlus' },
  { title: 'Consulter les offres', text: 'Explorez les stages et repérez les missions qui vous inspirent.', icon: 'search' },
  { title: 'Postuler', text: 'Envoyez votre candidature avec votre CV en quelques étapes.', icon: 'send' },
  { title: 'Suivi et réponse', text: 'Suivez son statut et recevez la réponse de l’entreprise.', icon: 'message' },
];

const AUDIENCES = [
  { icon: 'graduation', title: 'Étudiant', description: 'Faites avancer votre parcours professionnel.', points: ['Explorez des offres de stage', 'Candidatez avec votre CV', 'Suivez vos candidatures'], action: 'Trouver un stage', to: '/register', kind: 'student' },
  { icon: 'building', title: 'Entreprise', description: 'Trouvez les talents qui feront la différence.', points: ['Publiez vos offres', 'Consultez les candidatures', 'Répondez aux candidats'], action: 'Recruter un stagiaire', to: '/register', kind: 'company' },
  { icon: 'school', title: 'Établissement', description: 'Accompagnez les étudiants dans leur recherche.', points: ['Encouragez l’autonomie', 'Facilitez les démarches', 'Suivez les opportunités'], action: 'Découvrir la plateforme', to: '#fonctionnalites', kind: 'school' },
];

function HeroArtwork() {
  return <div className="hero-art" role="img" aria-label="Illustration des étudiants, entreprises et stages sur StageFlow">
    <div className="hero-art-orbit orbit-one" /><div className="hero-art-orbit orbit-two" />
    <div className="hero-art-main"><LandingIcon name="briefcase" size={78} /></div>
    <div className="hero-art-icon art-cap"><LandingIcon name="graduation" size={34} /></div>
    <div className="hero-art-icon art-building"><LandingIcon name="building" size={31} /></div>
    <div className="hero-art-icon art-check"><LandingIcon name="check" size={28} /></div>
    <div className="hero-art-label"><span className="hero-art-label-dot" /> Votre prochain stage commence ici</div>
    <div className="hero-art-spark spark-one"><LandingIcon name="sparkle" size={20} /></div>
    <div className="hero-art-spark spark-two"><LandingIcon name="sparkle" size={15} /></div>
  </div>;
}

export default function LandingPage() {
  return <div className="landing-page">
    <LandingNavbar />
    <main>
      <section className="landing-hero" aria-labelledby="hero-title">
        <div className="landing-hero-inner">
          <div className="hero-copy landing-reveal"><span className="hero-kicker"><LandingIcon name="sparkle" size={15} /> Le stage qui vous fait grandir</span>
            <h1 id="hero-title">Trouvez et gérez vos stages <span>en toute simplicité</span></h1>
            <p>StageFlow réunit étudiants et entreprises pour rendre chaque étape du recrutement en stage plus simple et plus fluide.</p>
            <div className="hero-actions"><Link className="landing-button landing-button-primary landing-button-large" to="/register">Commencer <LandingIcon name="arrow" size={18} /></Link><Link className="landing-button landing-button-text" to="/login">Se connecter</Link></div>
            <div className="hero-trust"><span className="trust-check"><LandingIcon name="check" size={14} /></span> Une plateforme pensée pour chaque étape du stage</div>
          </div>
          <HeroArtwork />
        </div>
        <div className="hero-bottom-glow" />
      </section>

      <section className="landing-stats" aria-label="La communauté StageFlow">
        <div className="landing-stat"><span className="stat-icon"><LandingIcon name="graduation" size={26} /></span><div><strong>Étudiants</strong><span>Les talents de demain</span></div></div>
        <div className="landing-stat"><span className="stat-icon"><LandingIcon name="building" size={26} /></span><div><strong>Entreprises partenaires</strong><span>Des équipes qui recrutent</span></div></div>
        <div className="landing-stat"><span className="stat-icon"><LandingIcon name="briefcase" size={26} /></span><div><strong>Offres de stage</strong><span>De nouvelles expériences</span></div></div>
      </section>

      <section className="landing-section features-section" id="fonctionnalites" aria-labelledby="features-title">
        <div className="section-heading"><span className="section-kicker">Tout au même endroit</span><h2 id="features-title">Les bons outils, <span>à chaque étape</span></h2><p>De la première offre au suivi des candidatures, StageFlow facilite le parcours de chacun.</p></div>
        <div className="feature-grid">{FEATURES.map((feature, index) => <article className="feature-card landing-reveal" key={feature.title} style={{ '--reveal-delay': `${index * 70}ms` }}>
          <div className="feature-icon"><LandingIcon name={feature.icon} size={34} /></div><h3>{feature.title}</h3><p>{feature.text}</p>
        </article>)}</div>
      </section>

      <section className="steps-section" id="comment-ca-marche" aria-labelledby="steps-title">
        <div className="landing-section steps-inner"><div className="section-heading"><span className="section-kicker">Simple comme bonjour</span><h2 id="steps-title">Comment ça marche ?</h2><p>Quatre étapes pour passer de votre projet à une expérience concrète.</p></div>
          <div className="steps-grid">{STEPS.map((step, index) => <article className="step-card landing-reveal" key={step.title} style={{ '--reveal-delay': `${index * 90}ms` }}>
            <div className="step-number">0{index + 1}</div><div className="step-icon"><LandingIcon name={step.icon} size={30} /></div><h3>{step.title}</h3><p>{step.text}</p>
          </article>)}</div>
        </div>
      </section>

      <section className="landing-section audience-section" id="pour-qui" aria-labelledby="audience-title">
        <div className="section-heading"><span className="section-kicker">Un espace pour chacun</span><h2 id="audience-title">Pour qui est StageFlow ?</h2><p>Une expérience adaptée à celles et ceux qui font vivre les stages.</p></div>
        <div className="audience-grid">{AUDIENCES.map((audience) => <article className={`audience-card audience-${audience.kind}`} key={audience.title}>
          <div className="audience-icon"><LandingIcon name={audience.icon} size={36} /></div><h3>{audience.title}</h3><p>{audience.description}</p>
          <ul>{audience.points.map((point) => <li key={point}><LandingIcon name="check" size={17} />{point}</li>)}</ul>
          <Link className="audience-link" to={audience.to}>{audience.action}<LandingIcon name="arrow" size={17} /></Link>
        </article>)}</div>
      </section>

      <section className="landing-cta" aria-labelledby="cta-title"><div className="cta-decoration cta-decoration-one" /><div className="cta-decoration cta-decoration-two" /><div className="cta-content"><span className="cta-kicker">Votre prochaine étape vous attend</span><h2 id="cta-title">Prêt à donner vie à votre projet ?</h2><p>Créez votre compte et faites le premier pas avec StageFlow.</p><Link className="landing-button cta-button" to="/register">Créer mon compte <LandingIcon name="arrow" size={18} /></Link></div></section>
    </main>
    <LandingFooter />
  </div>;
}
