// Version du projet : cinq nombres dans le fichier VERSION, à la racine de l'extension.
// Elle avance d'un cran à chaque push (VERSIONS.md en garde la liste). Sans vscode.
import * as fs from "node:fs";
import * as path from "node:path";

const FORME = /^\d+(\.\d+){4}$/;

/** La version, ou undefined si le fichier manque ou n'a pas exactement cinq nombres. */
export function versionTwinseat(racine = path.join(__dirname, "..")): string | undefined {
  try {
    const v = fs.readFileSync(path.join(racine, "VERSION"), "utf8").trim();
    return FORME.test(v) ? v : undefined;
  } catch {
    return undefined;
  }
}
