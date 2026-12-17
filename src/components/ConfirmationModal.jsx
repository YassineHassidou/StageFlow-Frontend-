import { useEffect, useId, useRef } from 'react';
import BackendError from './BackendError.jsx';

export default function ConfirmationModal({
  title,
  message,
  confirmLabel,
  error,
  loading = false,
  positive = false,
  returnFocusRef,
  onCancel,
  onConfirm,
}) {
  const dialog = useRef(null);
  const cancel = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement;
    element.showModal();
    cancel.current.focus();
    return () => {
      element.close();
      window.requestAnimationFrame(() => {
        if (element.isConnected || document.querySelector('dialog[open]')) return;
        if (opener?.isConnected && !opener.disabled) opener.focus();
        else returnFocusRef?.current?.focus();
      });
    };
  }, [returnFocusRef]);

  return <dialog ref={dialog} className="confirm-modal stage-confirmation" aria-labelledby={titleId} onCancel={(event) => {
    event.preventDefault();
    if (!loading) onCancel();
  }} onClick={(event) => {
    if (event.target !== event.currentTarget || loading) return;
    const { left, top, right, bottom } = event.currentTarget.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) onCancel();
  }}>
      <h2 id={titleId}>{title}</h2>
      <p>{message}</p>
      <BackendError message={error} />
      <div className="modal-actions">
        <button ref={cancel} type="button" className="secondary-button" disabled={loading} onClick={onCancel}>Annuler</button>
        <button type="button" className={positive ? 'primary-button form-submit' : 'danger-button'} disabled={loading} onClick={onConfirm}>
          {loading ? 'Traitement…' : confirmLabel}
        </button>
      </div>
  </dialog>;
}
