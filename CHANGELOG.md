# Changelog

## 2.0.0-rc.2 — unreleased

- Fixed nested discovery on case-insensitive volumes and rejected lock evidence
  from mismatched identities or unsupported lock formats.
- Added Windows and macOS CI, independent public release comparisons, repeated
  performance measurements and real package manager fault tests.
- Added an explicit project skill installer and stricter checks on supplied
  comparison reports. See [validation evidence](docs/rc2/README.md).

## 2.0.0-rc.1 — unreleased

- Added bounded installed-tree scanning, root dependency groups, workspace checks,
  explicit evidence, source conflicts and a versioned JSON report.
- Added SPDX 3.29.0 identifiers, expression normalization, term-level policy,
  strict mode, exceptions, Markdown output and an optional agent skill.
- Fixed silent scan omissions, reads through out-of-root links, permissive suffix
  matches, unchecked WITH operands and masked conjunction violations.
- Incomplete scans now return nonzero. Invalid flags and policy files are
  rejected. The old JSON array remains available. Read the
  [migration notes](docs/usage.md) before adopting the release candidate.

## 0.2.0

Previous release with a single-file CLI, nested traversal, expression risk
classification and CLI regression tests.
