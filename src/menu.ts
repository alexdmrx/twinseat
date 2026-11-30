// Le menu « compte de cette fenêtre », composé sans vscode. L'ordre est celui des lettres (A→J), seul le
// compte actuel est mis en avant, et les quotas ne sont qu'une ligne d'information : jamais un classement,
// jamais une présélection (pré-mortem du 30/11/2026, G2 : Twinseat ne pousse pas vers le compte qui a du quota).
import { Compte } from "./chemins";
import { Etiquettes, titreCompte } from "./etiquettes";
import { libelleQuotaDate } from "./format";
import { Quotas } from "./quotas";
import { texteSurOptionnel } from "./texteSur";

export interface ElementMenu {
  compte: Compte;
  label: string;
  description?: string;
  detail: string;
  /** Le compte actuel de la fenêtre : le seul élément mis en avant à l'ouverture du menu. */
  actif: boolean;
}

export function elementsMenu(
  comptes: readonly Compte[],
  courant: Compte,
  etiquettes: Etiquettes,
  email: (c: Compte) => string | undefined,
  quotas: (c: Compte) => Quotas | undefined,
  maintenant = Date.now(),
): ElementMenu[] {
  return comptes.map((c) => ({
    compte: c,
    label: `${c === courant ? "$(check) " : ""}${titreCompte(c, etiquettes)}`,
    description: texteSurOptionnel(email(c), 100),
    detail: libelleQuotaDate(quotas(c), maintenant),
    actif: c === courant,
  }));
}
