// Jusqu'à 10 comptes : les lettres A à J. A et B existent toujours ; C à J seulement si leur dossier existe.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { COMPTES, comptesInstalles, comptesVisibles, dossierCompte, estCompte, masquesValides, prochainCompte } from "../chemins";
import { DOSSIERS_PARTAGES, FICHIERS_PARTAGES, installer, installerCompte } from "../installation";

const LANCEUR = path.resolve(__dirname, "../../resources/lanceur.sh");

const maisons: string[] = [];
after(() => maisons.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

function maison(...dossiers: string[]): string {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "comptes-test-"));
  maisons.push(home);
  for (const d of dossiers) fs.mkdirSync(path.join(home, ".claude", "comptes", d), { recursive: true });
  return home;
}

test("COMPTES : les dix lettres A à J, dans l'ordre, A et B en tête", () => {
  assert.deepEqual([...COMPTES], ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"]);
});

test("estCompte : une lettre majuscule de A à J, rien d'autre", () => {
  for (const c of COMPTES) assert.ok(estCompte(c), c);
  for (const faux of ["K", "Z", "a", "c", "", "AB", "..", "A/", " A", "A\n", undefined, null, 1, {}]) {
    assert.ok(!estCompte(faux), JSON.stringify(faux));
  }
});

test("comptesInstalles : A et B toujours, même sans dossier (comme avant)", () => {
  assert.deepEqual(comptesInstalles(maison()), ["A", "B"]);
  assert.deepEqual(comptesInstalles(maison("A", "B")), ["A", "B"]);
});

test("comptesInstalles : C à J seulement si leur dossier existe, dans l'ordre des lettres", () => {
  const home = maison("A", "B", "J", "C");
  assert.deepEqual(comptesInstalles(home), ["A", "B", "C", "J"]);
});

test("comptesInstalles : un fichier, un lien cassé ou une lettre hors liste ne fait pas un compte", () => {
  const home = maison("A", "B", "K");
  const racine = path.join(home, ".claude", "comptes");
  fs.writeFileSync(path.join(racine, "D"), "pas un dossier");
  fs.symlinkSync(path.join(home, "nulle-part"), path.join(racine, "F"));
  assert.deepEqual(comptesInstalles(home), ["A", "B"]);
});

// Vérification exécutée D7 : le lanceur accepte un dossier de compte en lien (gestionnaire de dotfiles), l'extension aussi.
test("comptesInstalles : un lien vers un vrai dossier compte, comme pour le lanceur ([ -d ])", () => {
  const home = maison("A", "B");
  fs.mkdirSync(path.join(home, "ailleurs"));
  fs.symlinkSync(path.join(home, "ailleurs"), path.join(home, ".claude", "comptes", "E"));
  assert.deepEqual(comptesInstalles(home), ["A", "B", "E"]);
});

// --- Ajouter et masquer (T4) ---

test("activation (installer) sur une maison neuve : seuls A et B sont créés", () => {
  const home = maison();
  installer(LANCEUR, home);
  const presents = fs.readdirSync(path.join(home, ".claude", "comptes")).filter((n) => /^[A-Z]$/.test(n)).sort();
  assert.deepEqual(presents, ["A", "B"]);
});

test("installerCompte : crée C avec ses liens partagés et une fiche sans identité ; un 2e passage ne crée rien", () => {
  const home = maison();
  fs.writeFileSync(path.join(home, ".claude.json"), JSON.stringify({ oauthAccount: { emailAddress: "x@example.com" }, mcpServers: { m: {} } }));
  installer(LANCEUR, home);
  const r = installerCompte("C", home);
  const dc = dossierCompte("C", home);
  for (const nom of [...FICHIERS_PARTAGES, ...DOSSIERS_PARTAGES]) {
    assert.equal(fs.readlinkSync(path.join(dc, nom)), path.join(home, ".claude", nom), nom);
  }
  const fiche = JSON.parse(fs.readFileSync(path.join(dc, ".claude.json"), "utf8"));
  assert.ok(!("oauthAccount" in fiche), "jamais l'identité d'un autre compte");
  assert.deepEqual(fiche.mcpServers, { m: {} });
  assert.equal(fs.statSync(path.join(dc, ".claude.json")).mode & 0o777, 0o600);
  assert.deepEqual(r.conflits, []);
  assert.ok(comptesInstalles(home).includes("C"));
  assert.deepEqual(installerCompte("C", home).crees, []);
});

test("prochainCompte : la première lettre libre de C à J ; rien quand les dix existent", () => {
  const home = maison("A", "B");
  assert.equal(prochainCompte(home), "C");
  fs.mkdirSync(path.join(home, ".claude", "comptes", "C"));
  fs.mkdirSync(path.join(home, ".claude", "comptes", "D"));
  assert.equal(prochainCompte(home), "E");
  // Quelque chose occupe déjà E (un fichier) : la lettre n'est pas libre.
  fs.writeFileSync(path.join(home, ".claude", "comptes", "E"), "");
  assert.equal(prochainCompte(home), "F");
  for (const c of ["F", "G", "H", "I", "J"]) fs.mkdirSync(path.join(home, ".claude", "comptes", c));
  assert.equal(prochainCompte(home), undefined);
});

test("masquesValides : C à J seulement, sans doublon, dans l'ordre ; A et B ne se masquent jamais", () => {
  assert.deepEqual(masquesValides(["J", "C", "J", "A", "B", "K", "c", 1, null]), ["C", "J"]);
  for (const v of [undefined, null, "C", 42, {}, { 0: "C" }]) assert.deepEqual(masquesValides(v), []);
});

test("comptesVisibles : installés moins masqués ; un compte masqué reste installé (ses conversations se rouvrent sur lui)", () => {
  const home = maison("A", "B", "C", "D");
  assert.deepEqual(comptesVisibles(["C"], home), ["A", "B", "D"]);
  assert.deepEqual(comptesVisibles(["A", "B"] as never, home), ["A", "B", "C", "D"], "A et B restent visibles");
  assert.ok(comptesInstalles(home).includes("C"));
});
