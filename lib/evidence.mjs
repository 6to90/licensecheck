import { basename, dirname, join } from "node:path";
import { parse, normalize, evaluate } from "./spdx.mjs";
import { read } from "./files.mjs";

function declaration(value) {
  const single = item => {
    const text = typeof item === "string" ? item : item?.type;
    if (typeof text !== "string" || !text.trim() || text.length > 4096) throw Error("invalid license");
    return text.trim();
  };
  if (!Array.isArray(value)) return single(value);
  if (!value.length || value.length > 64) throw Error("invalid legacy licenses");
  return value.map(item => normalize(parse(single(item)))).join(" OR ");
}

export function licenseOf(pkg) {
  return declaration(pkg.license ?? pkg.licenses ?? "UNKNOWN");
}

export function analyze(dir, names, pkg, locked, budget, issue) {
  const evidence = [];
  const expressions = new Set();
  let tree, label, hasNoticeTag = false;
  function add(source, value) {
    try {
      const raw = declaration(value);
      if (/^(UNLICENSED|UNKNOWN|PROPRIETARY|CUSTOM|NONE|NOASSERTION|SEE LICENSE IN [\w.-]+)$/i.test(raw)) {
        label ??= raw;
        evidence.push({ source, license: raw });
        expressions.add(raw.toUpperCase());
        return;
      }
      const parsed = parse(raw);
      const license = normalize(parsed);
      expressions.add(license);
      evidence.push({ source, license });
      if (/^NOTICE(?:[._-]|$)/i.test(source)) hasNoticeTag = true;
      else tree ??= parsed;
    } catch {
      evidence.push({ source, invalid: true });
      issue("invalid license declaration", source);
    }
  }
  for (const key of ["license", "licenses"]) {
    if (Object.hasOwn(pkg, key)) add("package.json#" + key, pkg[key]);
  }
  if (locked && typeof locked === "object") {
    const parent = basename(dirname(dir));
    const installed = parent.startsWith("@") ? parent + "/" + basename(dir) : basename(dir);
    const name = Object.hasOwn(locked, "name") ? locked.name : installed;
    if (Object.hasOwn(locked, "link") && locked.link !== false) issue("unexpected lock link at package target", "package-lock.json");
    else if (locked.version !== pkg.version) issue("lock version mismatch", "package-lock.json");
    else if (name !== pkg.name) issue("lock name mismatch", "package-lock.json");
    else if (Object.hasOwn(locked, "license")) add("package-lock.json#license", locked.license);
  }
  const files = names.filter(name => /^(LICENSE|LICENCE|COPYING|NOTICE)(?:[._-]|$)/i.test(name));
  if (files.length > 16) issue("too many evidence files");
  for (const file of files.slice(0, 16)) {
    try {
      const text = read(join(dir, file), 512 * 1024, budget);
      const tags = [...text.matchAll(/^[ \t]*SPDX-License-Identifier:[ \t]*(.*)$/gmi)];
      if (tags.length > 8) issue("too many SPDX tags", file);
      for (const tag of tags.slice(0, 8)) add(file, tag[1]);
      if (!tags.length) evidence.push({ source: file });
    } catch { issue("unreadable evidence", file); }
  }
  if (hasNoticeTag && !tree) issue("NOTICE alone cannot establish package license");
  if (expressions.size > 1) issue("conflicting license evidence");
  return {
    tree, evidence,
    license: tree ? normalize(tree) : label ?? "UNKNOWN",
    risk: tree ? evaluate(tree, t => t.risk) : 3,
  };
}
