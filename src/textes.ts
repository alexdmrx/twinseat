// Tous les textes visibles de Twinseat, en anglais (`en`) et en français (`fr`).
// Sans vscode : les modules du cœur (format, relais) et ceux de vscode s'en servent.
//
// - `en` définit les clés ; `fr` est un `Record<Cle, string>` : une clé qui manque
//   ou qui est en trop dans `fr` ne compile pas.
// - Les variables s'écrivent {nom} ; `t("clé", { nom: valeur })` les remplace.
// - Les listes (jours, mois) sont des textes séparés par « | » : `liste("clé")`.
// - Le nom du produit (« Twinseat ») ne se traduit pas.
// - Les textes de package.json (titres de commandes…) sont dans package.nls*.json.
// - `t` pour un texte qui n'a que nos propres variables (nombres, tables d'ici). `tSur` pour tout
//   texte qui entre dans une notification ou un menu : ses variables textuelles passent par
//   `texteSur` (voir texteSur.ts : VS Code rend `[x](command:…)` cliquable dans une notification).
//   Les modules qui parlent à vscode n'appellent donc jamais `t` avec des variables.
import { LONGUEUR_TEXTE_SUR, texteSur } from "./texteSur";

export type Langue = "en" | "fr";
export type Variables = Record<string, string | number>;

