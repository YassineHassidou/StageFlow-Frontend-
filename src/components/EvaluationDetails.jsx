import { useId } from 'react';
import { formatStageDate } from '../api/stageDates.js';

export default function EvaluationDetails({ evaluation, dateFinReelle }) {
  const titleId = useId();
  return <section className="evaluation-details" aria-labelledby={titleId}>
    <h3 id={titleId}>Évaluation du stagiaire</h3>
    <dl className="profile-details candidature-details-list">
      <div><dt>Fin effective</dt><dd>{formatStageDate(dateFinReelle)}</dd></div>
      {evaluation && <>
        <div><dt>Note</dt><dd><strong className="evaluation-score">{evaluation.note}/20</strong></dd></div>
        <div><dt>Date d’évaluation</dt><dd>{formatStageDate(evaluation.dateEvaluation)}</dd></div>
        <div className="profile-field-wide">
          <dt>Commentaire</dt><dd className="student-record-text">{evaluation.commentaire?.trim() ? evaluation.commentaire : 'Aucun commentaire renseigné.'}</dd>
        </div>
      </>}
    </dl>
    {evaluation == null && <p className="form-hint">Aucune évaluation disponible pour ce stage.</p>}
  </section>;
}
