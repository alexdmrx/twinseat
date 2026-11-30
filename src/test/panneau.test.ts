// Le panneau, de bout en bout sans VS Code : l'état qu'il calcule (avec un « vscode » factice et un dossier
// personnel jetable) et la page qui l'affiche (son script tourne dans un bac à sable avec un faux DOM).
// Ce qu'on vérifie : la formule d'abonnement s'écrit « Max », et la section « Handoff notes » n'existe que si
// l'utilisateur a la commande /relais.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as vm from "node:vm";
import Module from "node:module";
import type { Etat, Panneau } from "../panneau";
import { dossierRelais } from "../relais";
import { definirLangue } from "../textes";

type Obj = Record<string, any>;

// panneau.ts n'utilise de vscode, hors types, que ce qu'il appelle à la demande : rien ne sert ici.
const charger = (Module as unknown as { _load: (requete: string, ...reste: unknown[]) => unknown })._load;
(Module as unknown as { _load: unknown })._load = function (this: unknown, requete: string, ...reste: unknown[]) {
  return requete === "vscode" ? { __esModule: true, commands: {}, window: {}, Uri: {} } : charger.call(this, requete, ...reste);
};

const maisonReelle = process.env.HOME;
const racines: string[] = [];
after(() => {
  if (maisonReelle === undefined) delete process.env.HOME;
  else process.env.HOME = maisonReelle;
  for (const r of racines) fs.rmSync(r, { recursive: true, force: true });
});

/** Une maison jetable : deux comptes connectés (plans « max » et « pro »), un projet, une note de relais. */
function maison(): { home: string; projet: string } {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "panneau-test-"));
  racines.push(home);
  process.env.HOME = home;
  const projet = path.join(home, "projet");
  fs.mkdirSync(projet, { recursive: true });
  for (const [c, plan] of [["A", "max"], ["B", "pro"]] as const) {
    const dossier = path.join(home, ".claude", "comptes", c);
    fs.mkdirSync(dossier, { recursive: true });
    fs.writeFileSync(path.join(dossier, ".claude.json"), JSON.stringify({ oauthAccount: { emailAddress: `${c.toLowerCase()}@example.com` } }));
    fs.mkdirSync(path.join(home, ".claude", "comptes", "quotas"), { recursive: true });
    fs.writeFileSync(
      path.join(home, ".claude", "comptes", "quotas", `${c}.json`),
      JSON.stringify({ compte: c, majLe: Date.now(), source: "direct", plan, cinqHeures: { pct: 42 }, semaine: { pct: 10 } }),
    );
  }
  const notes = dossierRelais(projet, home);
  fs.mkdirSync(notes, { recursive: true });
  fs.writeFileSync(path.join(notes, "2026-11-08-1530.md"), "# Relais — Refonte du panneau — 2026-11-08 15:30\n\ncorps\n");
  return { home, projet };
}

function panneau(projet: string | undefined): Panneau {
  // Chargé ici, une fois le « vscode » factice en place (les imports du haut sont exécutés avant lui).
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Panneau: Classe } = require("../panneau") as typeof import("../panneau");
  return new Classe({
    compteFenetre: () => "A",
    etatLanceur: () => "actif",
    quandCompteChange: (() => ({ dispose() {} })) as never,
    dossierProjet: () => projet,
    etiquettes: () => ({}),
  });
}

const etatDe = (p: Panneau): Promise<Etat> => (p as unknown as { etat(): Promise<Etat> }).etat();

/** Un nœud de faux DOM : juste ce que le script de la page appelle. */
function noeud(tag: string): Obj {
  return {
    tag,
    className: "",
    title: "",
    style: {},
    enfants: [] as Obj[],
    _texte: "",
    appendChild(c: Obj) {
      this.enfants.push(c);
      return c;
    },
    setAttribute() {},
    addEventListener() {},
    set textContent(v: string) {
      this._texte = String(v);
      this.enfants.length = 0; // comme le vrai DOM : affecter textContent vide les enfants
    },
    get textContent() {
      return this._texte;
    },
  };
}

const texteDe = (n: Obj): string => [n._texte, ...n.enfants.map(texteDe)].filter(Boolean).join("\n");

/** Fait tourner la page du panneau, lui envoie `etat`, rend tout le texte qu'elle affiche. */
function afficher(p: Panneau, etat: Etat): string {
  const html: string = (p as unknown as { html(w: Obj): string }).html({ cspSource: "vscode-resource:" });
  const script = /<script nonce="[^"]+">([\s\S]*)<\/script>/.exec(html)?.[1];
  assert.ok(script, "la page a son script");
  const racine = noeud("div");
  let ecoute: ((ev: Obj) => void) | undefined;
  const bac = {
    document: {
      getElementById: () => racine,
      createElement: (tag: string) => noeud(tag),
      createTextNode: (t: string) => ({ enfants: [], _texte: t }),
    },
    window: { addEventListener: (type: string, f: (ev: Obj) => void) => (type === "message" ? (ecoute = f) : undefined) },
    acquireVsCodeApi: () => ({ postMessage() {} }),
  };
  vm.runInNewContext(script, bac);
  assert.ok(ecoute, "la page écoute les messages de l'extension");
  ecoute({ data: { type: "etat", etat } });
  return texteDe(racine);
}

