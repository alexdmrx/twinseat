import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";

// Ce fichier compile dans out/test/ : la racine du projet est deux dossiers plus haut.
const RACINE = path.resolve(__dirname, "../..");
const lire = (f: string): string => fs.readFileSync(path.join(RACINE, f), "utf8");
const lireJson = (f: string) => JSON.parse(lire(f)) as Record<string, any>;

const pkg = lireJson("package.json");
const nls = lireJson("package.nls.json");
const nlsFr = lireJson("package.nls.fr.json");

/** Toutes les chaînes « %clé% » de package.json. */
function cles(v: unknown, trouvees = new Set<string>()): Set<string> {
  if (typeof v === "string") {
    const m = /^%(.+)%$/.exec(v);
    if (m) trouvees.add(m[1]);
  } else if (v && typeof v === "object") {
    for (const x of Object.values(v)) cles(x, trouvees);
  }
  return trouvees;
}

test("package.nls : mêmes clés en anglais et en français, toutes utilisées par package.json", () => {
  assert.deepEqual(Object.keys(nlsFr).sort(), Object.keys(nls).sort());
  const utilisees = cles(pkg);
  for (const c of utilisees) assert.ok(c in nls, `clé absente de package.nls.json : ${c}`);
  for (const c of Object.keys(nls)) assert.ok(utilisees.has(c), `clé jamais utilisée : ${c}`);
  for (const v of [...Object.values(nls), ...Object.values(nlsFr)]) assert.ok(typeof v === "string" && v.length > 0);
});

test("réglages : twinseat.accountLabels (application) et twinseat.account (resource), décrits par une clé nls", () => {
  const p = pkg.contributes.configuration.properties as Record<string, any>;
  const etiquettes = p["twinseat.accountLabels"];
  assert.equal(etiquettes.type, "object");
  assert.equal(etiquettes.scope, "application");
  assert.deepEqual(etiquettes.default, {});
  assert.match(etiquettes.description, /^%.+%$/);
  const compte = p["twinseat.account"];
  assert.equal(compte.type, "string");
  assert.equal(compte.scope, "resource");
  assert.equal(compte.default, "");
  assert.match(compte.description, /^%.+%$/);
  assert.match(pkg.contributes.configuration.title, /^%.+%$/);
});

