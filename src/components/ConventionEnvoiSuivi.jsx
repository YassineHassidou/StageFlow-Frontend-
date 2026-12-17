import { formatStageDate } from '../api/stageDates.js';

const STATUTS = {
  EN_ATTENTE: ['En attente d’envoi', 'status-pending'],
  ENVOYE: ['Accepté par le serveur SMTP', 'status-accepted'],
  ECHEC: ['Échec de l’envoi', 'status-refused'],
};

export const AVERTISSEMENT_RELANCE = 'Attention : l’envoi précédent a peut-être été accepté par le serveur SMTP. Une relance pourrait envoyer la convention deux fois. Vérifiez les journaux du fournisseur de messagerie avant de continuer.';

export default function ConventionEnvoiSuivi({ candidature, compact = false }) {
  const { statutEnvoiConvention, envoiSimule, resultatIncertain, dateEnvoiConvention,
    dateDerniereTentativeConvention, nombreTentativesConvention, erreurEnvoiConvention } = candidature;
  const [label, badge] = Object.hasOwn(STATUTS, statutEnvoiConvention)
    ? STATUTS[statutEnvoiConvention]
    : [envoiSimule ? 'Simulation terminée — aucun e-mail envoyé' : 'Aucun envoi enregistré', 'status-unknown'];

  return <div className="convention-envoi">
    <span role="status" className={`status-badge ${badge}`}>{label}</span>
    {envoiSimule && statutEnvoiConvention && <p className="form-hint">
      {statutEnvoiConvention === 'EN_ATTENTE' ? 'Simulation en cours' : 'Envoi simulé'}
    </p>}
    {!compact && <dl className="profile-details">
      {dateDerniereTentativeConvention && <div><dt>Dernière tentative</dt>
        <dd>{formatStageDate(dateDerniereTentativeConvention)}</dd></div>}
      {dateEnvoiConvention && <div><dt>Acceptation SMTP</dt><dd>{formatStageDate(dateEnvoiConvention)}</dd></div>}
      {nombreTentativesConvention != null && <div><dt>Nombre de tentatives</dt><dd>{nombreTentativesConvention}</dd></div>}
      {erreurEnvoiConvention && <div className="profile-field-wide"><dt>Diagnostic</dt><dd>{erreurEnvoiConvention}</dd></div>}
    </dl>}
    {compact && statutEnvoiConvention === 'ECHEC' && erreurEnvoiConvention && <p className="form-hint">{erreurEnvoiConvention}</p>}
    {resultatIncertain && statutEnvoiConvention === 'ECHEC' && <p className="convention-envoi-warning">{AVERTISSEMENT_RELANCE}</p>}
    {resultatIncertain && statutEnvoiConvention !== 'ECHEC' && <p className="form-hint">Résultat incertain</p>}
  </div>;
}
