import { opendirSync, realpathSync } from "node:fs";
import { join, relative, sep, isAbsolute } from "node:path";
import { exists, json, object, read } from "./files.mjs";
import { analyze } from "./evidence.mjs";
import { compile } from "./policy.mjs";

export const clean = text => text
  .replace(/(?:gh[pousr]_|github_pat_|npm_|\bsk-)[A-Za-z0-9_-]{20,}|AKIA[A-Z0-9]{16}/g, "[redacted]")
  .replace(/[\x00-\x1f\x7f-\x9f\u2028-\u202e\u2066-\u2069]/g, "?");
const types = ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"];
const limit = Error("scan limit");

// Prefer the exact entry when two differently cased names coexist.
function installedName(dir, names, expected) {
  if (names.includes(expected)) return expected;
  return names.find(name => name.toLowerCase() === expected && exists(join(dir, expected)));
}

export function inspect(input, engine = compile()) {
  const root = realpathSync.native(input);
  const modules = join(root, "node_modules");
  if (!exists(modules)) throw Error("no node_modules");
  const pathOf = path => relative(root, path).split(sep).join("/") || ".";
  const packages = [], errors = [];
  const seen = new Set();
  const installed = new Set();
  const found = new Map();
  const budget = { bytes: 128 * 1024 * 1024, entries: 250000, output: 32 * 1024 * 1024 };
  const scope = { mode: "installed", root: ".", managers: [], duplicates: 0 };
  let manifest = {}, lock = {};

  function issue(path, reason, source) {
    if (errors.length >= 1000) throw limit;
    errors.push({ path: clean(pathOf(path)), reason, source: source && clean(source) });
  }
  function resolve(path) {
    const real = realpathSync.native(path);
    const rel = relative(root, real);
    if (isAbsolute(rel) || rel === ".." || rel.startsWith(".." + sep)) throw Error("outside root");
    return real;
  }
  function list(dir) {
    const handle = opendirSync(dir);
    const names = [];
    try {
      for (let entry; (entry = handle.readSync());) {
        if (--budget.entries < 0) throw limit;
        if (entry.name.includes("\ufffd")) throw Error("unsupported filename");
        names.push(entry.name);
      }
    } finally { handle.closeSync(); }
    return names.sort();
  }
  function attempt(path, fn, source) {
    try { fn(); }
    catch (e) {
      if (e === limit) throw e;
      issue(path, "unreadable, unsafe or unsupported entry", source);
    }
  }
  function visit(path, depth, directName) {
    const dir = resolve(path);
    if (directName) installed.add(directName);
    const direct = directName ? types.filter(key => Object.hasOwn(manifest[key] ?? {}, directName)) : [];
    const previous = found.get(dir);
    if (previous) {
      scope.duplicates++;
      for (const t of direct) if (!previous.direct.includes(t)) previous.direct.push(t);
      return;
    }
    if (found.size >= 20000 || depth > 64) throw limit;
    const names = list(dir);
    const entry = { path: clean(pathOf(dir)), direct };
    found.set(dir, entry);
    const priorErrors = errors.length;
    const report = (reason, source) => issue(dir, reason, source);
    if (entry.path !== pathOf(dir)) report("ambiguous package path");
    let pkg;
    try { pkg = json(read(join(dir, "package.json"), 1024 * 1024, budget)); }
    catch { report("invalid or unreadable package.json"); }
    const fallback = pathOf(dir).replace(/^node_modules\//, "");
    const valid = s => typeof s === "string" && s.length <= 256 && s.trim() && clean(s) === s;
    if (pkg && (!valid(pkg.name) || !valid(pkg.version))) report("missing or invalid package identity");
    entry.name = valid(pkg?.name) ? pkg.name : clean(fallback);
    entry.version = valid(pkg?.version) ? pkg.version : "?";
    const locked = Object.hasOwn(lock, pathOf(dir)) ? lock[pathOf(dir)] : undefined;
    const { tree, ...details } = analyze(dir, names, pkg ?? {}, locked, budget, report);
    if (!pkg) {
      details.license = "UNPARSEABLE package.json";
      details.risk = 3;
    }
    Object.assign(entry, details, engine.decide(entry.name, entry.version, pkg && tree));
    if (errors.length !== priorErrors && entry.status !== "VIOLATION") entry.status = "INDETERMINATE";
    if ((budget.output -= JSON.stringify(entry).length) < 0) throw limit;
    packages.push(entry);
    const nested = installedName(dir, names, "node_modules");
    if (nested) walk(join(dir, nested), depth + 1);
  }
  function walk(path, depth) {
    if (depth > 64) throw limit;
    const dir = resolve(path);
    if (seen.has(dir)) { scope.duplicates++; return; }
    seen.add(dir);
    const names = list(dir);
    const pnpm = installedName(dir, names, ".pnpm");
    for (const name of names) {
      const item = join(dir, name);
      if (name === pnpm) {
        attempt(item, () => {
          const store = resolve(item);
          const keys = list(store);
          const hoisted = installedName(store, keys, "node_modules");
          for (const key of keys) {
            if (key === "lock.yaml" || key.startsWith(".")) continue;
            const slot = join(store, key);
            attempt(slot, () => walk(key === hoisted ? slot : join(resolve(slot), "node_modules"), depth + 1));
          }
        });
      } else if (name.startsWith("@")) {
        attempt(item, () => {
          const group = resolve(item);
          for (const part of list(group)) {
            const child = join(group, part);
            attempt(child, () => visit(child, depth, depth === 0 && name + "/" + part));
          }
        });
      } else if (!name.startsWith(".")) {
        attempt(item, () => visit(item, depth, depth === 0 && name));
      }
    }
  }
  function workspace(pattern) {
    if (typeof pattern !== "string" || !pattern || pattern.length > 512) throw Error("unsupported workspace");
    let dirs = [root];
    for (const segment of pattern.replace(/^\.\//, "").split("/")) {
      if (segment !== "*" && (!/^[\w@.-]+$/.test(segment) || segment === "." || segment === ".."))
        throw Error("unsupported workspace pattern");
      const next = [];
      for (const dir of dirs) {
        const parts = segment === "*" ? list(dir).filter(s => !s.startsWith(".") && s !== "node_modules") : [segment];
        for (const part of parts) {
          if (next.length >= 2000) throw limit;
          next.push(resolve(join(dir, part)));
        }
      }
      dirs = next;
    }
    for (const dir of dirs) {
      const nm = join(dir, "node_modules");
      if (exists(nm)) walk(nm, 1);
    }
  }

  try {
    for (const file of [".pnp.cjs", ".pnp.js", ".pnp.loader.mjs", "package.json", "package-lock.json", "pnpm-lock.yaml", "yarn.lock", "pnpm-workspace.yaml"]) {
      const path = join(root, file);
      attempt(path, () => {
        if (!exists(path)) return;
        if (file.startsWith(".pnp")) return issue(path, "unsupported Yarn PnP");
        if (file === "package.json") {
          manifest = json(read(path, 1024 * 1024, budget));
          for (const key of types) {
            if (!Object.hasOwn(manifest, key)) continue;
            const deps = manifest[key];
            if (!object(deps) || Object.values(deps).some(spec => typeof spec !== "string"))
              issue(path, "invalid dependency map", key);
          }
          return;
        }
        scope.managers.push(file);
        if (file === "package-lock.json") {
          const data = json(read(path, 16 * 1024 * 1024, budget));
          if (data.lockfileVersion === 1) return;
          if ([2, 3].includes(data.lockfileVersion) && object(data.packages)) {
            lock = data.packages;
            if (!Object.values(lock).every(object)) issue(path, "invalid npm lock entry");
          } else issue(path, "invalid or unsupported npm lock index");
        }
        if (file === "pnpm-workspace.yaml") issue(path, "YAML workspace discovery unsupported");
      });
    }
    attempt(modules, () => walk(modules, 0));
    if (object(manifest.dependencies)) {
      for (const name of Object.keys(manifest.dependencies)) {
        if (!installed.has(name) && !(Object.hasOwn(manifest.optionalDependencies ?? {}, name) &&
            typeof manifest.optionalDependencies[name] === "string"))
          issue(root, "missing direct dependency", name.slice(0, 256));
      }
    }
    if (Object.hasOwn(manifest, "workspaces")) {
      const patterns = manifest.workspaces?.packages ?? manifest.workspaces;
      if (!Array.isArray(patterns) || patterns.length > 100) issue(root, "invalid workspaces");
      else for (const pattern of patterns) {
        const source = typeof pattern === "string" && /^[\w@.*\/-]{1,512}$/.test(pattern) && !pattern.startsWith("/") ? pattern : "workspaces";
        attempt(root, () => workspace(pattern), source);
      }
    }
  } catch (e) {
    if (e !== limit) throw e;
    errors.push({ path: ".", reason: "scan limit exceeded" });
  }
  return { scope, packages, errors };
}

export const scan = root => inspect(root).packages;