test("formule d'abonnement : « max » s'affiche « Max », « pro » « Pro » (état et page)", async () => {
  definirLangue("en");
  const { projet } = maison();
  const p = panneau(projet);
  const etat = await etatDe(p);
  assert.equal(etat.comptes[0].plan, "Max");
  assert.equal(etat.comptes[1].plan, "Pro");
  const page = afficher(p, etat);
  assert.match(page, /^Max$/m);
  assert.match(page, /^Pro$/m);
  assert.doesNotMatch(page, /^(max|pro)$/m);
});

test("pied du panneau : la version à cinq nombres du fichier VERSION", async () => {
  definirLangue("en");
  const { projet } = maison();
  const p = panneau(projet);
  const etat = await etatDe(p);
  const attendue = fs.readFileSync(path.resolve(__dirname, "../..", "VERSION"), "utf8").trim();
  assert.equal(etat.version, attendue);
  assert.match(afficher(p, etat), new RegExp(`^Twinseat ${attendue.replace(/\./g, "\\.")}$`, "m"));
  // Sans version lisible, pas de ligne du tout.
  assert.doesNotMatch(afficher(p, { ...etat, version: undefined }), /^Twinseat /m);
});

test("sans la commande /relais : pas de section « Handoff notes », même s'il y a des notes dans le dossier", async () => {
  definirLangue("en");
  const { projet, home } = maison();
  assert.ok(fs.readdirSync(dossierRelais(projet, home)).length > 0, "une note existe");
  const p = panneau(projet);
  const etat = await etatDe(p);
  assert.equal(etat.relaisDispo, false);
  assert.deepEqual(etat.relais, []);
  const page = afficher(p, etat);
  assert.doesNotMatch(page, /Handoff notes/);
  assert.doesNotMatch(page, /Refonte du panneau/);
  assert.doesNotMatch(page, /handoff|\/relais/i);
  // le reste du panneau est là
  assert.match(page, /Open conversations/);
  assert.match(page, /Recent conversations in this project/);
  assert.match(page, /Check setup/);
});

test("avec ~/.claude/commands/relais.md : la section et les notes sont là, comme avant", async () => {
  definirLangue("en");
  const { projet, home } = maison();
  fs.mkdirSync(path.join(home, ".claude", "commands"), { recursive: true });
  fs.writeFileSync(path.join(home, ".claude", "commands", "relais.md"), "# relais\n");
  const p = panneau(projet);
  const etat = await etatDe(p);
  assert.equal(etat.relaisDispo, true);
  assert.deepEqual(etat.relais.map((n) => n.titre), ["Refonte du panneau"]);
  const page = afficher(p, etat);
  assert.match(page, /Handoff notes/);
  assert.match(page, /Refonte du panneau/);
});

test("avec ~/.claude/skills/relais/ : la section est là aussi ; sans note, le texte d'état vide reste", async () => {
  definirLangue("en");
  const { projet, home } = maison();
  fs.mkdirSync(path.join(home, ".claude", "skills", "relais"), { recursive: true });
  fs.rmSync(dossierRelais(projet, home), { recursive: true });
  const p = panneau(projet);
  const etat = await etatDe(p);
  assert.equal(etat.relaisDispo, true);
  assert.deepEqual(etat.relais, []);
  const page = afficher(p, etat);
  assert.match(page, /Handoff notes/);
  assert.match(page, /No handoff notes for this project/);
});

test("sans dossier ouvert et sans la commande : le panneau s'affiche, sans section de relais", async () => {
  definirLangue("en");
  maison();
  const p = panneau(undefined);
  const etat = await etatDe(p);
  assert.equal(etat.aDossier, false);
  assert.equal(etat.relaisDispo, false);
  const page = afficher(p, etat);
  assert.match(page, /No folder is open in this window/);
  assert.doesNotMatch(page, /Handoff notes/);
});

// --- Jusqu'à 10 comptes (T9) ---

/** Ajoute des comptes connectés (dossier, fiche, quotas relevés il y a une minute). */
function ajouterComptes(home: string, lettres: string[]): void {
  for (const c of lettres) {
    const dossier = path.join(home, ".claude", "comptes", c);
    fs.mkdirSync(dossier, { recursive: true });
    fs.writeFileSync(path.join(dossier, ".claude.json"), JSON.stringify({ oauthAccount: { emailAddress: `${c.toLowerCase()}@example.com` } }));
    fs.writeFileSync(
      path.join(home, ".claude", "comptes", "quotas", `${c}.json`),
      JSON.stringify({ compte: c, majLe: Date.now() - 60_000, source: "direct", cinqHeures: { pct: 30 }, semaine: { pct: 5 } }),
    );
  }
}
const compter = (page: string, motif: RegExp): number => page.split("\n").filter((l) => motif.test(l)).length;

