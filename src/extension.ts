import * as fs from "node:fs";
import * as os from "node:os";
import * as vscode from "vscode";
import { proposerAlias } from "./alias";
import { alerteContexte, alerteQuota, Alerte } from "./alertes";
import {
  cheminLanceur, Compte, COMPTES, autreCompte, comptesInstalles, dossierCompte, estCompte, estFixe, estNumeroConversation, prochainCompte, sousDossier,
} from "./chemins";
import { ResolutionCompte, texteOrigine } from "./compteProjet";
import { ID_EXTENSION_CLAUDE, trouverBinaireClaude } from "./diagnostic";
import { libelle, messageErreur, titreCompte, validerEtiquette } from "./etiquettes";
import { libelleQuotaDate } from "./format";
import { elementsMenu } from "./menu";
import { infosCompte, installer, installerCompte } from "./installation";
import { journal, ouvrirJournal } from "./journal";
import { demarrerOnglets } from "./onglets";
import { Panneau } from "./panneau";
import { pageNonSupportee, plateformeSupportee } from "./plateforme";
import {
  auSeuil, comptesARelever, demanderQuotas, derniersQuotas, enregistrerQuotas, prendreVerrou, releverComptes, rendreVerrou, renouvelerVerrou,
} from "./quotas";
import { copierDiagnostic, verifierEtReparer } from "./verification";
import { conversationsVivantes, ecrireCompte, lireCompte, nettoyerRegistre, titreConversation, trouverHistorique } from "./registre";
import { commandesRelaisPresentes, estNomNote, jetonsContexte, lireFin, marquerAlerteContexte, nettoyerAlertesContexte, SEUIL_CONTEXTE } from "./relais";
import {
  comptesMasques, comptesMontres, dossierPrincipal, ecrireEtiquette, ecrireMasques, ecrireReglageProjet, etiquettesActuelles,
  REGLAGE_COMPTE, REGLAGE_ETIQUETTES, REGLAGE_MASQUES,
} from "./reglages";
import { definirLangue, langue, t, tSur } from "./textes";
import { texteSurOptionnel } from "./texteSur";
import {
  compteFenetre, compteInitial, definirCompte, demanderCompte, etatLanceur, initFenetre,
  majActivation, oublierFenetre, quandCompteChange, REGLAGE_LANCEUR, resolutionInitiale, resolutionProjet,
} from "./fenetre";

function binaireClaude(): string | undefined {
  return trouverBinaireClaude(vscode.extensions.getExtension(ID_EXTENSION_CLAUDE)?.extensionPath, os.homedir());
}

const entreGuillemets = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;
// Le lanceur s'active quand A et B sont connectés, comme avant ; C à J n'y changent rien.
const deuxConnectes = () => COMPTES.filter(estFixe).every((c) => infosCompte(c).connecte);
/** Une lettre reçue d'ailleurs (panneau, autre commande) ne vaut que pour un compte installé sur cette machine. */
const installe = (v: unknown): v is Compte => estCompte(v) && comptesInstalles().includes(v);

/**
 * Plateforme non prise en charge (Windows…) : un seul message, le même texte dans le panneau,
 * et des commandes qui répètent ce message au lieu d'échouer en « commande introuvable ».
 * Rien d'autre : ni installation, ni réglage, ni variable d'environnement, ni minuteur.
 */
function activerSansPriseEnCharge(context: vscode.ExtensionContext): void {
  const message = (): void => {
    void vscode.window.showInformationMessage(t("plateforme.nonSupportee"));
  };
  message();
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(Panneau.id, {
      resolveWebviewView(vue) {
        vue.webview.options = { enableScripts: false };
        vue.webview.html = pageNonSupportee(t("plateforme.nonSupportee"), langue());
      },
    }),
  );
  const declarees = (context.extension.packageJSON?.contributes?.commands ?? []) as { command: string }[];
  for (const { command } of declarees) context.subscriptions.push(vscode.commands.registerCommand(command, message));
}

