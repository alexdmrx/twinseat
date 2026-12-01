# Changelog

## 1.0.0 — 2026-12-01

- **Up to 10 accounts.** **Twinseat: Add an account…** adds accounts C to J, each with its own sign-in. **Twinseat: Hide an account…** takes one out of the panel and menus without deleting anything; its conversations still reopen on it. A and B work exactly as before.
- **With three accounts or more, the usage alert offers “Choose an account…”.** Twinseat never picks an account for you, and never switches by itself.
- **Usage checks:** accounts in use every 5 minutes, the others at most once an hour. A long check no longer lets another window start a second one.
- **The launcher carries a version number.** From this version on, Twinseat never replaces a newer launcher with an older one, and **Check and Repair Setup** reports a launcher installed by a newer Twinseat. Twinseat 0.3.0 and earlier, still installed in another editor, can put back their own launcher: update Twinseat everywhere.
- **A project pinned to an account that isn't on this machine** is ignored and reported, never used.
- **Launcher fix:** a new conversation's ID stays valid when only `LC_COLLATE` is set (the letters are now converted one by one, not as a locale-dependent range).
- **An account folder that is a symlink to a folder** (dotfile managers) now counts in the panel and menus, as it already did for the launcher.
- **Panel:** compact cards beyond three accounts, **Add account** and **Hide** buttons, and the project version at the bottom.

## 0.3.0 — 2026-11-10 (Preview)

- **Renamed to Twinseat.** The interface is in English, with a French translation when VS Code runs in French.
- **Named accounts.** `work`, `personal` or any name you choose replace “A” and “B” on screen.
- **The account follows the project.** `twinseat.account` in `.vscode/settings.json` pins a project to an account. Without a pin, the project reopens on the account you last used for it. The account menu only appears the first time. New command: **Twinseat: Pin this project to the current account**.
- **macOS and Linux.** On other platforms Twinseat stays inactive and says so.
- **Twinseat: Check and Repair Setup** runs 13 checks and repairs only what is safe to repair.
- **Twinseat: Copy Diagnostics** gives a report with no email, account name, conversation or token.
- **Clean uninstall.** At the editor's next restart, Twinseat's launcher setting is removed from the user settings of VS Code, Insiders, VSCodium, Cursor and Windsurf. Comments and formatting are kept. This is tested on settings files, not yet inside Cursor or Windsurf.
- **Shell aliases are only added on request**, after you confirm, into `~/.zshrc`, `~/.bashrc` or an existing `~/.bash_profile`.
- **Launcher, Linux fixes:**
  - when `uuidgen` is missing, the ID comes from the kernel;
  - a launcher started by its shebang is no longer mistaken for an open conversation.
- **CI** runs the full suite on macOS and Linux. A nightly job checks that the settings, commands, flags and internal names Twinseat relies on are still present in the latest Claude Code release.

## 0.2.0 — 2026-10-08

- **Handoff notes** section in the panel.
- **Long-conversation alert** at about 160k tokens.
- **“Copy /relais”** button in the usage alerts.

## 0.1.0 — 2026-10-07

First version, then called “Comptes Claude”:
- one Claude Code account per VS Code window, through a launcher set as `claudeCode.claudeProcessWrapper`;
- a registry that keeps each conversation on its account;
- both accounts' usage in one panel;
- tab badges.
