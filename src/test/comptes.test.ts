// Jusqu'à 10 comptes : les lettres A à J. A et B existent toujours ; C à J seulement si leur dossier existe.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { COMPTES, comptesInstalles, estCompte } from "../chemins";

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

test("comptesInstalles : un fichier, un lien ou une lettre hors liste ne fait pas un compte", () => {
  const home = maison("A", "B", "K");
  const racine = path.join(home, ".claude", "comptes");
  fs.writeFileSync(path.join(racine, "D"), "pas un dossier");
  fs.mkdirSync(path.join(home, "ailleurs"));
  fs.symlinkSync(path.join(home, "ailleurs"), path.join(racine, "E"));
  assert.deepEqual(comptesInstalles(home), ["A", "B"]);
});
