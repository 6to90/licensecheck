import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const version = "3.29.0";
async function ids(list, key) {
  const url = "https://raw.githubusercontent.com/spdx/license-list-data/v" + version + "/json/" + list + ".json";
  const response = await fetch(url);
  assert.ok(response.ok, response.statusText);
  const data = await response.json();
  assert.equal(data.licenseListVersion, version);
  const values = data[list].map(item => item[key]).sort();
  assert.ok(values.length && values.every(id => typeof id === "string" && /^[A-Za-z0-9.-]+\+?$/.test(id)));
  assert.equal(new Set(values.map(x => x.toLowerCase())).size, values.length);
  return values;
}
const licenses = await ids("licenses", "licenseId");
const exceptions = await ids("exceptions", "licenseExceptionId");
writeFileSync(new URL("../lib/spdx.json", import.meta.url), JSON.stringify({ version, licenses, exceptions }, null, 2) + "\n");
console.log(version, licenses.length, exceptions.length);