export const en = {
  // --- Formats : nombres, heures, dates ---------------------------------------
  "fmt.pourcent": "{n}%",
  "fmt.heure": "{hh}:{mn}",
  "fmt.milliers": ",",
  "jours": "Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday",
  "mois": "Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec",
  "moment.aujourdhui": "at {heure}",
  "moment.demain": "tomorrow at {heure}",
  "moment.jour": "{jour} at {heure}",
  "moment.date": "on {mois} {jour} at {heure}",
  "retour": "resets {moment}",
  "age.instant": "just now",
  "age.min": "{n} min ago",
  "age.h": "{n} h ago",
  "age.j": "{n} d ago",
  "maj.direct": "updated {age}",
  "maj.cache": "from Claude's cache, {age}",
  "maj.cacheInstant": "from Claude's cache, just now",
  "quota.cinqHeures": "5-hour: {pct}",
  "quota.semaine": "week: {pct}",
  "quota.indisponible": "usage unavailable",
  "quota.absent": "usage not read yet",
  "alerte.phrase": "Account “{compte}” is at {pct} ({limite}{retour}).",
  "alerte.limite5h": "5-hour limit",
  "alerte.limiteSemaine": "weekly limit",
  "note.date": "{mois} {jour}, {heure}",

  // --- Comptes, barre d'état, fenêtre -------------------------------------------
  "compte.nom": "Account {compte}",
  "barre.texte": "$(account) Claude: {compte}",
  "barre.infobulle": "Click to change this window's account",
  "barre.origine.projet": "Account: from this project's settings",
  "barre.origine.memoire": "Account: remembered for this project",
  "barre.origine.defaut": "Account: default",
  "barre.origine.session": "Account: chosen in this window (this project's settings say {compte})",
  "fenetre.terminal": "Twinseat: terminals follow this window's account.",
  "fenetre.change": "This window is now on account “{compte}”. Conversations that are already open keep their account.",
  "fenetre.changeProjet": "This window is now on account {compte} for this session. This project's settings say {projet}: that account applies again next time.",
  "fenetre.changerReglage": "Change project setting",
  "menu.titre": "Claude account for this window",
  "menu.placeholder": "Current account: {compte}",

  // --- Notifications -------------------------------------------------------------
  "rienChange": "Nothing was changed.",
  "lanceur.autre": "Another launcher is already set in Claude Code. Twinseat changed nothing.",
  "activer.connecterDabord": "Sign in to accounts A and B first (Twinseat panel).",
  "activer.ok": "Twinseat is on: each window now has its own account.",
  "activer.echec": "Couldn't set the launcher in VS Code settings.",
  "choisir.inactif": "Twinseat isn't on: sign in to accounts A and B, then click “Enable” in the panel.",
  "desactiver.ok": "Disabled: Claude uses its original sign-in again. The ~/.claude/comptes folders are left in place.",
  "relais.copier": "Copy /relais",
  "relais.copie": "“/relais” copied: paste it into the current conversation.",
  "alerte.basculer": "Switch this window to {compte}",
  "alerte.choisir": "Choose an account…",
  "alerte.voir": "Show accounts",
  "releve.introuvable": "Claude Code not found: can't read usage.",
  "releve.enCours": "A usage read is already running in another window.",
  "contexte.longue": "The conversation “{titre}” is long (≈ {jetons} tokens). Consider saving your progress before it gets compacted.",
  "contexte.sansTitre": "Untitled conversation",
  "connecter.titre": "Which account do you want to sign in to?",
  "connecter.terminal": "Sign in to account “{compte}”",
  "connecter.introuvable": "Claude Code not found: can't start sign-in.",
  "connecter.navigateur": "Your browser will open: check that claude.ai is signed in to the right account (use a private window otherwise).",
  "reprendre.toujours": "Still open: nothing was changed.",
  "reprendre.choisir": "Resume this conversation on which account?",
  "relais.choisir": "Resume the handoff note on which account?",
  "reprendre.fermer": "This conversation is still open in a tab. Close that tab, then click “Done”.",
  "reprendre.fait": "Done",
  "reprendre.ok": "Conversation reopened on account “{compte}”.",
  "relais.reprise": "New conversation on account “{compte}”: if “{texte}” isn't already typed, paste it (it's copied).",
  "relais.introuvable": "This handoff note can't be found.",

  // --- Noms des comptes et compte du projet ----------------------------------------
  "etiquette.erreur.vide": "Enter a name of 1 to 24 characters.",
  "etiquette.erreur.longueur": "Too long: 24 characters at most.",
  "etiquette.erreur.caracteres": "Use only letters, digits, spaces and the signs “_”, “.” and “-”.",
  "etiquette.erreur.doublon": "Already taken: another account has that name or letter.",
  "nommer.titre": "Name an account",
  "nommer.choisir": "Which account do you want to name?",
  "nommer.saisie": "Name for {compte}",
  "nommer.aide": "1 to 24 characters. Leave empty to go back to “{lettre}”.",
  "nommer.exemple": "work, personal…",
  "nommer.retour": "Empty: this account goes back to “{lettre}”.",
  "nommer.echec": "Couldn't save the name in your VS Code settings.",
  "ajouter.titre": "Add an account",
  "ajouter.nouveau": "New account ({compte})",
  "ajouter.reafficher": "Show {compte} again",
  "ajouter.plein": "Twinseat handles up to 10 accounts (A to J), and no letter is free.",
  "ajouter.ok": "Account {compte} added. Sign in to it now?",
  "ajouter.seConnecter": "Sign in",
  "ajouter.reaffiche": "{compte} is shown again.",
  "ajouter.echec": "Twinseat couldn't create the folder for account {compte}. Run “Twinseat: Check and Repair Setup”.",
  "masquer.titre": "Hide an account",
  "masquer.aucun": "Only added accounts (C to J) can be hidden, and none is shown right now.",
  "masquer.ok": "{compte} is hidden. Its folder and sign-in stay, and its conversations still reopen on it.",
  "masquer.echec": "Couldn't save the hidden accounts in your VS Code settings.",
  "projet.reglageInconnu": "The “twinseat.account” setting says “{valeur}”, which isn't an account on this machine, so it is ignored. Use a name given with “Twinseat: Name an account…”, or the letter of an account set up here (A, B, or one you added).",
  "projet.pasDeDossier": "Open a folder first: the project's account is saved in that folder's settings.",
  "projet.epingle": "This project now uses account “{compte}” (“twinseat.account” saved in .vscode/settings.json).",
  "projet.echec": "Couldn't write “twinseat.account” in this folder's settings.",

  // --- Plateforme non prise en charge (message et panneau) -----------------------------
  "plateforme.nonSupportee": "Twinseat supports macOS and Linux only. On this system it stays inactive and changes nothing.",

  // --- Alias de shell -------------------------------------------------------------
  "alias.confirmer": "Add the claude-a and claude-b aliases to {fichier}?",
  "alias.ajouter": "Add aliases",
  "alias.ajoutes": "Added the claude-a and claude-b aliases to {fichier}. Open a new terminal to use them.",
  "alias.dejaLa": "The claude-a and claude-b aliases are already in {fichier}. Nothing was changed.",
  "alias.shellInconnu": "Twinseat can only edit the startup file of zsh or bash. Your shell is neither, so nothing was written. The two alias lines are copied to your clipboard: paste them into your shell's startup file.",
  "alias.bashSansProfil": "Nothing was written: Twinseat adds the aliases to ~/.bash_profile only when that file already exists (creating it could stop bash from reading ~/.profile). The two alias lines are copied to your clipboard: paste them into {fichier}.",
  "alias.echec": "Couldn't write to {fichier}.",

  // --- Vérifier et réparer ; diagnostic ----------------------------------------------
  "verifier.titre": "Twinseat setup check",
  "verifier.bilan": "{ok} ok, {warn} to look at, {fail} broken.",
  "verifier.toutBon": "Everything is in place: all {n} checks passed.",
  "verifier.reparables": "Twinseat setup check: {bilan} {n} can be repaired automatically.",
  "verifier.aLire": "Twinseat setup check: {bilan} Nothing here can be repaired automatically: see the Twinseat output for details.",
  "verifier.reparer": "Repair",
  "verifier.repare": "Repair done. {bilan}",
  "verifier.repareToutBon": "Repair done: everything is in place now.",
  "verifier.reste": "What is still listed needs you: see the Twinseat output.",
  "verifier.echecs": "Some repairs couldn't be applied: see the Twinseat output.",
  "reparation.lanceur": "launcher copied again",
  "reparation.installation": "missing folders and links created",
  "reparation.droits": "account {compte}: .claude.json set to mode 600",
  "diagnostic.copie": "Diagnostics copied to the clipboard. They contain no email address, account name, conversation or token: paste them into your issue.",
  "diag.reparable": "can be repaired",
  "diag.erreur": "This check couldn't run ({code}).",
  "diag.nom.plateforme": "Platform",
  "diag.nom.claude": "Claude Code program",
  "diag.nom.lanceur": "Launcher",
  "diag.nom.reglage": "Launcher setting",
  "diag.nom.dossier": "Account {compte}: folder",
  "diag.nom.fiche": "Account {compte}: .claude.json",
  "diag.nom.connecte": "Account {compte}: signed in",
  "diag.nom.liens": "Account {compte}: shared links",
  "diag.nom.registre": "Registry folder",
  "diag.plateforme.ok": "{systeme} ({arch}) is supported.",
  "diag.plateforme.non": "{systeme} isn't supported: Twinseat supports macOS and Linux only.",
  "diag.claude.trouve": "Found.",
  "diag.claude.absent": "Not found: Twinseat can't read usage or start a sign-in. Install the Claude Code extension.",
  "diag.lanceur.ok": "Installed, executable, identical to the one bundled with Twinseat.",
  "diag.lanceur.absent": "Not installed ({chemin}).",
  "diag.lanceur.droits": "Installed but not executable ({chemin}).",
  "diag.lanceur.different": "Differs from the one bundled with Twinseat (older, or edited).",
  "diag.lanceur.plusRecent": "Newer than the one bundled with this Twinseat (a more recent Twinseat installed it): left untouched. Update Twinseat.",
  "diag.lanceur.autre": "Something other than a regular file is at {chemin}: left untouched.",
  "diag.lanceur.source": "The launcher bundled with Twinseat can't be read: reinstall Twinseat.",
  "diag.reglage.notre": "Set to Twinseat's launcher.",
  "diag.reglage.aucun": "Not set: Twinseat is off. Sign in to accounts A and B, then run “Twinseat: Enable”.",
  "diag.reglage.autre": "Set to another program's launcher: Twinseat leaves it alone, and per-window accounts are paused.",
  "diag.dossier.ok": "Present ({chemin}).",
  "diag.dossier.absent": "Missing ({chemin}).",
  "diag.dossier.autre": "Something other than a folder is at {chemin}: left untouched.",
  "diag.fiche.ok": "Present, mode 600.",
  "diag.fiche.absente": "Missing: Claude creates it when the account signs in.",
  "diag.fiche.droits": "Present, but mode {mode} instead of 600.",
  "diag.fiche.autre": "Not a regular file: left untouched.",
  "diag.connecte.oui": "Yes.",
  "diag.connecte.non": "No: use “Sign in” in the Twinseat panel.",
  "diag.liens.ok": "All {n} shared links are in place.",
  "diag.liens.dossier": "Skipped: the account folder can't be used (see above).",
  "diag.liens.manquants": "{n} missing, can be created: {liste}.",
  "diag.liens.cibles": "{n} shared folder(s) missing in ~/.claude, can be created: {liste}.",
  "diag.liens.conflits": "{n} in the way, left untouched (a real file or folder, or a link to somewhere else): {liste}.",
  "diag.registre.ok": "Writable ({chemin}).",
  "diag.registre.absent": "Missing ({chemin}).",
  "diag.registre.autre": "Something other than a folder is at {chemin}: left untouched.",
  "diag.registre.ecriture": "Not writable ({chemin}).",
  "rapport.titre": "Twinseat diagnostics",
  "rapport.ligne.twinseat": "Twinseat: {valeur}",
  "rapport.ligne.vscode": "VS Code: {valeur}",
  "rapport.ligne.claudeCode": "Claude Code extension: {valeur}",
  "rapport.ligne.systeme": "System: {valeur}",
  "rapport.ligne.reglage": "Launcher setting: {valeur}",
  "rapport.ligne.bilan": "Result: {ok} ok, {warn} warning(s), {fail} failure(s)",
  "rapport.absente": "not installed",
  "rapport.reglage.notre": "Twinseat's launcher",
  "rapport.reglage.aucun": "not set",
  "rapport.reglage.autre": "another program's launcher",
  "rapport.verifications": "Checks",
  "rapport.pied": "No email address, account name, conversation or token is included in this report.",

  // --- Panneau : bannières et barres (construits côté extension) ------------------
  "barre.cinqHeures": "5-hour",
  "barre.semaine": "Week",
  "banniere.autre": "Another launcher is already set in Claude Code (the “claudeProcessWrapper” setting). Twinseat changed nothing: per-window accounts are paused.",
  "banniere.desactive": "Twinseat is off: Claude uses its original sign-in.",
  "banniere.pasActif": "Not active yet: sign in to accounts A and B first (“Sign in” button below). Until then, Claude keeps its original sign-in.",

  // --- Panneau : textes de la page (envoyés au webview, voir CLES_WEBVIEW) --------
  "web.chargement": "Loading…",
  "web.cetteFenetre": "this window",
  "web.pasConnecte": "Not signed in yet.",
  "web.indisponible": "Usage unavailable",
  "web.utiliser": "Use in this window",
  "web.connecter": "Sign in",
  "web.ouverte": "open",
  "web.rouvrir": "Reopen",
  "web.reprendreSur": "Resume on {compte}",
  "web.ouvrir": "Open",
  "web.activer": "Enable",
  "web.actualiser": "Refresh usage",
  "web.titreOuvertes": "Open conversations",
  "web.aucuneOuverte": "No open conversations.",
  "web.titreRecentes": "Recent conversations in this project",
  "web.aucunDossier": "No folder is open in this window.",
  "web.aucuneRecente": "No conversations for this project.",
  "web.titreRelais": "Handoff notes",
  "web.aucuneNote": "No handoff notes for this project. Type /relais in a conversation to write one.",
  "web.barreAria": "{nom}: {texte}",
  "web.renommer": "Rename",
  "web.verifier": "Check setup",
  "web.version": "Twinseat {version}",
  "web.ajouter": "Add account",
  "web.masquer": "Hide",
  "web.reprendreAutre": "Resume on another account…",
  "web.reprendreChoix": "Resume on…",
};

