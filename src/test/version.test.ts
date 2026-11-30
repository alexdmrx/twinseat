// La version du projet : cinq nombres dans le fichier VERSION, à la racine (règle d'Alexis du 20/11/2026).
import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { versionTwinseat } from "../version";

// Ce fichier compile dans out/test/ : la racine du projet est deux dossiers plus haut.
const RACINE = path.resolve(__dirname, "../..");
const dossiers: string[] = [];
after(() => dossiers.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

function avec(contenu: string | undefined): string {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "version-test-"));
  dossiers.push(d);
  if (contenu !== undefined) fs.writeFileSync(path.join(d, "VERSION"), contenu);
  return d;
}

test("VERSION du dépôt : cinq nombres, lus tels quels par l'extension", () => {
  const brut = fs.readFileSync(path.join(RACINE, "VERSION"), "utf8").trim();
  assert.match(brut, /^\d+(\.\d+){4}$/);
  assert.equal(versionTwinseat(RACINE), brut);
});

test("par défaut, la version se lit à la racine de l'extension (un dossier au-dessus de out/)", () => {
  assert.equal(versionTwinseat(), fs.readFileSync(path.join(RACINE, "VERSION"), "utf8").trim());
});

test("VERSION absent ou mal formé : pas de version plutôt qu'une version fausse", () => {
  assert.equal(versionTwinseat(avec(undefined)), undefined);
  for (const faux of ["", "1.0.0", "1.0.0.0", "1.0.0.0.3.1", "v1.0.0.0.3", "1.0.0.0.x", "<b>1.0.0.0.3</b>"]) {
    assert.equal(versionTwinseat(avec(faux)), undefined, JSON.stringify(faux));
  }
  assert.equal(versionTwinseat(avec("1.0.0.0.3\n")), "1.0.0.0.3");
});

test(".vscodeignore n'exclut pas VERSION : le fichier part dans le .vsix", () => {
  const regles = fs.readFileSync(path.join(RACINE, ".vscodeignore"), "utf8").split("\n").map((l) => l.trim());
  assert.ok(!regles.some((r) => r === "VERSION" || r === "*" || r === "**"), regles.join(" | "));
});
