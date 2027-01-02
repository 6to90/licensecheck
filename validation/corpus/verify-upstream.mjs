// Opt-in network check. Never replace the reference observations on a mismatch.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const sources = JSON.parse(readFileSync(new URL("upstream.json", import.meta.url)));
assert.ok(sources.length >= 30);
for (const {repo, ref, path, sha256, license} of sources) {
  assert.match(repo, /^[\w.-]+\/[\w.-]+$/);
  assert.match(ref, /^[a-f0-9]{40}$/);
  const endpoint = "repos/" + repo + "/license?ref=" + ref;
  const response = JSON.parse(execFileSync("gh", ["api", "--hostname", "github.com", endpoint]));
  assert.equal(response.path, path, repo);
  assert.equal(response.license.spdx_id, license, repo);
  const digest = createHash("sha256").update(Buffer.from(response.content,"base64")).digest("hex");
  assert.equal(digest, sha256, repo);
  console.log(repo, ref, license, digest);
}
