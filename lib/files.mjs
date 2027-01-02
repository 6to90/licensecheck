import { closeSync, constants, fstatSync, lstatSync, openSync, readSync } from "node:fs";

const decoder = new TextDecoder("utf8", { fatal: true });
export function exists(path) {
  try { lstatSync(path); return true; }
  catch (e) {
    if (e.code === "ENOENT") return false;
    throw e;
  }
}

export function read(path, limit, budget) {
  const before = lstatSync(path);
  if (!before.isFile()) throw Error("expected regular file");
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.dev !== before.dev || stat.ino !== before.ino) throw Error("file replaced");
    if (stat.size > limit || (budget && (budget.bytes -= stat.size) < 0)) throw Error("file budget exceeded");
    const buffer = Buffer.alloc(stat.size + 1);
    let n = 0;
    while (n < buffer.length) {
      const size = readSync(fd, buffer, n, buffer.length - n, null);
      if (!size) break;
      n += size;
    }
    if (n !== stat.size || fstatSync(fd).mtimeMs !== stat.mtimeMs) throw Error("file changed");
    return decoder.decode(buffer.subarray(0, n));
  } finally {
    closeSync(fd);
  }
}

export function object(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function json(text) {
  const data = JSON.parse(text);
  if (!object(data)) throw Error("expected object");
  // JSON.parse keeps only the last occurrence of a key. Reject ambiguous declarations.
  const stack = [];
  for (const [token] of text.matchAll(/"(?:[^"\\]|\\.)*"\s*:?|[{}\[\]]/g)) {
    if (token === "{" || token === "[") {
      if (stack.length >= 64) throw Error("JSON nesting limit");
      stack.push(new Set());
    } else if (token === "}" || token === "]") stack.pop();
    else if (token.endsWith(":")) {
      const key = JSON.parse(token.slice(0, -1));
      const keys = stack.at(-1);
      if (keys.has(key)) throw Error("duplicate key");
      keys.add(key);
    }
  }
  return data;
}
