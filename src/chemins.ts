// Chemins de la base commune et des comptes. Aucun import de vscode :
// ce module est testable avec node seul.
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

/** Jusqu'à 10 comptes : A et B (toujours là), puis C à J, créés à la demande. */
export type Compte = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H" | "I" | "J";
export const COMPTES: readonly Compte[] = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];

/** A et B : toujours là, jamais masqués. C à J : ajoutés à la demande. */
export function estFixe(c: Compte): boolean {
  return c === "A" || c === "B";
}

export function estCompte(v: unknown): v is Compte {
  return typeof v === "string" && (COMPTES as readonly string[]).includes(v);
}

/**
 * Les comptes de cette machine : A et B toujours (comme avant), puis chaque lettre de C à J dont le
 * dossier existe — un dossier, ou un lien vers un dossier, comme le lanceur l'accepte (`[ -d ]`).
 * Dans l'ordre des lettres.
 */
export function comptesInstalles(home = os.homedir()): Compte[] {
  return COMPTES.filter((c) => {
    if (estFixe(c)) return true;
    try {
      return fs.statSync(dossierCompte(c, home)).isDirectory();
    } catch {
      return false;
    }
  });
}

export function autreCompte(c: Compte): Compte {
  return c === "A" ? "B" : "A";
}

/** Libre = rien du tout à cet endroit (ni dossier, ni fichier, ni lien). */
function libre(chemin: string): boolean {
  try {
    fs.lstatSync(chemin);
    return false;
  } catch {
    return true;
  }
}

/** La prochaine lettre libre de C à J, pour « Ajouter un compte » ; undefined quand les dix existent. */
export function prochainCompte(home = os.homedir()): Compte | undefined {
  return COMPTES.find((c) => !estFixe(c) && libre(dossierCompte(c, home)));
}

/** Réglage `twinseat.hiddenAccounts` lu sans confiance : C à J seulement, sans doublon, dans l'ordre. */
export function masquesValides(brut: unknown): Compte[] {
  if (!Array.isArray(brut)) return [];
  return COMPTES.filter((c) => !estFixe(c) && brut.includes(c));
}

/**
 * Les comptes montrés (panneau, menus, barre d'état, relevés) : installés et non masqués.
 * Un compte masqué reste installé : ses conversations et ses projets continuent de s'ouvrir sur lui.
 */
export function comptesVisibles(masques: readonly Compte[], home = os.homedir()): Compte[] {
  return comptesInstalles(home).filter((c) => estFixe(c) || !masques.includes(c));
}

/** Base commune = le ~/.claude actuel (rien n'est déplacé). */
export function base(home = os.homedir()): string {
  return path.join(home, ".claude");
}

export function racineComptes(home = os.homedir()): string {
  return path.join(base(home), "comptes");
}

/**
 * Dossier de configuration d'un compte. La chaîne doit être EXACTEMENT celle
 * du lanceur ("$HOME/.claude/comptes/A", sans barre finale) : sur macOS, Claude Code
 * range la connexion dans le trousseau sous une empreinte de cette chaîne.
 */
export function dossierCompte(c: Compte, home = os.homedir()): string {
  return `${home}/.claude/comptes/${c}`;
}

export const sousDossier = {
  registre: (home?: string) => path.join(racineComptes(home), "registre"),
  projets: (home?: string) => path.join(racineComptes(home), "projets"),
  quotas: (home?: string) => path.join(racineComptes(home), "quotas"),
  bin: (home?: string) => path.join(racineComptes(home), "bin"),
};

export function cheminLanceur(home = os.homedir()): string {
  return path.join(sousDossier.bin(home), "lanceur");
}

/**
 * Nom de fichier du projet tel que le lanceur le calcule :
 * `printf '%s' "$PWD" | tr -c 'A-Za-z0-9' '-'` — octet par octet (UTF-8).
 */
export function cleProjetLanceur(dossier: string): string {
  const octets = Buffer.from(dossier, "utf8");
  let s = "";
  for (const o of octets) {
    const alnum = (o >= 48 && o <= 57) || (o >= 65 && o <= 90) || (o >= 97 && o <= 122);
    s += alnum ? String.fromCharCode(o) : "-";
  }
  return s;
}

/** Dossier d'historique de Claude Code pour un projet (projects/<nom>). */
export function cleProjetClaude(dossier: string): string {
  return dossier.replace(/[^a-zA-Z0-9]/g, "-");
}

/** Un numéro de conversation, rien d'autre (jamais un chemin). */
export function estNumeroConversation(id: unknown): id is string {
  return typeof id === "string" && /^[0-9a-fA-F-]{8,64}$/.test(id);
}
