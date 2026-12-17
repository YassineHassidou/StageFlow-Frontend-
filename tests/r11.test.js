import assert from 'node:assert/strict';
import test from 'node:test';
import { adminCandidaturesOrThrow, adminCandidatureOrThrow, hasOffreCapacity } from '../src/api/responseGuards.js';
import { prepareIdentity } from '../src/api/identiteEtudiant.js';
import { formatStageDate } from '../src/api/stageDates.js';

test('Un dossier mal formé ne peut pas disparaître silencieusement du suivi', () => {
  assert.deepEqual(adminCandidaturesOrThrow([]), []);
  for (const invalid of [[null], [{}], null]) {
    assert.throws(() => adminCandidaturesOrThrow(invalid), { code: 'INVALID_API_RESPONSE' });
  }
});
test('La réponse de confirmation doit concerner le dossier demandé', () => {
  const item = { id: 1, offreId: 1, statut: 'EN_COURS', offreTitre: 'Test', nomEntreprise: 'Entreprise',
    dateCandidature: '2026-12-17', etudiantNom: 'Nom', etudiantPrenom: 'Léa', etudiantEmail: 'test@example.test' };
  assert.equal(adminCandidatureOrThrow(item, 1), item);
  assert.throws(() => adminCandidatureOrThrow(item, 2), { code: 'INVALID_API_RESPONSE' });
});
test('Identité obligatoire et calendrier civil', () => {
  const { errors } = prepareIdentity({ dateNaissance: '2025-02-29' }, {}, true);
  assert.ok(errors.cne && errors.cni && errors.dateNaissance);
  assert.equal(formatStageDate('2028-02-29T00:00:00'), '29/02/2028 à 00:00');
});
test('Une offre complète reste affichable', () => {
  assert.ok(hasOffreCapacity({ places: 2, placesAttribuees: 2, placesRestantes: 0 }));
});