# SPDX identifiers

lib/spdx.json contains only sorted short identifiers (including deprecated entries) from
[SPDX License List data v3.29.0](https://github.com/spdx/license-list-data/tree/v3.29.0/json),
published by SPDX from [license-list-XML](https://github.com/spdx/license-list-XML).
The source project [declared CC0-1.0](https://github.com/spdx/license-list-XML/commit/912cb3943b5e32de99e372dbe2df440e578362ef)
([dedication and fallback license](https://creativecommons.org/publicdomain/zero/1.0/)).
The generated repository refers users to its sources for terms. We retain provenance and
redistribute factual identifiers only. No license texts, templates, trademarks or publisher
code are bundled. Check upstream terms again before redistributing additional material.

To refresh, review the upstream release and terms, edit the pinned version in
`tools/update-spdx.mjs`, run `node tools/update-spdx.mjs` with network access,
review the JSON diff and risk rules, then run `npm test`. Scanning is offline.
Grammar follows [SPDX 2.3.1 Annex D](https://spdx.github.io/spdx-spec/v2.3.1/SPDX-license-expressions/).
Risk and policy rules are project heuristics, independent of SPDX.
