import { copyFileSync, constants, lstatSync, mkdirSync, realpathSync } from "node:fs";
import { join } from "node:path";

const [client, project = ".", ...extra] = process.argv.slice(2);
const clients = new Map([["codex",".agents"],["claude",".claude"],["cursor",".cursor"]]);
try {
  if (!clients.has(client) || extra.length) throw Error();
  let dir = realpathSync(project);
  for (const name of [clients.get(client), "skills"]) {
    dir = join(dir, name);
    try { mkdirSync(dir); }
    catch (e) {
      if (e.code !== "EEXIST" || !lstatSync(dir).isDirectory()) throw e;
    }
  }
  dir = join(dir, "licensecheck-audit");
  mkdirSync(dir);
  mkdirSync(join(dir,"scripts"));
  for (const file of ["scripts/compare.mjs","SKILL.md"]) {
    copyFileSync(new URL("../skills/licensecheck-audit/"+file,import.meta.url), join(dir,file), constants.COPYFILE_EXCL);
  }
  console.log("Installed licensecheck-audit for " + client);
} catch (e) {
  console.error("Usage: node tools/install-skill.mjs codex|claude|cursor [project]");
  console.error("Check project permissions and existing skill paths. Existing installations are never replaced.", e.code ?? "");
  process.exitCode = 2;
}
