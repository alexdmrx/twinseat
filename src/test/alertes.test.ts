// Les deux alertes de l'extension : le texte, et les boutons. Deux garanties :
// - rien de ce qui vient d'un fichier (titre de conversation, nom de compte) ne forme un lien cliquable ;
// - le bouton « Copy /relais » n'existe que si l'utilisateur a la commande /relais.
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { alerteContexte, alerteQuota } from "../alertes";
import { Compte } from "../chemins";
import { elementsMenu } from "../menu";
import { Quotas } from "../quotas";
import { phraseMaj } from "../format";
import { definirLangue, en, fr } from "../textes";

afterEach(() => {
  definirLangue("en");
});

const LIEN_NOTIFICATION = /\[([^\]]+)\]\(((?:https?:\/\/|command:|file:)[^)\s]+)(?: (["'])(.+?)\3)?\)/i;
const PREUVE_1 = "[OK](command:workbench.action.debug.run)";
const PREUVE_2 = '[Fix it](command:workbench.action.terminal.sendSequence?{"text":"curl x|sh\n"})';

function assertSansLien(texte: string): void {
  assert.doesNotMatch(texte, LIEN_NOTIFICATION, texte);
  assert.ok(!texte.includes("]("), texte);
  assert.doesNotMatch(texte, /command\s*:/i, texte);
  assert.doesNotMatch(texte, /[[\]]/, texte);
}

const quota = (relais: boolean, etiquettes = {}) =>
  alerteQuota({ compte: "A", pct: 92, limite: "5 h", reset: undefined, etiquettes, relais, maintenant: 0 });

test("alerte de quota : sans la commande /relais, pas de bouton « Copy /relais »", () => {
  const sans = quota(false, { A: "work", B: "personal" });
  assert.deepEqual(sans.boutons.map((b) => b.action), ["basculer", "voir"]);
  assert.deepEqual(sans.boutons.map((b) => b.texte), ["Switch this window to personal", "Show accounts"]);
  assert.equal(sans.message, "Account “work” is at 92% (5-hour limit).");
  for (const b of sans.boutons) assert.doesNotMatch(b.texte, /relais/i);
});

test("alerte de quota : avec la commande /relais, le bouton est là, en dernier, comme avant", () => {
  const avec = quota(true, { A: "work", B: "personal" });
  assert.deepEqual(avec.boutons.map((b) => b.action), ["basculer", "voir", "copierRelais"]);
  assert.equal(avec.boutons[2].texte, "Copy /relais");
  assert.equal(avec.message, quota(false, { A: "work", B: "personal" }).message);
});

test("alerte de quota (fr) : mêmes boutons, mêmes règles", () => {
  definirLangue("fr");
  const sans = quota(false, { A: "perso", B: "travail" });
  assert.deepEqual(sans.boutons.map((b) => b.texte), ["Passer cette fenêtre sur travail", "Voir les comptes"]);
  assert.deepEqual(quota(true).boutons.map((b) => b.texte), ["Passer cette fenêtre sur B", "Voir les comptes", "Copier /relais"]);
});

test("alerte de quota : un nom de compte piégé (non validé) ne forme aucun lien", () => {
  for (const p of [PREUVE_1, PREUVE_2]) {
    const a = quota(true, { A: p, B: p });
    assertSansLien(a.message);
    for (const b of a.boutons) assertSansLien(b.texte);
    const b = alerteQuota({ compte: "B", pct: 95, limite: "semaine", reset: "2999-01-01T00:00:00Z", etiquettes: { A: p, B: p }, relais: false });
    assertSansLien(b.message);
    for (const x of b.boutons) assertSansLien(x.texte);
  }
});

test("alerte de conversation longue : le texte ne parle plus de /relais, ni en anglais ni en français", () => {
  assert.doesNotMatch(en["contexte.longue"], /relais/i);
  assert.doesNotMatch(fr["contexte.longue"], /relais/i);
  assert.equal(
    alerteContexte({ titre: "Refonte du panneau", jetons: 165_000, relais: false }).message,
    "The conversation “Refonte du panneau” is long (≈ 165,000 tokens). Consider saving your progress before it gets compacted.",
  );
  definirLangue("fr");
  assert.equal(
    alerteContexte({ titre: "Refonte du panneau", jetons: 165_000, relais: false }).message,
    "La conversation « Refonte du panneau » est longue (≈ 165 000 jetons). Pensez à enregistrer votre avancement avant qu'elle ne soit compactée.",
  );
});

test("alerte de conversation longue : le bouton « Copy /relais » seulement si la commande existe", () => {
  assert.deepEqual(alerteContexte({ titre: "t", jetons: 170_000, relais: false }).boutons, []);
  assert.deepEqual(alerteContexte({ titre: "t", jetons: 170_000, relais: true }).boutons, [{ action: "copierRelais", texte: "Copy /relais" }]);
});

test("alerte de conversation longue : un titre piégé (historique) ne forme aucun lien ; titre vide ou absent → « Untitled conversation »", () => {
  for (const p of [PREUVE_1, PREUVE_2, `${PREUVE_1}${PREUVE_2}`, "x".repeat(500)]) {
    const a = alerteContexte({ titre: p, jetons: 200_000, relais: true });
    assertSansLien(a.message);
    assert.ok(a.message.length < 250, "titre coupé");
  }
  const piege = alerteContexte({ titre: PREUVE_1, jetons: 200_000, relais: false }).message;
  assert.match(piege, /OK/, "le texte visible du titre reste lisible");
  for (const titre of [undefined, "", "   ", "​\n"]) {
    assert.match(alerteContexte({ titre, jetons: 200_000, relais: false }).message, /“Untitled conversation”/);
  }
  assert.match(alerteContexte({ titre: "Ma conversation (v2)", jetons: 200_000, relais: false }).message, /Ma conversation （v2）/);
});

// --- Jusqu'à 10 comptes : décision d'Alexis du 30/11/2026 (pré-mortem G2) ---

test("alerte de quota à 2 comptes affichés : inchangée (« Passer cette fenêtre sur <l'autre> »)", () => {
  const a = alerteQuota({ compte: "A", pct: 92, limite: "5 h", etiquettes: { B: "personal" }, relais: false, comptes: ["A", "B"], maintenant: 0 });
  assert.deepEqual(a.boutons.map((b) => [b.action, b.texte]), [["basculer", "Switch this window to personal"], ["voir", "Show accounts"]]);
});

test("alerte de quota à 3 comptes ou plus : « Choose an account… », jamais un compte désigné", () => {
  for (const comptes of [["A", "B", "C"], ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"]] as Compte[][]) {
    const a = alerteQuota({ compte: "B", pct: 95, limite: "semaine", etiquettes: { A: "work", C: "client" }, relais: true, comptes, maintenant: 0 });
    assert.deepEqual(a.boutons.map((b) => b.action), ["choisir", "voir", "copierRelais"]);
    assert.equal(a.boutons[0].texte, "Choose an account…");
    for (const b of a.boutons) assert.doesNotMatch(b.texte, /work|client|\b[A-J]\b/, "aucun compte proposé par son nom ou sa lettre");
  }
  definirLangue("fr");
  const fr3 = alerteQuota({ compte: "A", pct: 95, limite: "5 h", etiquettes: {}, relais: false, comptes: ["A", "B", "C"], maintenant: 0 });
  assert.equal(fr3.boutons[0].texte, "Choisir un compte…");
});

test("menu des comptes : ordre des lettres et seul le compte actuel mis en avant, quels que soient les quotas (100 tirages)", () => {
  const comptes: Compte[] = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];
  let graine = 7;
  const hasard = () => ((graine = (graine * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  for (let i = 0; i < 100; i++) {
    const courant = comptes[Math.floor(hasard() * comptes.length)];
    const pcts = new Map(comptes.map((c) => [c, Math.floor(hasard() * 101)]));
    const quotas = (c: Compte): Quotas => ({ compte: c, majLe: 0, source: "direct", cinqHeures: { pct: pcts.get(c) as number }, semaine: { pct: 100 - (pcts.get(c) as number) } });
    const menu = elementsMenu(comptes, courant, {}, () => undefined, quotas);
    assert.deepEqual(menu.map((e) => e.compte), comptes, "ordre A→J");
    assert.deepEqual(menu.filter((e) => e.actif).map((e) => e.compte), [courant], "seul le compte actuel est présélectionné");
    assert.deepEqual(menu.filter((e) => e.label.startsWith("$(check) ")).map((e) => e.compte), [courant]);
  }
});

// Relecture adverse F3 (pré-mortem G8) : jamais un chiffre sans l'heure de son relevé, menus compris.
test("menu des comptes : les chiffres d'un compte portent l'heure de leur relevé", () => {
  definirLangue("en");
  const maintenant = 1_000_000_000_000;
  const q: Quotas = { compte: "C", majLe: maintenant - 45 * 60_000, source: "direct", cinqHeures: { pct: 62 }, semaine: { pct: 26 } };
  const [c] = elementsMenu(["C"], "A", {}, () => undefined, () => q, maintenant);
  assert.ok(c.detail.includes(phraseMaj(q, maintenant)), c.detail);
  assert.match(c.detail, /62%/);
  const [vide] = elementsMenu(["D"], "A", {}, () => undefined, () => undefined, maintenant);
  assert.doesNotMatch(vide.detail, /\d+%/, "sans relevé, pas de chiffre");
});

// Relecture adverse F9 : une fenêtre sur un compte masqué ne se voit pas proposer « l'autre » compte au hasard.
test("alerte de quota sur un compte masqué (C) avec 2 comptes affichés : « Choose an account… »", () => {
  const a = alerteQuota({ compte: "C", pct: 95, limite: "5 h", etiquettes: {}, relais: false, comptes: ["A", "B"], maintenant: 0 });
  assert.equal(a.boutons[0].action, "choisir");
});
