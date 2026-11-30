// Relevés des quotas à 10 comptes (pré-mortem G4) : jamais deux relevés en même temps, et les comptes
// inactifs relevés au plus une fois par heure (pré-mortem G2 : pas de sondage continu des comptes inactifs).
import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { COMPTES, Compte, sousDossier } from "../chemins";
import { CINQ_MIN, comptesARelever, derniersQuotas, prendreVerrou, Quotas, releverComptes, rendreVerrou, renouvelerVerrou, UNE_HEURE } from "../quotas";

const maisons: string[] = [];
after(() => maisons.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

function maison(): string {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "quotas-test-"));
  maisons.push(home);
  fs.mkdirSync(sousDossier.quotas(home), { recursive: true });
  return home;
}
const verrou = (home: string) => path.join(sousDossier.quotas(home), ".verrou");
const vieillir = (f: string, ms: number) => {
  const t = (Date.now() - ms) / 1000;
  fs.utimesSync(f, t, t);
};

test("verrou renouvelé : après 80 s de relevé, une autre fenêtre ne le prend toujours pas", () => {
  const home = maison();
  assert.ok(prendreVerrou(home));
  vieillir(verrou(home), 80_000);
  renouvelerVerrou(home);
  vieillir(verrou(home), 20_000); // 100 s depuis le début du relevé, 20 s depuis le dernier renouvellement
  assert.equal(prendreVerrou(home), false, "la fenêtre voisine attend");
  rendreVerrou(home);
  assert.ok(!fs.existsSync(verrou(home)));
});

test("verrou non renouvelé depuis plus de 90 s : abandonné, une autre fenêtre le reprend (comme avant)", () => {
  const home = maison();
  assert.ok(prendreVerrou(home));
  vieillir(verrou(home), 100_000);
  assert.equal(prendreVerrou(home), true);
  rendreVerrou(home);
});

test("renouvelerVerrou ne touche jamais le verrou d'une autre fenêtre", () => {
  const home = maison();
  fs.writeFileSync(verrou(home), "999999");
  vieillir(verrou(home), 50_000);
  const avant = fs.statSync(verrou(home)).mtimeMs;
  renouvelerVerrou(home);
  assert.equal(fs.statSync(verrou(home)).mtimeMs, avant);
});

test("releverComptes : 10 comptes, une sonde par compte, le verrou renouvelé juste avant chacune", async () => {
  const journal: string[] = [];
  const res = await releverComptes(
    COMPTES,
    async (c) => {
      journal.push(`sonde ${c}`);
      return { compte: c, majLe: 0, source: "direct" };
    },
    () => journal.push("verrou"),
  );
  assert.deepEqual(journal, COMPTES.flatMap((c) => ["verrou", `sonde ${c}`]));
  assert.deepEqual(res.map((q) => q.compte), [...COMPTES]);
});

// Vérification exécutée D11 : une date de relevé absente, illisible ou dans le futur ne fige jamais un compte.
test("comptesARelever : relevé daté du futur ou sans date valide → à relever ; échec daté du futur → on réessaie", () => {
  const maintenant = 10_000_000_000;
  for (const majLe of [maintenant + 60_000, maintenant + 365 * 24 * 3600_000, NaN, Infinity, undefined as unknown as number, "x" as unknown as number]) {
    const derniers = (c: Compte): Quotas => ({ compte: c, majLe, source: "direct", cinqHeures: { pct: 1 } });
    assert.deepEqual(comptesARelever({ comptes: ["C"], enUsage: new Set(), derniers, dernierEchec: {}, maintenant }), ["C"], String(majLe));
  }
  const sans = () => undefined;
  for (const echec of [maintenant + 3600_000, NaN]) {
    assert.deepEqual(comptesARelever({ comptes: ["C"], enUsage: new Set(), derniers: sans, dernierEchec: { C: echec }, maintenant }), ["C"], String(echec));
  }
});

test("derniersQuotas : un fichier de quotas sans date valide est ignoré (jamais de chiffre sans heure)", () => {
  const home = maison();
  fs.writeFileSync(path.join(sousDossier.quotas(home), "C.json"), JSON.stringify({ compte: "C", source: "direct", cinqHeures: { pct: 5 } }));
  assert.equal(derniersQuotas("C", home), undefined);
});

test("comptesARelever : en usage toutes les 5 min, inactif toutes les heures, « Actualiser » : tous", () => {
  const maintenant = 10_000_000_000;
  const age: Partial<Record<Compte, number>> = { A: 6 * 60_000, B: 6 * 60_000, C: 61 * 60_000, E: 2 * 60_000 };
  const derniers = (c: Compte): Quotas | undefined =>
    age[c] === undefined ? undefined : { compte: c, majLe: maintenant - (age[c] as number), source: "direct", cinqHeures: { pct: 1 } };
  const p = {
    comptes: ["A", "B", "C", "D", "E", "F", "G"] as Compte[],
    enUsage: new Set<Compte>(["A", "E", "F"]),
    derniers,
    // F (en usage) a échoué il y a 3 min, G (inactif) il y a 30 min : on attend la cadence avant de réessayer.
    dernierEchec: { F: maintenant - 3 * 60_000, G: maintenant - 30 * 60_000 },
    maintenant,
  };
  // A : en usage, 6 min → à relever. B : inactif, 6 min → non. C : inactif, 61 min → oui. D : jamais relevé → oui.
  // E : en usage, 2 min → non. F, G : échec trop récent → non.
  assert.deepEqual(comptesARelever(p), ["A", "C", "D"]);
  assert.deepEqual(comptesARelever({ ...p, force: true }), p.comptes);
  assert.equal(CINQ_MIN, 5 * 60_000);
  assert.equal(UNE_HEURE, 60 * 60_000);
});
