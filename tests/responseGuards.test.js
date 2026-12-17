import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isAdminCandidatureResponse } from '../src/api/responseGuards.js';
import { formatStageDate } from '../src/api/stageDates.js';

test('Validation du DTO administratif et compatibilité avec un dossier R9', () => {
  const historique = { id: 1, offreId: 2, offreTitre: 'Stage', nomEntreprise: 'Société',
    etudiantNom: 'Martin', etudiantPrenom: 'Léa', etudiantEmail: 'lea@example.test',
    statut: 'EN_COURS', dateCandidature: '2026-11-03T12:00', conventionAssociee: true };
  const r10 = { ...historique, statutEnvoiConvention: null, dateEnvoiConvention: null,
    dateDerniereTentativeConvention: '2026-11-03T12:00:23.123456', nombreTentativesConvention: 0,
    erreurEnvoiConvention: null, envoiSimule: false, resultatIncertain: false };
  assert.ok(isAdminCandidatureResponse(historique));
  for (const statut of [null, 'EN_ATTENTE', 'ENVOYE', 'ECHEC']) {
    assert.ok(isAdminCandidatureResponse({ ...r10, statutEnvoiConvention: statut }));
  }
  for (const invalid of [
    { statutEnvoiConvention: 'TERMINEE' }, { dateEnvoiConvention: '2026-11-03T12:00Z' },
    { dateDerniereTentativeConvention: '2026-02-30T12:00' }, { nombreTentativesConvention: -1 },
    { nombreTentativesConvention: 0.5 }, { erreurEnvoiConvention: {} }, { envoiSimule: 'true' },
    { resultatIncertain: 0 }, { conventionAssociee: 'true' },
  ]) assert.equal(isAdminCandidatureResponse({ ...r10, ...invalid }), false);
  assert.equal(formatStageDate('2026-03-29T02:30:05'), '29/03/2026 à 02:30');
});
