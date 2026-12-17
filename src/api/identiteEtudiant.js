export const IDENTITY_FIELDS = {
  nom: { name: 'nom', label: 'Nom', limit: 255 },
  prenom: { name: 'prenom', label: 'Prénom', limit: 255 },
  cne: { name: 'cne', label: 'CNE', limit: 50 },
  cni: { name: 'cni', label: 'CNI', limit: 50 },
  diplomes: { name: 'diplomes', label: 'Diplômes', limit: 5000, multiline: true },
  province: { name: 'province', label: 'Province', limit: 255 },
  ville: { name: 'ville', label: 'Ville', limit: 255 },
  dateNaissance: { name: 'dateNaissance', label: 'Date de naissance', type: 'date' },
  lieuNaissance: { name: 'lieuNaissance', label: 'Lieu de naissance', limit: 255 },
};

export function trimOuterWhitespace(value) {
  return (value ?? '').replace(/^\p{White_Space}+|\p{White_Space}+$/gu, '');
}

function normalizeValue(name, value) {
  const trimmed = trimOuterWhitespace(value);
  return name === 'cne' || name === 'cni' ? trimmed.toUpperCase() : trimmed;
}

export function localDateString(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function prepareIdentity(values, previous, requireComplete = false) {
  const changes = {};
  const errors = {};
  for (const { name, limit, type } of Object.values(IDENTITY_FIELDS)) {
    const oldValue = normalizeValue(name, previous[name]);
    const entered = normalizeValue(name, values[name]);
    const effective = entered || oldValue;
    const required = requireComplete || name === 'nom' || name === 'prenom';
    if (entered && entered !== oldValue) changes[name] = entered;
    if (required && !(requireComplete ? effective : entered)) {
      errors[name] = 'Ce champ est obligatoire.';
    } else if (limit && effective.length > limit) {
      errors[name] = `Ce champ ne doit pas dépasser ${limit.toLocaleString('fr-FR')} caractères.`;
    } else if (type === 'date' && effective) {
      const date = new Date(`${effective}T00:00:00Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(effective) || !Number.isFinite(date.getTime())
        || date.toISOString().slice(0, 10) !== effective) {
        errors[name] = 'Saisissez une date de naissance valide.';
      } else if (effective > localDateString()) {
        errors[name] = 'La date de naissance ne peut pas être dans le futur.';
      }
    }
  }
  return { changes, errors };
}
