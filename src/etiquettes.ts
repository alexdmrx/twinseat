// Noms d'affichage des comptes (« work », « personal »…). Sans vscode : testable avec node seul.
//
// Un nom n'est qu'une ÉTIQUETTE posée sur un emplacement (« A » à « J ») : le lanceur,
// le registre, les chemins et les variables d'environnement ne voient jamais
// que la lettre. Un nom invalide ou absent retombe sur la lettre, sans erreur.
import { Compte, COMPTES } from "./chemins";
import { t } from "./textes";
import { texteSur } from "./texteSur";

/** Étiquettes valides seulement : un compte sans nom choisi n'a pas d'entrée. */
export type Etiquettes = Partial<Record<Compte, string>>;

export const LONGUEUR_MAX = 24;

export type ErreurEtiquette = "vide" | "longueur" | "caracteres" | "doublon";
export type Validation = { ok: true; etiquette: string } | { ok: false; erreur: ErreurEtiquette };

/** Lettres (et leurs accents combinants), chiffres, espace, « _ », « . », « - ». */
const CARACTERES_PERMIS = /^[\p{L}\p{M}\p{Nd} _.-]+$/u;

/** Forme de comparaison : accents composés, sans espaces autour. */
const nettoyer = (s: string): string => s.normalize("NFC").trim();

/** Même nom, sans tenir compte de la casse. */
function memeNom(a: string, b: string): boolean {
  return nettoyer(a).toLowerCase() === nettoyer(b).toLowerCase();
}

/**
 * Valide le nom proposé pour `compte`. `autres` = les noms déjà choisis pour les autres comptes
 * (un seul nom, ou une liste). Refus : vide, caractères interdits, plus de 24 caractères,
 * même nom (sans la casse) qu'un autre compte, ou que la lettre d'un autre compte (A à J).
 */
export function validerEtiquette(brut: unknown, compte: Compte, autres?: string | readonly string[]): Validation {
  if (typeof brut !== "string") return { ok: false, erreur: "vide" };
  const nom = nettoyer(brut);
  if (!nom) return { ok: false, erreur: "vide" };
  if (!CARACTERES_PERMIS.test(nom)) return { ok: false, erreur: "caracteres" };
  if ([...nom].length > LONGUEUR_MAX) return { ok: false, erreur: "longueur" };
  const noms = autres === undefined ? [] : typeof autres === "string" ? [autres] : autres;
  if (COMPTES.some((l) => l !== compte && memeNom(nom, l)) || noms.some((n) => memeNom(nom, n))) {
    return { ok: false, erreur: "doublon" };
  }
  return { ok: true, etiquette: nom };
}

/**
 * Les étiquettes du réglage `twinseat.accountLabels`, sans rien de douteux :
 * tout ce qui n'est pas un objet donne {} ; un nom invalide est retiré ; si deux comptes
 * portent le même nom, le premier dans l'ordre des lettres le garde, l'autre retombe sur sa lettre.
 */
export function etiquettesValides(brut: unknown): Etiquettes {
  const resultat: Etiquettes = {};
  if (!brut || typeof brut !== "object" || Array.isArray(brut)) return resultat;
  for (const c of COMPTES) {
    const v = Object.prototype.hasOwnProperty.call(brut, c) ? (brut as Record<string, unknown>)[c] : undefined;
    const r = validerEtiquette(v, c, Object.values(resultat) as string[]);
    if (r.ok) resultat[c] = r.etiquette;
  }
  return resultat;
}

/**
 * Ce que l'on écrit dans une phrase ou sur un bouton : le nom, sinon la lettre. Les noms sont déjà
 * validés (lettres, chiffres, espace, « _ », « . », « - »), et passent quand même par `texteSur` :
 * ce texte entre dans des notifications, où VS Code rend `[x](command:…)` cliquable.
 */
export function libelle(c: Compte, etiquettes: Etiquettes): string {
  const nom = etiquettes[c];
  return nom === undefined ? c : texteSur(nom, LONGUEUR_MAX) || c;
}

/** Titre d'un compte (carte, menu) : le nom, sinon « Account A » / « Compte A ». */
export function titreCompte(c: Compte, etiquettes: Etiquettes): string {
  const nom = etiquettes[c];
  return (nom === undefined ? "" : texteSur(nom, LONGUEUR_MAX)) || t("compte.nom", { compte: c });
}

/**
 * L'emplacement désigné par un nom (réglage du projet, par exemple) : une étiquette
 * (sans tenir compte de la casse) ou la lettre A / B. Rien si personne ne porte ce nom.
 */
export function compteDepuisNom(valeur: unknown, etiquettes: Etiquettes): Compte | undefined {
  if (typeof valeur !== "string") return undefined;
  const nom = nettoyer(valeur);
  if (!nom) return undefined;
  return COMPTES.find((c) => memeNom(nom, c) || (etiquettes[c] !== undefined && memeNom(nom, etiquettes[c] as string)));
}

/** Message d'erreur de saisie, dans la langue de VS Code. */
export function messageErreur(erreur: ErreurEtiquette): string {
  return t(`etiquette.erreur.${erreur}` as const);
}