export function activate(context: vscode.ExtensionContext): void {
  // Avant tout texte visible : la langue de VS Code choisit l'anglais ou le français.
  definirLangue(vscode.env.language);
  // macOS et Linux seulement : ailleurs, avant tout le reste, l'extension ne fait rien.
  if (!plateformeSupportee()) {
    activerSansPriseEnCharge(context);
    return;
  }
  // Synchrone, avant tout le reste : les onglets Claude restaurés démarrent tôt.
  process.env.CLAUDE_COMPTE_FENETRE = compteInitial();

  context.subscriptions.push(ouvrirJournal());
  initFenetre(context);

  try {
    const r = installer(context.asAbsolutePath("resources/lanceur.sh"));
    journal(`installation : ${r.crees.length} créé(s), ${r.conflits.length} conflit(s)`);
    for (const c of r.conflits) journal(`conflit : ${c}`);
  } catch (e) {
    journal(`installation impossible : ${(e as Error).message}`);
  }
  const gs = context.globalState;

  // Nettoyage du registre : une fois par jour, bien après le démarrage.
  const nettoyage = setTimeout(() => {
    const jour = new Date().toISOString().slice(0, 10);
    if (gs.get<string>("registre-nettoye") === jour) return;
    void gs.update("registre-nettoye", jour);
    try {
      const n = nettoyerRegistre();
      if (n) journal(`registre : ${n} entrée(s) retirée(s)`);
      const m = nettoyerAlertesContexte();
      if (m) journal(`alertes de contexte : ${m} marqueur(s) retiré(s)`);
    } catch (e) {
      journal(`nettoyage du registre : ${(e as Error).message}`);
    }
  }, 120_000);
  context.subscriptions.push({ dispose: () => clearTimeout(nettoyage) });

  // --- Barre d'état ---------------------------------------------------------
  const barre = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  barre.command = "claudeComptes.choisirCompte";
  context.subscriptions.push(barre);
  const majBarre = () => {
    if (etatLanceur() !== "actif") return barre.hide();
    const e = etiquettesActuelles();
    barre.text = tSur("barre.texte", { compte: libelle(compteFenetre(), e) });
    barre.tooltip = [
      ...comptesMontres().map((c) => `${titreCompte(c, e)} — ${libelleQuotaDate(derniersQuotas(c))}`),
      texteOrigine(resolutionProjet(), compteFenetre(), e),
      t("barre.infobulle"),
    ].join("\n");
    barre.show();
  };

  // --- Panneau --------------------------------------------------------------
  const panneau = new Panneau({
    compteFenetre,
    etatLanceur,
    quandCompteChange,
    dossierProjet: () => vscode.workspace.workspaceFolders?.[0]?.uri.fsPath,
    etiquettes: etiquettesActuelles,
    comptes: comptesMontres,
    peutAjouter: () => Boolean(prochainCompte()) || comptesMasques().length > 0,
  });
  context.subscriptions.push(vscode.window.registerWebviewViewProvider(Panneau.id, panneau));

  demarrerOnglets(context, compteFenetre, quandCompteChange);

  // --- Activation du lanceur ------------------------------------------------
  const activerLanceur = async (manuel: boolean): Promise<void> => {
    const reglage = vscode.workspace.getConfiguration();
    const present = reglage.inspect<string>(REGLAGE_LANCEUR)?.globalValue;
    if (present && present !== cheminLanceur()) {
      if (gs.get<string>("avertissement-lanceur") !== present || manuel) {
        void gs.update("avertissement-lanceur", present);
        void vscode.window.showWarningMessage(t("lanceur.autre"));
      }
      return;
    }
    if (present === cheminLanceur()) return;
    if (!deuxConnectes()) {
      if (manuel) void vscode.window.showInformationMessage(t("activer.connecterDabord"));
      return;
    }
    try {
      await reglage.update(REGLAGE_LANCEUR, cheminLanceur(), vscode.ConfigurationTarget.Global);
      await gs.update("desactive", false);
      journal("lanceur activé");
      void vscode.window.showInformationMessage(t("activer.ok"));
    } catch (e) {
      journal(`réglage du lanceur impossible : ${(e as Error).message}`);
      void vscode.window.showWarningMessage(t("activer.echec"));
    }
  };

  // --- Quotas et alerte -----------------------------------------------------
  let releveEnCours = false;
  const dernierEchec = Object.fromEntries(COMPTES.map((c) => [c, 0])) as Record<Compte, number>;
  const alertes = new Set<string>();

  const copierRelais = async (): Promise<void> => {
    await vscode.env.clipboard.writeText("/relais");
    void vscode.window.showInformationMessage(t("relais.copie"));
  };
  // Montre une alerte composée par alertes.ts et agit sur le bouton choisi.
  const montrerAlerte = (a: Alerte, basculer?: () => void): void => {
    void vscode.window.showWarningMessage(a.message, ...a.boutons.map((b) => b.texte)).then((choix) => {
      const action = a.boutons.find((b) => b.texte === choix)?.action;
      if (action === "basculer") basculer?.();
      else if (action === "choisir") void demanderCompte();
      else if (action === "copierRelais") void copierRelais();
      else if (action === "voir") void vscode.commands.executeCommand("claudeComptes.panneau.focus");
    });
  };

  const verifierAlerte = () => {
    if (etatLanceur() !== "actif") return;
    const c = compteFenetre();
    const q = derniersQuotas(c);
    const s = auSeuil(q);
    if (!s) return;
    const cle = `${c}|${s.limite}|${s.reset ?? ""}`;
    if (alertes.has(cle)) return;
    alertes.add(cle);
    const autre = autreCompte(c);
    montrerAlerte(
      alerteQuota({
        compte: c, pct: s.pct, limite: s.limite, reset: s.reset, etiquettes: etiquettesActuelles(), relais: commandesRelaisPresentes(), comptes: comptesMontres(),
      }),
      () => definirCompte(autre, { initial: false }),
    );
  };

  const relever = async (force: boolean): Promise<void> => {
    if (releveEnCours) return;
    // Les comptes affichés, plus celui de la fenêtre même s'il est masqué (son alerte de quota en dépend).
    const montres = comptesMontres();
    const fenetreActuelle = compteFenetre();
    const connectes = (montres.includes(fenetreActuelle) ? montres : [...montres, fenetreActuelle]).filter((c) => infosCompte(c).connecte);
    if (!connectes.length) return;
    const base = { comptes: connectes, derniers: derniersQuotas, dernierEchec, maintenant: Date.now(), force };
    // Rien de périmé même à 5 min : inutile de lister les processus.
    if (!comptesARelever({ ...base, enUsage: new Set(connectes) }).length) return;
    // En usage : le compte de cette fenêtre et celui de chaque conversation ouverte (toutes fenêtres).
    const enUsage = new Set<Compte>([fenetreActuelle]);
    try {
      for (const id of (await conversationsVivantes()).keys()) {
        const c = lireCompte(id);
        if (c) enUsage.add(c);
      }
    } catch (e) {
      journal(`quotas : conversations ouvertes illisibles (${(e as Error).message})`);
    }
    const comptes = comptesARelever({ ...base, enUsage });
    if (!comptes.length) return;
    const binaire = binaireClaude();
    if (!binaire) {
      journal("quotas : binaire de Claude introuvable");
      if (force) void vscode.window.showWarningMessage(t("releve.introuvable"));
      return;
    }
    let verrou = false;
    try {
      verrou = prendreVerrou();
    } catch (e) {
      journal(`verrou : ${(e as Error).message}`);
    }
    if (!verrou) {
      if (force) void vscode.window.showInformationMessage(t("releve.enCours"));
      return;
    }
    releveEnCours = true;
    try {
      // Chaque relevé est enregistré dès qu'il arrive, et un échec d'écriture n'arrête pas les suivants.
      await releverComptes(comptes, (c) => demanderQuotas(c, binaire), () => renouvelerVerrou(), (q) => {
        const c = q.compte;
        try {
          if (!q.erreur && (q.cinqHeures || q.semaine)) {
            enregistrerQuotas(q);
            dernierEchec[c] = 0;
          } else {
            dernierEchec[c] = Date.now();
            journal(`quotas ${c} : échec (${q.erreur ?? "aucun chiffre"})`);
          }
        } catch (e) {
          dernierEchec[c] = Date.now();
          journal(`quotas ${c} : ${(e as Error).message}`);
        }
        majBarre();
        void panneau.rafraichir();
      });
    } catch (e) {
      journal(`quotas : ${(e as Error).message}`);
    } finally {
      rendreVerrou();
      releveEnCours = false;
    }
    majBarre();
    verifierAlerte();
    void panneau.rafraichir();
  };

  // Les relevés des autres fenêtres arrivent par les fichiers de quotas.
  try {
    let attente: NodeJS.Timeout | undefined;
    const w = fs.watch(sousDossier.quotas(), (_evt, nom) => {
      if (nom && !String(nom).endsWith(".json")) return; // verrou, fichiers temporaires
      clearTimeout(attente);
      attente = setTimeout(() => {
        majBarre();
        verifierAlerte();
      }, 700);
    });
    w.on("error", () => undefined);
    context.subscriptions.push({ dispose: () => w.close() });
  } catch {
    journal("surveillance des quotas indisponible");
  }
  const sondage = setInterval(() => void relever(false), 60_000);
  context.subscriptions.push({ dispose: () => clearInterval(sondage) });
  setTimeout(() => void relever(false), 3000);

  // --- Conversations longues : une alerte par conversation, toutes fenêtres ---
  let contexteEnCours = false;
  const verifierContexte = async (): Promise<void> => {
    if (contexteEnCours) return;
    contexteEnCours = true;
    try {
      for (const id of (await conversationsVivantes()).keys()) {
        const f = trouverHistorique(id);
        const fin = f ? lireFin(f) : undefined;
        const jetons = fin === undefined ? undefined : jetonsContexte(fin);
        if (jetons === undefined || jetons < SEUIL_CONTEXTE) continue;
        if (!marquerAlerteContexte(id)) continue; // déjà signalée (cette fenêtre ou une autre)
        montrerAlerte(alerteContexte({ titre: f ? titreConversation(f) : undefined, jetons, relais: commandesRelaisPresentes() }));
      }
    } catch (e) {
      journal(`conversations longues : ${(e as Error).message}`);
    } finally {
      contexteEnCours = false;
    }
  };
  const sondageContexte = setInterval(() => void verifierContexte(), 60_000);
  context.subscriptions.push({ dispose: () => clearInterval(sondageContexte) });

  // --- Compte du projet (réglage twinseat.account) ---------------------------
  // Un réglage qui ne désigne aucun compte est ignoré ; on le signale une fois par valeur.
  const avertis = new Set<string>();
  const avertirReglage = (r: ResolutionCompte): void => {
    if (r.valeurIgnoree === undefined || avertis.has(r.valeurIgnoree)) return;
    avertis.add(r.valeurIgnoree);
    void vscode.window.showWarningMessage(tSur("projet.reglageInconnu", { valeur: r.valeurIgnoree }));
  };
  // Le réglage (ou les noms qu'il utilise) vient de changer. Si le compte qu'il désigne n'est
  // plus le même, la fenêtre le prend pour les nouvelles conversations, comme après un choix
  // à la main. Réglage retiré, ou renommage qui laisse le même compte : rien ne bouge (un
  // choix fait à la main pour cette session n'est pas défait).
  const epingle = (r: ResolutionCompte): Compte | undefined => (r.source === "project-setting" ? r.compte : undefined);
  let epingleVu = epingle(resolutionInitiale());
  const surReglageProjet = (): void => {
    const r = resolutionProjet();
    const nouveau = epingle(r);
    const change = nouveau !== epingleVu;
    epingleVu = nouveau;
    if (etatLanceur() !== "actif") return;
    avertirReglage(r);
    if (nouveau && change && nouveau !== compteFenetre()) definirCompte(nouveau, { initial: false });
    majBarre();
  };

  context.subscriptions.push(
    quandCompteChange(() => {
      majBarre();
      verifierAlerte();
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration(REGLAGE_LANCEUR)) {
        majActivation();
        majBarre();
        void panneau.rafraichir();
      }
      const etiquettesChangees = e.affectsConfiguration(REGLAGE_ETIQUETTES);
      if (etiquettesChangees || e.affectsConfiguration(REGLAGE_MASQUES)) {
        majBarre();
        void panneau.rafraichir();
      }
      if (etiquettesChangees || e.affectsConfiguration(REGLAGE_COMPTE, dossierPrincipal()?.uri)) surReglageProjet();
    }),
  );

  // --- Commandes ------------------------------------------------------------
  const cmd = (nom: string, f: (...args: unknown[]) => unknown) =>
    context.subscriptions.push(vscode.commands.registerCommand(`claudeComptes.${nom}`, f));

  cmd("choisirCompte", async (arg) => {
    if (etatLanceur() !== "actif") {
      void vscode.window.showInformationMessage(t("choisir.inactif"));
      return;
    }
    if (installe(arg)) definirCompte(arg, { initial: false });
    else await demanderCompte();
  });
  cmd("nommerCompte", async (arg) => {
    const e = etiquettesActuelles();
    let c: Compte | undefined = installe(arg) ? arg : undefined;
    if (!c) {
      const p = await vscode.window.showQuickPick(
        comptesMontres().map((x) => ({ label: titreCompte(x, e), description: texteSurOptionnel(infosCompte(x).email, 100), compte: x })),
        { title: t("nommer.titre"), placeHolder: t("nommer.choisir") },
      );
      c = p?.compte;
    }
    if (!c) return;
    const compte = c;
    const autres = COMPTES.filter((x) => x !== compte).flatMap((x) => (e[x] === undefined ? [] : [e[x] as string]));
    const saisie = await vscode.window.showInputBox({
      title: tSur("nommer.saisie", { compte: titreCompte(compte, e) }),
      prompt: tSur("nommer.aide", { lettre: compte }),
      placeHolder: t("nommer.exemple"),
      value: e[compte] ?? "",
      validateInput: (v) => {
        if (!v.trim()) return { message: tSur("nommer.retour", { lettre: compte }), severity: vscode.InputBoxValidationSeverity.Info };
        const r = validerEtiquette(v, compte, autres);
        return r.ok ? undefined : messageErreur(r.erreur);
      },
    });
    if (saisie === undefined) return; // fermé : rien ne change
    let nom: string | undefined;
    if (saisie.trim()) {
      const r = validerEtiquette(saisie, compte, autres);
      if (!r.ok) return;
      nom = r.etiquette;
    }
    try {
      await ecrireEtiquette(compte, nom);
      journal(nom ? `compte ${compte} nommé` : `compte ${compte} : nom retiré`);
    } catch (err) {
      journal(`nom du compte ${compte} non écrit (${(err as Error).message})`);
      void vscode.window.showWarningMessage(t("nommer.echec"));
    }
  });
  let ajoutEnCours = false;
  cmd("ajouterCompte", async () => {
    // Un second clic pendant un ajout ne crée pas un deuxième compte (aucun compte ne se supprime depuis l'interface).
    if (ajoutEnCours) return;
    ajoutEnCours = true;
    let neuf: Compte | undefined;
    try {
      neuf = await ajouterCompte();
    } finally {
      ajoutEnCours = false;
    }
    if (!neuf) return;
    // Hors du garde : tant que cette notification reste ouverte, un autre compte peut déjà être ajouté.
    const choix = await vscode.window.showInformationMessage(tSur("ajouter.ok", { compte: neuf }), t("ajouter.seConnecter"));
    if (choix) void vscode.commands.executeCommand("claudeComptes.seConnecter", neuf);
  });
  /** Crée (ou réaffiche) un compte ; rend le compte créé, pour proposer de s'y connecter. */
  const ajouterCompte = async (): Promise<Compte | undefined> => {
    const e = etiquettesActuelles();
    // Un compte masqué dont le dossier a disparu (supprimé à la main) n'est pas « réaffichable ».
    const installes = comptesInstalles();
    const tousMasques = comptesMasques();
    const masques = tousMasques.filter((m) => installes.includes(m));
    const neuf = prochainCompte();
    let c: Compte | undefined = neuf;
    if (masques.length) {
      // Un compte masqué se rajoute tel quel : son dossier et sa connexion sont restés.
      const p = await vscode.window.showQuickPick(
        [
          ...masques.map((m) => ({ label: tSur("ajouter.reafficher", { compte: titreCompte(m, e) }), compte: m })),
          ...(neuf ? [{ label: tSur("ajouter.nouveau", { compte: neuf }), compte: neuf }] : []),
        ],
        { title: t("ajouter.titre") },
      );
      if (!p) return;
      c = p.compte;
    }
    if (!c) {
      void vscode.window.showInformationMessage(t("ajouter.plein"));
      return;
    }
    const compte = c;
    try {
      if (masques.includes(compte)) {
        await ecrireMasques(masques.filter((m) => m !== compte));
        journal(`compte ${compte} réaffiché`);
        void vscode.window.showInformationMessage(tSur("ajouter.reaffiche", { compte: libelle(compte, e) }));
        return;
      }
      const r = installerCompte(compte);
      journal(`compte ${compte} ajouté (${r.crees.length} élément(s) créé(s), ${r.conflits.length} conflit(s))`);
      // Une lettre restée dans la liste des masqués (dossier supprimé à la main) : le compte neuf est visible.
      if (tousMasques.includes(compte)) await ecrireMasques(tousMasques.filter((m) => m !== compte));
    } catch (err) {
      journal(`compte ${compte} non ajouté (${(err as Error).message})`);
      void vscode.window.showWarningMessage(tSur("ajouter.echec", { compte }));
      return;
    }
    majBarre();
    void panneau.rafraichir();
    return compte;
  };
  cmd("masquerCompte", async (arg) => {
    const e = etiquettesActuelles();
    const masques = comptesMasques();
    // A et B ne se masquent pas : seulement les comptes ajoutés (C à J) encore affichés.
    const candidats: Compte[] = comptesMontres().filter((x) => !estFixe(x));
    let c: Compte | undefined = estCompte(arg) && candidats.includes(arg) ? arg : undefined;
    if (!c) {
      if (!candidats.length) {
        void vscode.window.showInformationMessage(t("masquer.aucun"));
        return;
      }
      const p = await vscode.window.showQuickPick(
        candidats.map((x) => ({ label: titreCompte(x, e), description: texteSurOptionnel(infosCompte(x).email, 100), compte: x })),
        { title: t("masquer.titre") },
      );
      c = p?.compte;
    }
    if (!c) return;
    const compte = c;
    try {
      await ecrireMasques([...masques, compte]);
      journal(`compte ${compte} masqué`);
      void vscode.window.showInformationMessage(tSur("masquer.ok", { compte: libelle(compte, e) }));
    } catch (err) {
      journal(`compte ${compte} non masqué (${(err as Error).message})`);
      void vscode.window.showWarningMessage(t("masquer.echec"));
    }
  });
  cmd("epinglerProjet", async () => {
    if (etatLanceur() !== "actif") {
      void vscode.window.showInformationMessage(t("choisir.inactif"));
      return;
    }
    const valeur = libelle(compteFenetre(), etiquettesActuelles());
    try {
      if (await ecrireReglageProjet(valeur)) {
        journal(`projet épinglé sur le compte ${compteFenetre()}`);
        void vscode.window.showInformationMessage(tSur("projet.epingle", { compte: valeur }));
      } else {
        void vscode.window.showInformationMessage(t("projet.pasDeDossier"));
      }
    } catch (err) {
      journal(`réglage du projet non écrit (${(err as Error).message})`);
      void vscode.window.showWarningMessage(t("projet.echec"));
    }
  });
  cmd("actualiser", () => relever(true));
  cmd("activer", async () => {
    await activerLanceur(true);
    majActivation();
    majBarre();
    void panneau.rafraichir();
  });
  cmd("desactiver", async () => {
    const reglage = vscode.workspace.getConfiguration();
    if (reglage.inspect<string>(REGLAGE_LANCEUR)?.globalValue === cheminLanceur()) {
      await reglage.update(REGLAGE_LANCEUR, undefined, vscode.ConfigurationTarget.Global);
    }
    await gs.update("desactive", true);
    oublierFenetre();
    majActivation();
    barre.hide();
    journal("tout désactivé");
    void panneau.rafraichir();
    void vscode.window.showInformationMessage(t("desactiver.ok"));
  });
  cmd("seConnecter", async (arg) => {
    let c: Compte | undefined = installe(arg) ? arg : undefined;
    if (!c) {
      const p = await vscode.window.showQuickPick(
        comptesMontres().map((x) => ({ label: titreCompte(x, etiquettesActuelles()), description: texteSurOptionnel(infosCompte(x).email, 100), compte: x })),
        { title: t("connecter.titre") },
      );
      c = p?.compte;
    }
    if (!c) return;
    const binaire = binaireClaude();
    if (!binaire) {
      void vscode.window.showWarningMessage(t("connecter.introuvable"));
      return;
    }
    const dossier = dossierCompte(c);
    const terminal = vscode.window.createTerminal({ name: tSur("connecter.terminal", { compte: libelle(c, etiquettesActuelles()) }), env: { CLAUDE_CONFIG_DIR: dossier } });
    terminal.show();
    // Le dossier est aussi posé en tête de commande : la variable des terminaux
    // de la fenêtre (compte de la fenêtre) ne doit pas prendre le dessus.
    terminal.sendText(`CLAUDE_CONFIG_DIR=${entreGuillemets(dossier)} ${entreGuillemets(binaire)} auth login`);
    void vscode.window.showInformationMessage(t("connecter.navigateur"));
  });
  /** Menu d'un compte pour une reprise : l'ordre des lettres, sans `sauf` (le compte actuel de la conversation). */
  const choisirUnCompte = async (titre: string, sauf?: Compte): Promise<Compte | undefined> => {
    const e = etiquettesActuelles();
    const items = elementsMenu(comptesMontres().filter((c) => c !== sauf), compteFenetre(), e, (c) => infosCompte(c).email, derniersQuotas);
    return (await vscode.window.showQuickPick(items.map((x) => ({ label: x.label, description: x.description, detail: x.detail, compte: x.compte })), { title: titre }))?.compte;
  };
  cmd("reprendre", async (id, arg) => {
    if (!estNumeroConversation(id)) return;
    // Sans compte (panneau à plus de 3 comptes) : on demande lequel, parmi les autres.
    const compte = installe(arg) ? arg : arg === undefined ? await choisirUnCompte(t("reprendre.choisir"), lireCompte(id)) : undefined;
    if (!compte) return;
    const ouverte = async () => (await conversationsVivantes()).has(id);
    let essais = 0;
    while (await ouverte()) {
      if (essais >= 3) {
        void vscode.window.showWarningMessage(t("reprendre.toujours"));
        return;
      }
      essais++;
      const ok = t("reprendre.fait");
      const r = await vscode.window.showWarningMessage(t("reprendre.fermer"), { modal: true }, ok);
      if (r !== ok) {
        void vscode.window.showInformationMessage(t("rienChange"));
        return;
      }
      await new Promise((r2) => setTimeout(r2, 1200)); // le temps que le processus s'arrête
    }
    ecrireCompte(id, compte);
    journal(`reprise de ${id} sur ${compte}`);
    await vscode.commands.executeCommand("claude-vscode.editor.open", id);
    void vscode.window.showInformationMessage(tSur("reprendre.ok", { compte: libelle(compte, etiquettesActuelles()) }));
  });
  cmd("reprendreRelais", async (arg, note) => {
    const compte = installe(arg) ? arg : arg === undefined ? await choisirUnCompte(t("relais.choisir")) : undefined;
    if (!compte) return;
    if (compte !== compteFenetre()) definirCompte(compte, { initial: false });
    // Une note précise (bouton d'une note ancienne), sinon la plus récente.
    const texte = estNomNote(note) ? `/reprendre ${note}` : "/reprendre";
    await vscode.env.clipboard.writeText(texte);
    try {
      await vscode.commands.executeCommand("claude-vscode.editor.open", undefined, texte);
    } catch (e) {
      journal(`relais : ouverture impossible (${(e as Error).message})`);
    }
    void vscode.window.showInformationMessage(tSur("relais.reprise", { compte: libelle(compte, etiquettesActuelles()), texte }));
  });
  cmd("ajouterAlias", proposerAlias);
  cmd("verifier", () => verifierEtReparer(context));
  cmd("diagnostic", () => copierDiagnostic(context));
  const focus = () => vscode.commands.executeCommand("claudeComptes.panneau.focus");
  cmd("bulleA", focus);
  cmd("bulleB", focus);
  cmd("bulleC", focus);
  cmd("bulleD", focus);
  cmd("bulleE", focus);
  cmd("bulleF", focus);
  cmd("bulleG", focus);
  cmd("bulleH", focus);
  cmd("bulleI", focus);
  cmd("bulleJ", focus);
  cmd("bulleInconnu", focus);

  // --- Démarrage : activation du lanceur, puis menu d'ouverture --------------
  // Le menu ne s'ouvre que si rien ne désigne le compte du projet (ni réglage, ni mémoire) ;
  // sinon la fenêtre est déjà sur le bon compte, sans rien demander.
  void (async () => {
    if (!gs.get<boolean>("desactive")) await activerLanceur(false);
    majActivation();
    majBarre();
    void panneau.rafraichir();
    if (etatLanceur() !== "actif") return;
    const depart = resolutionInitiale();
    avertirReglage(depart);
    if (depart.source === "default" && deuxConnectes()) await demanderCompte();
  })().catch((e: unknown) => journal(`démarrage : ${(e as Error).message}`));
}

export function deactivate(): void {
  // Rien à défaire : les minuteurs et surveillants sont dans context.subscriptions.
}
