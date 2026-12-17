import { localDateString } from '../api/identiteEtudiant.js';

export default function StudentFormField({ field, prefix, value, error, hint, onChange }) {
  const { name, label, type = 'text', multiline, required, readOnly, fullWidth } = field;
  const id = `${prefix}-${name}`;
  const message = Array.isArray(error) ? error.join(' ') : error;
  const describedBy = [hint && `${id}-aide`, message && `${id}-erreur`].filter(Boolean).join(' ');
  const controlProps = {
    id, name, value: value ?? '', required, readOnly,
    'aria-invalid': Boolean(message),
    'aria-describedby': describedBy || undefined,
    onChange: readOnly ? undefined : (event) => onChange(name, event.target.value),
  };

  return <div className={`form-field${multiline || fullWidth ? ' profile-field-wide' : ''}`}>
    <label htmlFor={id}>{label}</label>
    {multiline
      ? <textarea {...controlProps} rows={4} />
      : <input {...controlProps} type={type} max={type === 'date' ? localDateString() : undefined} />}
    {hint && <div className="form-hint" id={`${id}-aide`}>{hint}</div>}
    {message && <span className="field-error" id={`${id}-erreur`}>{message}</span>}
  </div>;
}
