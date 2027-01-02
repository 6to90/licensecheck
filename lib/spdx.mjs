import { readFileSync } from "node:fs";

const data = JSON.parse(readFileSync(new URL("./spdx.json", import.meta.url), "utf8"));
export const dataVersion = data.version;
const index = ids => new Map(ids.map(id => [id.toLowerCase(), id]));
const licenses = index(data.licenses);
const exceptions = index(data.exceptions);
const ref = /^(?:DocumentRef-[A-Za-z0-9.-]+:)?LicenseRef-[A-Za-z0-9.-]+$/;
const permissive = new Set(["MIT", "ISC", "Apache-2.0", "0BSD", "BSD-2-Clause", "BSD-3-Clause",
  "Unlicense", "CC0-1.0", "CC-BY-3.0", "CC-BY-4.0", "BlueOak-1.0.0", "Python-2.0", "Zlib",
  "WTFPL", "PSF-2.0", "OFL-1.0", "OFL-1.1"]);

function canonical(token) {
  if (ref.test(token)) return token;
  const plus = token.endsWith("+");
  const id = licenses.get((plus ? token.slice(0, -1) : token).toLowerCase());
  if (!id || id.endsWith("+")) throw Error("invalid SPDX identifier");
  return id + (plus ? "+" : "");
}

export function riskOf(id) {
  let base;
  try { base = canonical(id.trim()).replace(/\+$/, ""); }
  catch { return 3; }
  if (permissive.has(base)) return 0;
  if (/^(LGPL|MPL|EPL|CDDL|CC-BY-SA)-/.test(base)) return 1;
  if (/^(A?GPL|SSPL|OSL|EUPL|CC-BY-NC)-/.test(base)) return 2;
  return 3;
}

export function parse(expression) {
  if (typeof expression !== "string" || expression.length > 4096 || /[^\x20-\x7e\t\r\n]/.test(expression))
    throw Error("invalid SPDX input");
  const tokens = expression.match(/[()]|[^\s()]+/g) ?? [];
  if (!tokens.length || tokens.length > 256) throw Error("SPDX token limit");
  let pos = 0;
  function group(op, next) {
    const terms = [next()];
    while (tokens[pos] === op) {
      pos++;
      terms.push(next());
    }
    return terms.length === 1 ? terms[0] : { op, terms };
  }
  const or = () => group("OR", and);
  const and = () => group("AND", atom);
  function atom() {
    const token = tokens[pos++] ?? "";
    if (token === "(") {
      const child = or();
      if (tokens[pos++] !== ")") throw Error("missing closing parenthesis");
      return child;
    }
    const id = canonical(token);
    let value = id;
    if (tokens[pos] === "WITH") {
      pos++;
      const exception = exceptions.get(tokens[pos++]?.toLowerCase());
      if (!exception) throw Error("invalid SPDX exception");
      value += " WITH " + exception;
    }
    return { id, value, risk: riskOf(id) };
  }
  const tree = or();
  if (pos !== tokens.length) throw Error("unexpected SPDX token");
  if (tree.op && normalize(tree).length > 4096) throw Error("normalized SPDX length limit");
  return tree;
}

export function normalize(node, parent) {
  if (!node.op) return node.value;
  const text = node.terms.map(t => normalize(t, node.op)).join(" " + node.op + " ");
  return parent === "AND" && node.op === "OR" ? "(" + text + ")" : text;
}

export function evaluate(node, leaf) {
  if (!node.op) return leaf(node);
  const combine = node.op === "AND" ? Math.max : Math.min;
  return combine(...node.terms.map(term => evaluate(term, leaf)));
}

export function exprRisk(expr) {
  try { return evaluate(parse(expr), term => term.risk); }
  catch { return 3; }
}