test("commandes : chaque commande déclarée est enregistrée dans extension.ts, et réciproquement", () => {
  const source = lire("src/extension.ts");
  const enregistrees = new Set([...source.matchAll(/\bcmd\("(\w+)"/g)].map((m) => `claudeComptes.${m[1]}`));
  const declarees = new Set<string>((pkg.contributes.commands as { command: string }[]).map((c) => c.command));
  for (const c of declarees) assert.ok(enregistrees.has(c), `déclarée mais pas enregistrée : ${c}`);
  for (const c of enregistrees) assert.ok(declarees.has(c), `enregistrée mais pas déclarée : ${c}`);
  for (const c of ["claudeComptes.nommerCompte", "claudeComptes.epinglerProjet"]) assert.ok(declarees.has(c), c);
});

test("commandes de vérification et de diagnostic : déclarées avec un titre traduit, et le panneau a son bouton", () => {
  const titres = new Map((pkg.contributes.commands as { command: string; title: string }[]).map((c) => [c.command, c.title]));
  assert.equal(titres.get("claudeComptes.verifier"), "%command.verifier.title%");
  assert.equal(titres.get("claudeComptes.diagnostic"), "%command.diagnostic.title%");
  assert.equal(nls["command.verifier.title"], "Twinseat: Check and Repair Setup");
  assert.equal(nls["command.diagnostic.title"], "Twinseat: Copy Diagnostics");
  // elles restent dans la palette de commandes (pas masquées par un « when: false »)
  const masquees = (pkg.contributes.menus.commandPalette as { command: string; when: string }[]).filter((m) => m.when === "false").map((m) => m.command);
  assert.ok(!masquees.includes("claudeComptes.verifier") && !masquees.includes("claudeComptes.diagnostic"));
  // le bouton du panneau : action de la liste fermée, relayée vers la commande
  assert.match(lire("src/panneau.ts"), /case "verifier":\s+void vscode\.commands\.executeCommand\("claudeComptes\.verifier"\)/);
  assert.match(lire("src/panneau.ts"), /bouton\(tr\('web\.verifier'\), \{ action: 'verifier' \}, true\)/);
});

test("désinstallation : vscode:uninstall lance out/desinstallation.js, jsonc-parser est une dépendance livrée dans le .vsix", () => {
  assert.equal(pkg.scripts["vscode:uninstall"], "node ./out/desinstallation.js");
  assert.match(pkg.dependencies["jsonc-parser"], /^\^?3\.\d+\.\d+$/);
  assert.ok(!("jsonc-parser" in (pkg.devDependencies ?? {})));
  assert.ok(!/from "vscode"|require\("vscode"\)/.test(lire("src/desinstallation.ts")), "le crochet de désinstallation tourne sans l'API vscode");
  // .vscodeignore ne doit pas exclure tout node_modules : le crochet a besoin de jsonc-parser
  const ignores = lire(".vscodeignore").split("\n").map((l) => l.trim());
  assert.ok(!ignores.includes("node_modules/**") && !ignores.includes("node_modules"), "node_modules exclu du .vsix");
  assert.ok(!ignores.some((l) => /^node_modules\/jsonc-parser\/(\*\*|lib\/\*\*|lib\/umd(\/.*)?|package\.json)$/.test(l)), "jsonc-parser (umd) exclu du .vsix");
  assert.ok(!ignores.includes("out/**") && !ignores.includes("out/desinstallation.js"));
});

test("workflows GitHub : chaque action est épinglée sur un commit (40 caractères hexadécimaux) avec sa version en commentaire", () => {
  const dossier = path.join(RACINE, ".github", "workflows");
  const fichiers = fs.readdirSync(dossier).filter((f) => /\.ya?ml$/.test(f));
  assert.ok(fichiers.length >= 2, "test.yml et compat.yml");
  let actions = 0;
  for (const f of fichiers) {
    for (const [ligne, texte] of fs.readFileSync(path.join(dossier, f), "utf8").split("\n").entries()) {
      const m = /^\s*(?:-\s+)?uses:\s*(\S+)(.*)$/.exec(texte);
      if (!m) continue;
      actions++;
      assert.match(m[1], /^[\w.-]+\/[\w.-]+@[0-9a-f]{40}$/, `${f}:${ligne + 1} : action non épinglée sur un commit (${m[1]})`);
      assert.match(m[2], /^\s+#\s*v\d+\.\d+\.\d+\s*$/, `${f}:${ligne + 1} : la version exacte doit suivre en commentaire`);
    }
  }
  assert.ok(actions >= 4, `${actions} actions vérifiées`);
});

// Le seul test dont l'attente change avec le chantier « jusqu'à 10 comptes » (30/11/2026) : A et B restent les deux
// premiers, suivis de C à J. (Ailleurs, seuls des exemples de lettre inconnue « C » sont devenus « K ».)
test("emplacements : A et B en tête, identifiants internes inchangés, puis C à J", () => {
  const ids = (pkg.contributes.commands as { command: string }[]).map((c) => c.command);
  for (const id of ["claudeComptes.bulleA", "claudeComptes.bulleB", "claudeComptes.choisirCompte"]) assert.ok(ids.includes(id), id);
  assert.match(lire("src/chemins.ts"), /COMPTES: readonly Compte\[\] = \["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"\]/);
});

test("jusqu'à 10 comptes : réglage twinseat.hiddenAccounts (application, lettres C à J), commandes Ajouter et Masquer", () => {
  const p = pkg.contributes.configuration.properties as Record<string, any>;
  const masques = p["twinseat.hiddenAccounts"];
  assert.equal(masques.type, "array");
  assert.equal(masques.scope, "application");
  assert.deepEqual(masques.default, []);
  assert.equal(masques.uniqueItems, true);
  assert.deepEqual(masques.items.enum, ["C", "D", "E", "F", "G", "H", "I", "J"]);
  assert.match(masques.description, /^%.+%$/);
  const ids = (pkg.contributes.commands as { command: string }[]).map((c) => c.command);
  for (const id of ["claudeComptes.ajouterCompte", "claudeComptes.masquerCompte"]) assert.ok(ids.includes(id), id);
});

test("jusqu'à 10 comptes : twinseat.accountLabels accepte un nom pour chaque lettre de A à J, et rien d'autre", () => {
  const etiquettes = (pkg.contributes.configuration.properties as Record<string, any>)["twinseat.accountLabels"];
  assert.deepEqual(Object.keys(etiquettes.properties), ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"]);
  for (const v of Object.values(etiquettes.properties) as any[]) assert.deepEqual([v.type, v.minLength, v.maxLength], ["string", 1, 24]);
  assert.equal(etiquettes.additionalProperties, false);
});

test("jusqu'à 10 comptes : une pastille par lettre (commande, deux SVG, cachée de la palette, onglet et barres latérales)", () => {
  const commandes = pkg.contributes.commands as { command: string; title: string; icon?: { light: string; dark: string } }[];
  const menus = pkg.contributes.menus as Record<string, { command: string; when: string }[]>;
  const cles = new Set(Object.keys(nls));
  for (const c of ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"]) {
    const id = `claudeComptes.bulle${c}`;
    const cmd = commandes.find((x) => x.command === id);
    assert.ok(cmd?.icon, `${id} déclarée avec une icône`);
    assert.ok(cles.has(`command.bulle${c}.title`) && cmd.title === `%command.bulle${c}.title%`, `${id} : titre traduit`);
    for (const f of [cmd.icon.light, cmd.icon.dark]) {
      assert.equal(f, `resources/bulle-${c}-${f.endsWith("-light.svg") ? "light" : "dark"}.svg`);
      assert.match(lire(f), new RegExp(`>${c}</text></svg>\\s*$`), `${f} affiche la lettre ${c}`);
    }
    assert.ok(menus.commandPalette.some((m) => m.command === id && m.when === "false"), `${id} hors de la palette`);
    assert.ok(menus["editor/title"].some((m) => m.command === id && m.when.endsWith(`claudeComptes.ongletCompte == '${c}'`)), `${id} sur l'onglet`);
    for (const vue of ["claudeVSCodeSidebarSecondary", "claudeVSCodeSidebar"]) {
      assert.ok(
        menus["view/title"].some((m) => m.command === id && m.when === `view == ${vue} && claudeComptes.compteFenetre == '${c}'`),
        `${id} dans ${vue}`,
      );
    }
  }
});
