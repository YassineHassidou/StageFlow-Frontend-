import BackendError from './BackendError.jsx';

export default function ConfirmationModal({
  title,
  message,
  confirmLabel,
  error,
  loading = false,
  onCancel,
  onConfirm,
}) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
    if (event.target === event.currentTarget && !loading) onCancel();
  }}>
    <section className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirmation-title">
      <h2 id="confirmation-title">{title}</h2>
      <p>{message}</p>
      <BackendError message={error} />
      <div className="modal-actions">
        <button type="button" className="secondary-button" disabled={loading} onClick={onCancel}>Annuler</button>
        <button type="button" className="danger-button" disabled={loading} onClick={onConfirm}>
          {loading ? 'Traitement…' : confirmLabel}
        </button>
      </div>
    </section>
  </div>;
}
