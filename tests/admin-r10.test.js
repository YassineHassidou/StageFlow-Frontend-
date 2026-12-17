import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { setTimeout as attendre } from 'node:timers/promises';
import { build } from 'vite';

const CHROME = process.env.CHROME_PATH || (process.platform === 'win32'
  ? join(process.env.ProgramFiles || 'C:/Program Files', 'Google/Chrome/Application/chrome.exe')
  : process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/usr/bin/google-chrome');
const skip = !existsSync(CHROME) && 'Chrome introuvable. Indiquez CHROME_PATH.';
const LISTE = '/api/admin/candidatures';
const DATE = '2026-12-15T09:42:23.123456';
const ERREUR = '<img src=x onerror=alert(1)>' + 'DiagnosticSMTP'.repeat(30);
function dossier(id, statut = 'EN_COURS', statutEnvoiConvention = 'ECHEC', variations = {}) {
  return { id, statut, statutEnvoiConvention, offreId: 30, offreTitre: 'Stage en informatique',
    nomEntreprise: 'Entreprise test', etudiantNom: `Dossier ${id}`, etudiantPrenom: 'Léa',
    etudiantEmail: 'lea@example.test', dateCandidature: DATE, aCv: false,
    dateDebut: '2026-12-15', dateFin: '2027-02-15', dateConfirmation: DATE,
    places: 3, placesAttribuees: 1, placesRestantes: 2,
    conventionAssociee: true, dateEnvoiConvention: null, dateDerniereTentativeConvention: null,
    nombreTentativesConvention: 0, erreurEnvoiConvention: null, envoiSimule: false, resultatIncertain: false,
    ...variations };
}

let serveur, origine, chrome, profil, socket, fichiers, idCommande = 0;
let donnees, requetes, comportement, erreurMutation, attenteLecture, attenteMutation, documentOfficiel;

function appels(methode, chemin = LISTE) {
  return requetes.filter((r) => r.methode === methode && r.chemin === chemin);
}

async function servir(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const chemin = url.pathname;
  if (chemin.startsWith('/api/')) {
    const corps = [];
    for await (const morceau of req) corps.push(morceau);
    requetes.push({ methode: req.method, chemin, filtre: url.searchParams.get('statut'),
      corps: Buffer.concat(corps).toString(), jwt: req.headers.authorization, date: Date.now() });
    function json(data, code = 200) {
      res.writeHead(code, { 'Content-Type': 'application/json' }).end(JSON.stringify(data));
    }
    if (chemin === LISTE) {
      const filtre = url.searchParams.get('statut');
      const lignes = donnees.filter((item) => !filtre || item.statut === filtre);
      if (attenteLecture?.filtre === filtre && req.method === 'GET') await attenteLecture.promesse;
      return json(lignes);
    }
    if (chemin === '/api/admin/convention-document' && req.method === 'GET') return json(documentOfficiel);
    if (chemin === '/api/admin/convention-document' && req.method === 'POST') {
      documentOfficiel = { ...documentOfficiel, id: 88, nomOriginal: 'nouvelle.pdf' };
      return json(documentOfficiel, 201);
    }
    if (/^\/api\/admin\/(candidatures\/\d+\/confirmer|conventions\/\d+\/relancer)$/.test(chemin)) {
      if (attenteMutation) await attenteMutation;
      if (erreurMutation) return json({ status: erreurMutation, error: 'Erreur',
        message: erreurMutation === 409 ? 'Une tentative d’envoi est déjà en cours.' : 'Diagnostic interne',
        fieldErrors: {} }, erreurMutation);
      const id = Number(chemin.split('/')[4]);
      const precedent = donnees.find((item) => item.id === id);
      const nouveau = { ...precedent, statut: req.method === 'PUT' ? 'EN_COURS' : precedent.statut,
        statutEnvoiConvention: 'EN_ATTENTE', conventionAssociee: true, erreurEnvoiConvention: null, resultatIncertain: false };
      donnees = donnees.map((item) => item.id === id ? nouveau : item);
      if (comportement) comportement(nouveau);
      return json(nouveau, req.method === 'PUT' ? 200 : 202);
    }
    if (/^\/api\/(etudiant|entreprise)\/candidatures$/.test(chemin)) return json(donnees);
    if (chemin === '/api/entreprise/offres') return json([]);
    if (/^\/api\/candidatures\/\d+\/convention$/.test(chemin) || chemin === '/api/admin/convention-document/telecharger') {
      const nom = chemin.split('/')[3];
      return res.writeHead(200, { 'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="convention-${nom}.pdf"` }).end('%PDF-1.4\n%%EOF\n');
    }
    return json({ message: 'Route de test inconnue' }, 404);
  }
  const fichier = chemin.startsWith('/assets/') ? chemin.slice(1) : 'index.html';
  const contenu = fichiers.get(fichier);
  if (contenu === undefined) return res.writeHead(404).end();
  const contentType = { '.woff2': 'font/woff2', '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' }[fichier.slice(fichier.lastIndexOf('.'))];
  res.writeHead(200, { 'Content-Type': contentType }).end(contenu);
}

async function verifier(condition, description = String(condition), delai = 5000) {
  const fin = Date.now() + delai;
  do {
    const valeur = await condition();
    if (valeur) return valeur;
    await attendre(20);
  } while (Date.now() < fin);
  assert.fail(description);
}

function cdp(method, params = {}) {
  const id = ++idCommande;
  return new Promise((resolve, reject) => {
    function recevoir(e) {
      const message = JSON.parse(e.data);
      if (message.id !== id) return;
      socket.removeEventListener('message', recevoir);
      if (message.error) reject(new Error(JSON.stringify(message.error)));
      else resolve(message.result);
    }
    socket.addEventListener('message', recevoir);
    socket.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluer(expression) {
  const { result, exceptionDetails } = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
  return result.value;
}

const bouton = (nom, conteneur = 'body') =>
  `[...document.querySelectorAll(${JSON.stringify(conteneur + ' button')})].find(b => b.textContent.trim() === ${JSON.stringify(nom)} && !b.disabled)`;
const cliquer = (nom, conteneur) => verifier(() => evaluer(`(() => { const b = ${bouton(nom, conteneur)}; if (!b) return false; b.click(); return true; })()`), nom);
const voir = (texte, conteneur = 'body') => verifier(() => evaluer(
  `document.querySelector(${JSON.stringify(conteneur)})?.innerText.includes(${JSON.stringify(texte)})`), texte);

async function ouvrir(role = 'ADMIN', options = {}) {
  const { width = 1280, horloge = true, actif } = options;
  await cdp('Emulation.setDeviceMetricsOverride', { width, height: width === 390 ? 844 : 900, deviceScaleFactor: 1, mobile: false });
  const route = { ADMIN: '/admin/candidatures', ETUDIANT: '/etudiant/candidatures', ENTREPRISE: '/entreprise/candidatures' }[role];
  const url = new URL(route, origine);
  url.searchParams.set('testRole', role);
  url.searchParams.set('testClock', horloge);
  if (typeof actif === 'boolean') url.searchParams.set('testActive', actif);
  await cdp('Page.navigate', { url: url.href });
  try {
    await voir(role === 'ADMIN' ? 'Gestion des stages' : role === 'ETUDIANT' ? 'Mes candidatures' : 'Candidatures reçues');
  } catch (error) {
    const page = await evaluer('({ url: location.href, texte: document.body?.innerText, erreurs: window.erreursTest })');
    throw new Error(`${error.message} — ${JSON.stringify(page)}`, { cause: error });
  }
}

async function filtrer(statut) {
  const n = appels('GET').length;
  await evaluer(`(() => { const select = document.querySelector('select'); select.value = ${JSON.stringify(statut)}; select.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await verifier(() => appels('GET').length === n + 1, `Lecture du filtre ${statut}`);
}

async function echecInitial(item = dossier(7), options) {
  donnees = [item];
  await ouvrir('ADMIN', options);
  await voir('Aucun stage en attente de confirmation.');
  await filtrer(item.statut);
  await voir('Échec de l’envoi');
}

async function minuterie() {
  await verifier(() => evaluer('window.suiviTimers.size === 1'), 'Une seule minuterie de suivi');
  await evaluer('window.avancerSuivi()');
}

async function verifierPdf(nom) {
  await verifier(async () => {
    try { return (await readFile(join(profil, `convention-${nom}.pdf`), 'utf8')) === '%PDF-1.4\n%%EOF\n'; }
    catch { return false; }
  }, 'Le PDF téléchargé correspond au fichier servi');
}

before(async () => {
  if (skip) return;
  const resultat = await build({ logLevel: 'silent', build: { write: false } });
  fichiers = new Map(resultat.output.map((fichier) => [
    fichier.fileName, fichier.type === 'asset' ? fichier.source : fichier.code,
  ]));
  serveur = createServer(servir);
  await new Promise((resolve) => serveur.listen(0, '127.0.0.1', resolve));
  origine = `http://127.0.0.1:${serveur.address().port}`;
  profil = await mkdtemp(join(tmpdir(), 'stageflow-chrome-'));
  chrome = spawn(CHROME, ['--headless', '--remote-debugging-port=0', `--user-data-dir=${profil}`,
    '--no-first-run', '--no-default-browser-check', 'about:blank'], { windowsHide: true, stdio: 'ignore' });
  let erreurChrome;
  chrome.once('error', (error) => { erreurChrome = error; });
  const port = await verifier(async () => {
    if (erreurChrome) throw erreurChrome;
    if (chrome.exitCode !== null) throw new Error(`Chrome a quitté avec le code ${chrome.exitCode}`);
    try { return (await readFile(join(profil, 'DevToolsActivePort'), 'utf8')).split('\n')[0]; }
    catch { return null; }
  }, 'Port de débogage de Chrome', 12000);
  const onglets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket = new WebSocket(onglets.find((item) => item.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  await cdp('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: profil });
  await cdp('Page.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(${function installer() {
    window.erreursTest = [];
    window.addEventListener('error', (event) => {
      window.erreursTest.push(event.message || event.target.src || event.target.href);
    }, true);
    const params = new URLSearchParams(location.search);
    const role = params.get('testRole');
    if (role) {
      const session = { role, id: 1, email: 'test@example.test', token: 'test-jwt' };
      if (params.has('testActive')) session.actif = params.get('testActive') === 'true';
      localStorage.setItem('stageflow_session', JSON.stringify(session));
    }
    const open = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (method, url, ...args) {
      const target = new URL(url, location.href);
      if (target.pathname.startsWith('/api/')) url = target.pathname + target.search;
      return open.call(this, method, url, ...args);
    };
    window.suiviTimers = new Map();
    let hidden = false;
    Object.defineProperty(document, 'hidden', { get: () => hidden });
    window.changerVisibilite = (masque) => {
      hidden = masque;
      document.dispatchEvent(new Event('visibilitychange'));
    };
    if (params.get('testClock') !== 'true') return;
    const { setTimeout, clearTimeout } = window;
    let id = -1;
    window.setTimeout = (fn, delay, ...args) => {
      if (delay !== 2000) return setTimeout(fn, delay, ...args);
      window.suiviTimers.set(id, () => fn(...args));
      return id--;
    };
    window.clearTimeout = (timer) => {
      if (!window.suiviTimers.delete(timer)) clearTimeout(timer);
    };
    window.avancerSuivi = () => {
      for (const [timer, fn] of [...window.suiviTimers]) {
        window.suiviTimers.delete(timer);
        fn();
      }
    };
  }})()` });
});

beforeEach(async () => {
  if (skip) return;
  await cdp('Page.navigate', { url: 'about:blank' });
  donnees = [];
  requetes = [];
  comportement = erreurMutation = attenteLecture = attenteMutation = null;
  documentOfficiel = { disponible: true, id: 41, nomOriginal: 'ancienne.pdf', taille: 16, dateDepot: DATE };
});

after(async () => {
  socket?.close();
  if (chrome && chrome.exitCode === null && chrome.pid) {
    chrome.kill();
    await new Promise((resolve) => chrome.once('exit', resolve));
  }
  serveur?.close();
  if (profil && dirname(resolve(profil)) === resolve(tmpdir())) {
    await rm(profil, { recursive: true, force: true, maxRetries: 5 }).catch(() => {});
  }
});

function parcours(description, executer) {
  test(description, { skip, timeout: 20000 }, executer);
}

parcours('Confirmation R9, dossier affiché immédiatement et suivi réel à deux secondes', async () => {
  donnees = [dossier(7, 'ACCEPTEE', null, { conventionAssociee: false })];
  await ouvrir('ADMIN', { horloge: false });
  await cliquer('Confirmer le stage', 'tbody');
  await voir('ancienne.pdf', 'dialog[open]');
  comportement = (nouveau) => {
    attenteLecture = { filtre: 'EN_COURS', promesse: new Promise((resolve) => {
      comportement = () => resolve();
    }) };
    donnees = [nouveau];
  };
  await cliquer('Confirmer le stage', 'dialog[open]');
  await voir('En attente d’envoi');
  await voir('Stage confirmé');
  await verifier(() => appels('GET').some((appel) => appel.filtre === 'EN_COURS'));
  assert.equal(await evaluer("document.querySelector('select').value"), 'EN_COURS');
  const [put] = appels('PUT', LISTE + '/7/confirmer');
  assert.equal(put.corps, '');
  assert.equal(put.jwt, 'Bearer test-jwt');
  assert.equal(requetes.filter((r) => r.methode === 'POST').length, 0);
  const premier = appels('GET').find((appel) => appel.filtre === 'EN_COURS');
  comportement();
  attenteLecture = null;
  await attendre(500);
  assert.equal(appels('GET').filter((appel) => appel.filtre === 'EN_COURS').length, 1);
  donnees = [dossier(7, 'EN_COURS', 'ENVOYE', { dateEnvoiConvention: DATE })];
  await voir('Accepté par le serveur SMTP');
  const second = appels('GET').filter((appel) => appel.filtre === 'EN_COURS')[1];
  assert.ok(second.date - premier.date >= 1950);
  await cliquer('Voir les détails', 'tbody');
  await voir('15/12/2026 à 09:42', 'dialog[open]');
});

parcours('États SMTP, simulations, historique et disponibilité de la relance à 1280 px', async () => {
  donnees = [
    dossier(1, 'EN_COURS', 'EN_ATTENTE'), dossier(2, 'EN_COURS', 'EN_ATTENTE', { envoiSimule: true }),
    dossier(3, 'EN_COURS', 'ENVOYE'), dossier(4, 'EN_COURS', 'ECHEC'),
    dossier(5, 'EN_COURS', null, { envoiSimule: true }), dossier(6, 'EN_COURS', null),
    dossier(7, 'ACCEPTEE', 'ECHEC'), dossier(8, 'TERMINEE', 'ECHEC'),
    dossier(9, 'EN_COURS', 'ECHEC', { conventionAssociee: false }),
  ];
  await ouvrir();
  await voir('Dossier 7');
  assert.equal(await evaluer(`Boolean(${bouton('Relancer l’envoi')})`), false);
  await filtrer('');
  await voir('Dossier 9');
  for (const [index, texte] of ['En attente d’envoi', 'Simulation en cours', 'Accepté par le serveur SMTP',
    'Échec de l’envoi', 'Simulation terminée — aucun e-mail envoyé', 'Aucun envoi enregistré'].entries()) {
    await voir(texte, `tbody tr:nth-child(${index + 1})`);
  }
  assert.equal(await evaluer("[...document.querySelectorAll('tbody tr')].filter(r => r.innerText.includes('Relancer l’envoi')).map(r => r.querySelector('strong').textContent).join(',')"), 'Léa Dossier 4,Léa Dossier 8');
  assert.equal(await evaluer('document.documentElement.scrollWidth <= 1280'), true);
  await filtrer('ECHEC_ENVOI');
  await voir('Dossier 9');
  assert.equal(appels('GET').at(-1).filtre, null);
  assert.equal(await evaluer("document.querySelectorAll('tbody tr').length"), 4);
});

for (const statut of ['EN_COURS', 'TERMINEE']) {
  parcours(`Relance ${statut}, double clic et mise à jour après HTTP 202`, async () => {
    await echecInitial(dossier(7, statut));
    let liberer;
    attenteMutation = new Promise((resolve) => { liberer = resolve; });
    await evaluer(`(() => { const b = ${bouton('Relancer l’envoi')}; b.click(); b.click(); })()`);
    await verifier(() => appels('POST', '/api/admin/conventions/7/relancer').length === 1);
    assert.equal(await evaluer("document.querySelector('tbody .admin-action').disabled"), true);
    liberer();
    await voir('Demande de relance enregistrée');
    await voir('En attente d’envoi');
    await verifier(() => appels('GET').length === 3);
    assert.equal(appels('POST', '/api/admin/conventions/7/relancer').length, 1);
    assert.equal(appels('POST', '/api/admin/conventions/7/relancer')[0].corps, '');
    assert.ok(await evaluer("!document.body.innerText.includes('E-mail envoyé')"));
  });
}

for (const [code, message] of [[409, 'Une tentative d’envoi est déjà en cours.'], [500, 'Une erreur interne est survenue.']]) {
  parcours(`Erreur HTTP ${code}, dossier conservé et actualisation manuelle`, async () => {
    erreurMutation = code;
    await echecInitial();
    await cliquer('Relancer l’envoi');
    await voir(message);
    await voir('Échec de l’envoi');
    assert.equal(appels('GET').length, 2);
    await cliquer('Actualiser');
    await verifier(() => appels('GET').length === 3);
    assert.equal(appels('POST', '/api/admin/conventions/7/relancer').length, 1);
  });
}

parcours('HTTP 401 et redirection vers la connexion', async () => {
  erreurMutation = 401;
  await echecInitial();
  await cliquer('Relancer l’envoi');
  await voir('Session expirée, veuillez vous reconnecter.');
  assert.equal(await evaluer('location.pathname'), '/login');
  assert.equal(appels('POST', '/api/admin/conventions/7/relancer').length, 1);
});

parcours('Un compte explicitement inactif ne peut pas relancer', async () => {
  await echecInitial(dossier(7), { actif: false });
  assert.equal(await evaluer(`Boolean(${bouton('Relancer l’envoi')})`), false);
});

parcours('Mobile 390 px, diagnostic en texte, détails, annulation clavier et confirmation explicite', async () => {
  await echecInitial(dossier(7, 'EN_COURS', 'ECHEC', { erreurEnvoiConvention: ERREUR,
    resultatIncertain: true, dateDerniereTentativeConvention: DATE, nombreTentativesConvention: 2 }), { width: 390 });
  await voir('Une relance pourrait envoyer la convention deux fois.');
  await cliquer('Voir les détails', 'tbody');
  await voir('Suivi de l’envoi de la convention', 'dialog[open]');
  await voir('15/12/2026 à 09:42', 'dialog[open]');
  await voir(ERREUR, 'dialog[open]');
  assert.equal(await evaluer("document.querySelector('dialog[open] img')"), null);
  assert.ok(await evaluer("document.documentElement.scrollWidth <= 390 && document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth"));
  await cliquer('Fermer', 'dialog[open]');
  await cliquer('Relancer l’envoi');
  await voir('Une relance pourrait envoyer la convention deux fois.', 'dialog[open]');
  assert.equal(await evaluer('document.activeElement.textContent'), 'Annuler');
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await verifier(() => evaluer("!document.querySelector('dialog[open]')"));
  assert.equal(appels('POST', '/api/admin/conventions/7/relancer').length, 0);
  await cliquer('Relancer l’envoi');
  await cliquer('Confirmer la relance', 'dialog[open]');
  await voir('Demande de relance enregistrée');
  assert.equal(appels('POST', '/api/admin/conventions/7/relancer').length, 1);
});

parcours('Arrêt à 30 lectures de suivi et reprise manuelle', async () => {
  donnees = [dossier(7, 'ACCEPTEE', 'EN_ATTENTE')];
  await ouvrir();
  await voir('En attente d’envoi');
  for (let lecture = 1; lecture <= 30; lecture++) {
    await minuterie();
    await verifier(() => appels('GET').length === lecture + 1);
  }
  await voir('Des demandes sont toujours en attente.');
  assert.equal(await evaluer('window.suiviTimers.size'), 0);
  await cliquer('Actualiser');
  await verifier(() => appels('GET').length === 32);
  await verifier(() => evaluer('window.suiviTimers.size === 1'));
});

parcours('Suspension, reprise, requête obsolète au changement de filtre et nettoyage au démontage', async () => {
  donnees = [dossier(7, 'ACCEPTEE', 'EN_ATTENTE'), dossier(8, 'EN_COURS', 'EN_ATTENTE')];
  await ouvrir();
  await voir('Dossier 7');
  await evaluer('window.changerVisibilite(true); window.avancerSuivi()');
  assert.equal(appels('GET').length, 1);
  assert.equal(await evaluer('window.suiviTimers.size'), 0);
  let liberer;
  attenteLecture = { filtre: 'ACCEPTEE', promesse: new Promise((resolve) => { liberer = resolve; }) };
  await evaluer('window.changerVisibilite(false)');
  await minuterie();
  await verifier(() => appels('GET').length === 2);
  assert.equal(await evaluer('window.suiviTimers.size'), 0);
  await filtrer('EN_COURS');
  await voir('Dossier 8');
  liberer();
  await attendre(80);
  assert.equal(await evaluer("!document.body.innerText.includes('Dossier 7') && window.suiviTimers.size === 1"), true);
  await evaluer("document.querySelector('a[href=\"/admin\"]').click()");
  await verifier(() => evaluer("location.pathname === '/admin' && window.suiviTimers.size === 0"));
  await evaluer('window.avancerSuivi()');
  assert.equal(appels('GET').length, 3);
});

parcours('Remplacement et téléchargement du PDF officiel', async () => {
  await ouvrir();
  await voir('ancienne.pdf');
  await cliquer('Télécharger');
  await verifier(() => appels('GET', '/api/admin/convention-document/telecharger').length === 1);
  await verifierPdf('convention-document');
  await cliquer('Remplacer la convention');
  await evaluer(`(() => {
    const input = document.querySelector('input[type="file"]');
    const transfert = new DataTransfer();
    transfert.items.add(new File(['%PDF-1.4'], 'nouvelle.pdf', { type: 'application/pdf' }));
    input.files = transfert.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await cliquer('Valider le remplacement');
  await voir('Les stages déjà confirmés conserveront leur convention actuelle.', 'dialog[open]');
  await cliquer('Confirmer le remplacement', 'dialog[open]');
  await voir('La convention officielle a été remplacée avec succès.');
  assert.equal(appels('POST', '/api/admin/convention-document').length, 1);
});

for (const role of ['ETUDIANT', 'ENTREPRISE']) {
  parcours(`PDF historique et confidentialité SMTP côté ${role}`, async () => {
    const id = role === 'ETUDIANT' ? 7 : 8;
    donnees = [dossier(id, 'TERMINEE', 'ECHEC', { erreurEnvoiConvention: ERREUR, resultatIncertain: true })];
    await ouvrir(role);
    await cliquer('Voir les détails', 'tbody');
    await voir('Convention de stage', 'dialog[open]');
    const texte = await evaluer("document.querySelector('dialog[open]').innerText");
    assert.doesNotMatch(texte, /SMTP|Échec de l’envoi|Suivi de l’envoi/);
    await cliquer(role === 'ETUDIANT' ? 'Télécharger ma convention' : 'Télécharger la convention', 'dialog[open]');
    await verifier(() => appels('GET', `/api/candidatures/${id}/convention`).length === 1);
    await verifierPdf(id);
  });
}
