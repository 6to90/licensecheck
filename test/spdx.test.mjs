import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse, normalize, exprRisk, riskOf } from "../lib/spdx.mjs";
import { compile } from "../lib/policy.mjs";

test("canonical SPDX list, syntax boundaries and exception placement", () => {
  const data = JSON.parse(readFileSync(new URL("../lib/spdx.json", import.meta.url)));
  for (const id of data.licenses) assert.equal(normalize(parse(id.toLowerCase())), id);
  for (const id of data.exceptions) assert.equal(normalize(parse("MIT WITH " + id)), "MIT WITH " + id);
  assert.equal(riskOf("MIT-XCustom"), 3);
  assert.equal(exprRisk("MIT WITH bogus"), 3);
  for (const input of ["MIT WITH bogus", "MIT WITH", "(MIT) WITH LLVM-exception", "MIT OR OR", "MIT OR typo",
    "MIT and ISC", "MIT +", "MIT++", "GPL-2.0++", "LicenseRef-a+", "MIT\0", "(".repeat(5000), "MIT OR ".repeat(128) + "MIT"])
    assert.throws(() => parse(input), input);
  assert.equal(normalize(parse("((mit OR DocumentRef-v:LicenseRef-a))AND(ISC)")), "(MIT OR DocumentRef-v:LicenseRef-a) AND ISC");
});

test("seed 6302, differential tree evaluation and normalization", () => {
  let seed = 6302;
  const random = n => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % n;
  function generate(depth) {
    if (!depth || random(5) === 0) {
      const i = random(4);
      return [["MIT", "MPL-2.0", "GPL-2.0+", "LicenseRef-X"][i], i];
    }
    const [a, x] = generate(depth - 1), [b, y] = generate(depth - 1);
    return random(2) ? ["(" + a + " AND " + b + ")", Math.max(x,y)] : ["(" + a + " OR " + b + ")", Math.min(x,y)];
  }
  for (let i = 0; i < 500; i++) {
    const [input, risk] = generate(5);
    const norm = normalize(parse(input));
    assert.equal(normalize(parse(norm)), norm);
    assert.equal(exprRisk(norm), risk, input);
  }
});

test("all pairs of policy outcomes and AND precedence", () => {
  const { decide } = compile();
  const inputs = ["MIT", "MPL-2.0", "GPL-3.0", "LicenseRef-X"];
  const expected = ["PASS", "WARNING", "VIOLATION", "WARNING"];
  const status = s => decide("a","1",parse(s)).status;
  for (const [i,a] of inputs.entries()) for (const [j,b] of inputs.entries()) {
    const x = expected.indexOf(expected[i]), y = expected.indexOf(expected[j]);
    assert.equal(status(a + " AND " + b), expected[Math.max(x,y)]);
    assert.equal(status(a + " OR " + b), expected[Math.min(x,y)]);
    assert.equal(status(a + " OR " + b + " AND GPL-3.0"), expected[x]);
  }
});

test("policy overrides, strict, exact exceptions and invalid config", () => {
  const { decide } = compile({ allow: ["MIT"], deny: ["ISC"], warn: ["Apache-2.0"], exceptions: [{name:"x",version:"2",license:"ISC"}] });
  assert.equal(decide("x","2",parse("ISC")).reasons[0].status, "VIOLATION");
  assert.equal(decide("x","2",parse("ISC")).status, "PASS");
  assert.equal(decide("x","1",parse("ISC")).status, "VIOLATION");
  assert.equal(decide("y","1",parse("MIT OR ISC")).status, "PASS");
  assert.equal(decide("y","1",parse("BSD-2-Clause")).status, "VIOLATION");
  assert.equal(decide("y","1",parse("Apache-2.0")).status, "WARNING");
  assert.equal(compile({strict:true}).decide("x","1",null).status, "VIOLATION");
  for (const bad of [{allow:[]}, {deny:["fake"]}, {warn:["MIT"],allow:["mit"]}, {unknown:"ignore"}, {strict:1},
    JSON.parse('{"__proto__":true}'), {exceptions:[{}]}, {allow:["MIT OR ISC"]}]) assert.throws(() => compile(bad));
});

test("explicit grants are exact, restrictions also cover modified terms", () => {
  for (const term of ["MIT+", "MIT WITH LLVM-exception"]) {
    const tree = parse(term);
    assert.equal(compile({allow:["MIT"]}).decide("a","1",tree).status, "VIOLATION");
    assert.equal(compile({deny:["MIT"]}).decide("a","1",tree).status, "VIOLATION");
    assert.equal(compile({allow:[term]}).decide("a","1",tree).status, "PASS");
  }
});