export type Cle = keyof typeof en;

const ESPACE_FINE = String.fromCharCode(0x202f); // séparateur de milliers en français

export const fr: Record<Cle, string> = {
  "fmt.pourcent": "{n} %",
  "fmt.heure": "{h} h {mn}",
  "fmt.milliers": ESPACE_FINE,
  "jours": "dimanche|lundi|mardi|mercredi|jeudi|vendredi|samedi",
  "mois": "janv.|févr.|mars|avr.|mai|juin|juil.|août|sept.|oct.|nov.|déc.",
  "moment.aujourdhui": "à {heure}",
  "moment.demain": "demain à {heure}",
  "moment.jour": "{jour} à {heure}",
  "moment.date": "le {jour} {mois} à {heure}",
  "retour": "retour à zéro {moment}",
  "age.instant": "à l'instant",
  "age.min": "il y a {n} min",
  "age.h": "il y a {n} h",
  "age.j": "il y a {n} j",
  "maj.direct": "mis à jour {age}",
  "maj.cache": "chiffres d'{age} (mémoire de Claude)",
  "maj.cacheInstant": "chiffres à l'instant (mémoire de Claude)",
  "quota.cinqHeures": "5 h : {pct}",
  "quota.semaine": "semaine : {pct}",
  "quota.indisponible": "quotas indisponibles",
  "quota.absent": "quotas pas encore relevés",
  "alerte.phrase": "Le compte « {compte} » est à {pct} ({limite}{retour}).",
  "alerte.limite5h": "limite de 5 h",
  "alerte.limiteSemaine": "limite de la semaine",
  "note.date": "{jour} {mois} {heure}",

  "compte.nom": "Compte {compte}",
  "barre.texte": "$(account) Claude : {compte}",
  "barre.infobulle": "Cliquer pour changer le compte de cette fenêtre",
  "barre.origine.projet": "Compte : d'après les réglages de ce projet",
  "barre.origine.memoire": "Compte : mémorisé pour ce projet",
  "barre.origine.defaut": "Compte : par défaut",
  "barre.origine.session": "Compte : choisi dans cette fenêtre (les réglages du projet indiquent {compte})",
  "fenetre.terminal": "Twinseat : les terminaux suivent le compte de cette fenêtre.",
  "fenetre.change": "Cette fenêtre passe sur le compte « {compte} ». Les conversations déjà ouvertes gardent leur compte.",
  "fenetre.changeProjet": "Cette fenêtre passe sur le compte {compte} pour cette session. Les réglages du projet indiquent {projet} : ce compte s'appliquera de nouveau à la prochaine ouverture.",
  "fenetre.changerReglage": "Changer le réglage du projet",
  "menu.titre": "Compte Claude pour cette fenêtre",
  "menu.placeholder": "Compte actuel : {compte}",

  "rienChange": "Rien n'a été changé.",
  "lanceur.autre": "Un autre lanceur est déjà réglé dans Claude Code : Twinseat n'a rien changé.",
  "activer.connecterDabord": "Connectez d'abord les comptes A et B (panneau « Twinseat »).",
  "activer.ok": "Twinseat est actif : chaque fenêtre a maintenant son compte.",
  "activer.echec": "Impossible de régler le lanceur dans les réglages VS Code.",
  "choisir.inactif": "Twinseat n'est pas actif : connectez les comptes A et B, puis cliquez sur « Activer » dans le panneau.",
  "desactiver.ok": "Désactivé : Claude utilise de nouveau la connexion d'origine. Les dossiers ~/.claude/comptes restent en place.",
  "relais.copier": "Copier /relais",
  "relais.copie": "« /relais » copié : collez-le dans la conversation en cours.",
  "alerte.basculer": "Passer cette fenêtre sur {compte}",
  "alerte.choisir": "Choisir un compte…",
  "alerte.voir": "Voir les comptes",
  "releve.introuvable": "Claude Code est introuvable : impossible de relever les quotas.",
  "releve.enCours": "Un relevé est déjà en cours dans une autre fenêtre.",
  "contexte.longue": "La conversation « {titre} » est longue (≈ {jetons} jetons). Pensez à enregistrer votre avancement avant qu'elle ne soit compactée.",
  "contexte.sansTitre": "Conversation sans titre",
  "connecter.titre": "Quel compte connecter ?",
  "connecter.terminal": "Connexion du compte « {compte} »",
  "connecter.introuvable": "Claude Code est introuvable : impossible de lancer la connexion.",
  "connecter.navigateur": "Le navigateur va s'ouvrir : vérifiez que claude.ai y est connecté au bon compte (fenêtre privée sinon).",
  "reprendre.toujours": "Toujours ouverte : rien n'a été changé.",
  "reprendre.choisir": "Reprendre cette conversation sur quel compte ?",
  "relais.choisir": "Reprendre la note de relais sur quel compte ?",
  "reprendre.fermer": "Cette conversation est encore ouverte dans un onglet. Fermez cet onglet, puis cliquez sur « C'est fait ».",
  "reprendre.fait": "C'est fait",
  "reprendre.ok": "Conversation rouverte sur le compte « {compte} ».",
  "relais.reprise": "Nouvelle conversation sur le compte « {compte} » : si « {texte} » n'est pas déjà tapé, collez-le (il est copié).",
  "relais.introuvable": "Cette note de relais est introuvable.",

  "etiquette.erreur.vide": "Saisissez un nom de 1 à 24 caractères.",
  "etiquette.erreur.longueur": "Trop long : 24 caractères au maximum.",
  "etiquette.erreur.caracteres": "Seuls les lettres, les chiffres, les espaces et les signes « _ », « . » et « - » sont permis.",
  "etiquette.erreur.doublon": "Déjà pris : un autre compte porte ce nom ou cette lettre.",
  "nommer.titre": "Nommer un compte",
  "nommer.choisir": "Quel compte nommer ?",
  "nommer.saisie": "Nom pour {compte}",
  "nommer.aide": "De 1 à 24 caractères. Laissez vide pour revenir à « {lettre} ».",
  "nommer.exemple": "travail, perso…",
  "nommer.retour": "Vide : ce compte reprend le nom « {lettre} ».",
  "nommer.echec": "Impossible d'enregistrer le nom dans les réglages VS Code.",
  "ajouter.titre": "Ajouter un compte",
  "ajouter.nouveau": "Nouveau compte ({compte})",
  "ajouter.reafficher": "Réafficher {compte}",
  "ajouter.plein": "Twinseat gère jusqu'à 10 comptes (A à J), et aucune lettre n'est libre.",
  "ajouter.ok": "Compte {compte} ajouté. S'y connecter maintenant ?",
  "ajouter.seConnecter": "Se connecter",
  "ajouter.reaffiche": "{compte} est de nouveau affiché.",
  "ajouter.echec": "Twinseat n'a pas pu créer le dossier du compte {compte}. Lancez « Twinseat : vérifier et réparer l'installation ».",
  "masquer.titre": "Masquer un compte",
  "masquer.aucun": "Seuls les comptes ajoutés (C à J) se masquent, et aucun n'est affiché pour l'instant.",
  "masquer.ok": "{compte} est masqué. Son dossier et sa connexion restent, et ses conversations se rouvrent toujours sur lui.",
  "masquer.echec": "Impossible d'enregistrer les comptes masqués dans les réglages VS Code.",
  "projet.reglageInconnu": "Le réglage « twinseat.account » indique « {valeur} », qui ne désigne aucun compte de cette machine : il est ignoré. Utilisez un nom donné avec « Twinseat : nommer un compte… », ou la lettre d'un compte présent ici (A, B, ou un compte ajouté).",
  "projet.pasDeDossier": "Ouvrez d'abord un dossier : le compte du projet s'enregistre dans les réglages de ce dossier.",
  "projet.epingle": "Ce projet utilise maintenant le compte « {compte} » (« twinseat.account » écrit dans .vscode/settings.json).",
  "projet.echec": "Impossible d'écrire « twinseat.account » dans les réglages de ce dossier.",

  "plateforme.nonSupportee": "Twinseat ne fonctionne que sur macOS et Linux. Sur ce système, il reste inactif et ne change rien.",

  "alias.confirmer": "Ajouter les alias claude-a et claude-b à {fichier} ?",
  "alias.ajouter": "Ajouter les alias",
  "alias.ajoutes": "Alias claude-a et claude-b ajoutés à {fichier}. Ouvrez un nouveau terminal pour les utiliser.",
  "alias.dejaLa": "Les alias claude-a et claude-b sont déjà dans {fichier}. Rien n'a été changé.",
  "alias.shellInconnu": "Twinseat ne sait modifier que le fichier de démarrage de zsh ou de bash. Votre shell n'est ni l'un ni l'autre : rien n'a été écrit. Les deux lignes d'alias sont copiées dans le presse-papiers : collez-les dans le fichier de démarrage de votre shell.",
  "alias.bashSansProfil": "Rien n'a été écrit : Twinseat n'ajoute les alias à ~/.bash_profile que si ce fichier existe déjà (le créer pourrait empêcher bash de lire ~/.profile). Les deux lignes d'alias sont copiées dans le presse-papiers : collez-les dans {fichier}.",
  "alias.echec": "Impossible d'écrire dans {fichier}.",

  "verifier.titre": "Vérification de l'installation Twinseat",
  "verifier.bilan": "{ok} en ordre, {warn} à regarder, {fail} en panne.",
  "verifier.toutBon": "Tout est en place : les {n} vérifications sont bonnes.",
  "verifier.reparables": "Vérification de l'installation Twinseat : {bilan} {n} se répare automatiquement.",
  "verifier.aLire": "Vérification de l'installation Twinseat : {bilan} Rien ne peut se réparer automatiquement ici : le détail est dans la sortie « Twinseat ».",
  "verifier.reparer": "Réparer",
  "verifier.repare": "Réparation faite. {bilan}",
  "verifier.repareToutBon": "Réparation faite : tout est en place maintenant.",
  "verifier.reste": "Ce qui reste listé demande votre intervention : voir la sortie « Twinseat ».",
  "verifier.echecs": "Certaines réparations n'ont pas pu être faites : voir la sortie « Twinseat ».",
  "reparation.lanceur": "lanceur copié de nouveau",
  "reparation.installation": "dossiers et liens manquants créés",
  "reparation.droits": "compte {compte} : .claude.json remis en mode 600",
  "diagnostic.copie": "Diagnostic copié dans le presse-papiers. Il ne contient ni adresse e-mail, ni nom de compte, ni conversation, ni jeton : collez-le dans votre rapport.",
  "diag.reparable": "réparable",
  "diag.erreur": "Cette vérification n'a pas pu s'exécuter ({code}).",
  "diag.nom.plateforme": "Plateforme",
  "diag.nom.claude": "Programme Claude Code",
  "diag.nom.lanceur": "Lanceur",
  "diag.nom.reglage": "Réglage du lanceur",
  "diag.nom.dossier": "Compte {compte} : dossier",
  "diag.nom.fiche": "Compte {compte} : .claude.json",
  "diag.nom.connecte": "Compte {compte} : connecté",
  "diag.nom.liens": "Compte {compte} : liens partagés",
  "diag.nom.registre": "Dossier du registre",
  "diag.plateforme.ok": "{systeme} ({arch}) est pris en charge.",
  "diag.plateforme.non": "{systeme} n'est pas pris en charge : Twinseat ne fonctionne que sur macOS et Linux.",
  "diag.claude.trouve": "Trouvé.",
  "diag.claude.absent": "Introuvable : Twinseat ne peut ni relever les quotas ni lancer une connexion. Installez l'extension Claude Code.",
  "diag.lanceur.ok": "Installé, exécutable, identique à celui livré avec Twinseat.",
  "diag.lanceur.absent": "Pas installé ({chemin}).",
  "diag.lanceur.droits": "Installé mais pas exécutable ({chemin}).",
  "diag.lanceur.different": "Différent de celui livré avec Twinseat (plus ancien, ou modifié).",
  "diag.lanceur.plusRecent": "Plus récent que celui livré avec ce Twinseat (un Twinseat plus récent l'a installé) : laissé tel quel. Mettez Twinseat à jour.",
  "diag.lanceur.autre": "Autre chose qu'un fichier ordinaire se trouve à {chemin} : laissé tel quel.",
  "diag.lanceur.source": "Le lanceur livré avec Twinseat est illisible : réinstallez Twinseat.",
  "diag.reglage.notre": "Réglé sur le lanceur de Twinseat.",
  "diag.reglage.aucun": "Pas réglé : Twinseat est désactivé. Connectez les comptes A et B, puis lancez « Twinseat : activer ».",
  "diag.reglage.autre": "Réglé sur le lanceur d'un autre programme : Twinseat n'y touche pas, et les comptes par fenêtre sont en pause.",
  "diag.dossier.ok": "Présent ({chemin}).",
  "diag.dossier.absent": "Absent ({chemin}).",
  "diag.dossier.autre": "Autre chose qu'un dossier se trouve à {chemin} : laissé tel quel.",
  "diag.fiche.ok": "Présent, mode 600.",
  "diag.fiche.absente": "Absent : Claude le crée à la connexion du compte.",
  "diag.fiche.droits": "Présent, mais en mode {mode} au lieu de 600.",
  "diag.fiche.autre": "Pas un fichier ordinaire : laissé tel quel.",
  "diag.connecte.oui": "Oui.",
  "diag.connecte.non": "Non : utilisez « Se connecter » dans le panneau Twinseat.",
  "diag.liens.ok": "Les {n} liens partagés sont en place.",
  "diag.liens.dossier": "Ignoré : le dossier du compte est inutilisable (voir plus haut).",
  "diag.liens.manquants": "{n} manquant(s), à créer : {liste}.",
  "diag.liens.cibles": "{n} dossier(s) commun(s) manquant(s) dans ~/.claude, à créer : {liste}.",
  "diag.liens.conflits": "{n} en travers, laissé(s) tel(s) quel(s) (un vrai fichier ou dossier, ou un lien vers ailleurs) : {liste}.",
  "diag.registre.ok": "Modifiable ({chemin}).",
  "diag.registre.absent": "Absent ({chemin}).",
  "diag.registre.autre": "Autre chose qu'un dossier se trouve à {chemin} : laissé tel quel.",
  "diag.registre.ecriture": "Non modifiable ({chemin}).",
  "rapport.titre": "Diagnostic Twinseat",
  "rapport.ligne.twinseat": "Twinseat : {valeur}",
  "rapport.ligne.vscode": "VS Code : {valeur}",
  "rapport.ligne.claudeCode": "Extension Claude Code : {valeur}",
  "rapport.ligne.systeme": "Système : {valeur}",
  "rapport.ligne.reglage": "Réglage du lanceur : {valeur}",
  "rapport.ligne.bilan": "Bilan : {ok} en ordre, {warn} avertissement(s), {fail} échec(s)",
  "rapport.absente": "pas installée",
  "rapport.reglage.notre": "le lanceur de Twinseat",
  "rapport.reglage.aucun": "pas réglé",
  "rapport.reglage.autre": "le lanceur d'un autre programme",
  "rapport.verifications": "Vérifications",
  "rapport.pied": "Ce rapport ne contient ni adresse e-mail, ni nom de compte, ni conversation, ni jeton.",

  "barre.cinqHeures": "5 h",
  "barre.semaine": "Semaine",
  "banniere.autre": "Un autre lanceur est déjà réglé dans Claude Code (réglage « claudeProcessWrapper »). Twinseat n'a rien changé : les comptes par fenêtre sont en pause.",
  "banniere.desactive": "Twinseat est désactivé : Claude utilise la connexion d'origine.",
  "banniere.pasActif": "Pas encore actif : il faut d'abord connecter les comptes A et B (bouton « Se connecter » ci-dessous). Tant que ce n'est pas fait, Claude garde sa connexion d'origine.",

  "web.chargement": "Chargement…",
  "web.cetteFenetre": "cette fenêtre",
  "web.pasConnecte": "Pas encore connecté.",
  "web.indisponible": "Quotas indisponibles",
  "web.utiliser": "Utiliser dans cette fenêtre",
  "web.connecter": "Se connecter",
  "web.ouverte": "ouverte",
  "web.rouvrir": "Rouvrir",
  "web.reprendreSur": "Reprendre sur {compte}",
  "web.ouvrir": "Ouvrir",
  "web.activer": "Activer",
  "web.actualiser": "Actualiser les quotas",
  "web.titreOuvertes": "Conversations ouvertes",
  "web.aucuneOuverte": "Aucune conversation ouverte.",
  "web.titreRecentes": "Conversations récentes de ce projet",
  "web.aucunDossier": "Aucun dossier ouvert dans cette fenêtre.",
  "web.aucuneRecente": "Aucune conversation pour ce projet.",
  "web.titreRelais": "Relais",
  "web.aucuneNote": "Aucune note de relais pour ce projet. Tapez /relais dans une conversation pour en écrire une.",
  "web.barreAria": "{nom} : {texte}",
  "web.renommer": "Renommer",
  "web.verifier": "Vérifier l'installation",
  "web.version": "Twinseat {version}",
  "web.ajouter": "Ajouter un compte",
  "web.masquer": "Masquer",
  "web.reprendreAutre": "Reprendre sur un autre compte…",
  "web.reprendreChoix": "Reprendre sur…",
};