test("2 comptes : cartes complètes comme avant, bouton « Add account », aucun « Hide »", async () => {
  definirLangue("en");
  const { projet } = maison();
  const p = panneau(projet);
  const etat = await etatDe(p);
  assert.deepEqual(etat.comptes.map((c) => c.compte), ["A", "B"]);
  assert.equal(etat.compact, false);
  assert.equal(etat.peutAjouter, true);
  const page = afficher(p, etat);
  assert.equal(compter(page, /^Add account$/), 1);
  assert.equal(compter(page, /^Hide$/), 0);
});

test("10 comptes : une carte compacte par compte dans l'ordre, « Hide » sur C à J seulement, plus d'« Add account »", async () => {
  definirLangue("en");
  const { home, projet } = maison();
  ajouterComptes(home, ["C", "D", "E", "F", "G", "H", "I", "J"]);
  const p = panneau(projet);
  const etat = await etatDe(p);
  assert.deepEqual(etat.comptes.map((c) => c.compte), ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"]);
  assert.equal(etat.compact, true);
  assert.equal(etat.peutAjouter, false, "les dix lettres sont prises");
  assert.deepEqual(etat.comptes.filter((c) => c.masquable).map((c) => c.compte), ["C", "D", "E", "F", "G", "H", "I", "J"]);
  // Pré-mortem G8 : jamais un chiffre sans l'heure de son relevé.
  for (const c of etat.comptes) if (c.barres.length) assert.ok(c.maj, `heure du relevé de ${c.compte}`);
  const page = afficher(p, etat);
  for (const c of ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"]) assert.equal(compter(page, new RegExp(`^Account ${c}$`)), 1, c);
  assert.equal(compter(page, /^Hide$/), 8);
  assert.equal(compter(page, /^Add account$/), 0);
  // Compact : une ligne de chiffres par compte, sans les barres en deux lignes.
  assert.equal(compter(page, /^5-hour \d+% · Week \d+%$/), 10);
});

test("conversations à 4 comptes ou plus : « Reopen » et « Resume on another account… », pas un bouton par compte", async () => {
  definirLangue("en");
  const { home, projet } = maison();
  ajouterComptes(home, ["C", "D"]);
  const p = panneau(projet);
  const etat = await etatDe(p);
  const conv = { id: "123e4567-e89b-12d3-a456-426614174000", titre: "Refonte", compte: "A" as const, libelle: "A", age: "1 h", ouverte: false };
  const page = afficher(p, { ...etat, recentes: [conv], relaisDispo: true, relais: [{ nom: "2026-11-08-1530.md", titre: "Relais", date: "8 nov." } as never] });
  assert.equal(compter(page, /^Reopen$/), 1);
  assert.equal(compter(page, /^Resume on another account…$/), 1);
  assert.equal(compter(page, /^Resume on…$/), 1, "note de relais : un seul bouton");
  assert.equal(compter(page, /^Resume on [A-J]$/), 0);
});

// Relecture adverse F5 : un compte ajouté mais pas encore connecté ne retire pas « Enable » quand A et B le sont.
test("lanceur pas encore activé, A et B connectés, C ajouté sans connexion : « Enable » reste proposé", async () => {
  definirLangue("en");
  const { home, projet } = maison();
  fs.mkdirSync(path.join(home, ".claude", "comptes", "C"), { recursive: true });
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Panneau: Classe } = require("../panneau") as typeof import("../panneau");
  const p = new Classe({
    compteFenetre: () => "A",
    etatLanceur: () => "libre",
    quandCompteChange: (() => ({ dispose() {} })) as never,
    dossierProjet: () => projet,
    etiquettes: () => ({}),
  });
  const etat = await etatDe(p);
  assert.deepEqual(etat.comptes.map((c) => c.compte), ["A", "B", "C"]);
  assert.equal(etat.peutActiver, true);
});

// Relecture adverse F11 : la conversation d'un compte masqué garde « Reopen » sur son compte, même à 2 ou 3 comptes.
test("conversation d'un compte masqué (C), 2 comptes affichés : « Reopen » sur C, puis « Resume on A / B »", async () => {
  definirLangue("en");
  const { projet } = maison();
  const p = panneau(projet);
  const etat = await etatDe(p);
  const conv = { id: "123e4567-e89b-12d3-a456-426614174000", titre: "Client", compte: "C" as const, libelle: "C", age: "1 h", ouverte: false };
  const page = afficher(p, { ...etat, recentes: [conv] });
  assert.equal(compter(page, /^Reopen$/), 1);
  assert.equal(compter(page, /^Resume on A$/), 1);
  assert.equal(compter(page, /^Resume on B$/), 1);
});
