export function readStageDateParts(value) {
  if (typeof value !== 'string') return null;
  const parts = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:T([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d(?:\.\d+)?)?)?$/);
  if (!parts) return null;
  const [, year, month, day, hour, minute] = parts;
  const isoDay = [year, month, day].join('-');
  const date = new Date(isoDay + 'T00:00:00Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== isoDay) return null;
  return { year, month, day, hour, minute };
}

export function formatStageDate(value) {
  const parts = readStageDateParts(value);
  if (!parts) return 'Non renseignée';
  const { year, month, day, hour, minute } = parts;
  const formatted = [day, month, year].join('/');
  return hour ? formatted + ' à ' + hour + ':' + minute : formatted;
}