export const TABLES: Record<Langue, Record<Cle, string>> = { en, fr };

let courante: Langue = "en";

/** Français si la langue d'affichage de VS Code est « fr » ou « fr-XX » ; anglais sinon. */
export function definirLangue(l: string): Langue {
  courante = /^fr($|[-_])/i.test(l.trim()) ? "fr" : "en";
  return courante;
}

export function langue(): Langue {
  return courante;
}

/** Texte dans une langue donnée ; les {variables} sans valeur restent telles quelles. */
export function traduire(l: Langue, cle: Cle, variables?: Variables): string {
  const modele = TABLES[l][cle];
  if (!variables) return modele;
  return modele.replace(/\{(\w+)\}/g, (brut, nom: string) => (nom in variables ? String(variables[nom]) : brut));
}

/** Texte de la langue choisie. */
export function t(cle: Cle, variables?: Variables): string {
  return traduire(courante, cle, variables);
}

/**
 * Comme `t`, pour un message ou un menu de VS Code : chaque variable textuelle est rendue sûre
 * (`texteSur`, `max` caractères au plus), les nombres ne changent pas. Le modèle du texte, lui, est le nôtre.
 */
export function tSur(cle: Cle, variables?: Variables, max: number = 2 * LONGUEUR_TEXTE_SUR): string {
  if (!variables) return t(cle);
  const sures: Variables = {};
  for (const [nom, valeur] of Object.entries(variables)) sures[nom] = typeof valeur === "string" ? texteSur(valeur, max) : valeur;
  return t(cle, sures);
}

/** Liste de la langue choisie (jours, mois). */
export function liste(cle: Cle): string[] {
  return TABLES[courante][cle].split("|");
}

/** « 16:05 » (en) ou « 16 h 05 » (fr). Les minutes ont toujours 2 chiffres. */
export function heure(h: number, mn: number): string {
  return t("fmt.heure", { h, hh: String(h).padStart(2, "0"), mn: String(mn).padStart(2, "0") });
}

/** Les textes dont la page du panneau a besoin (le reste est construit côté extension). */
export const CLES_WEBVIEW: readonly Cle[] = [
  "web.chargement", "web.cetteFenetre", "web.pasConnecte", "web.indisponible", "web.utiliser", "web.connecter",
  "web.ouverte", "web.rouvrir", "web.reprendreSur", "web.ouvrir", "web.activer", "web.actualiser",
  "web.titreOuvertes", "web.aucuneOuverte", "web.titreRecentes", "web.aucunDossier", "web.aucuneRecente",
  "web.titreRelais", "web.aucuneNote", "web.barreAria", "web.renommer", "web.verifier",
  "web.version", "web.ajouter", "web.masquer", "web.reprendreAutre", "web.reprendreChoix",
];

export function textesWebview(): Record<string, string> {
  return Object.fromEntries(CLES_WEBVIEW.map((c) => [c, TABLES[courante][c]]));
}
