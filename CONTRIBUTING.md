# Contributing

Use a current Node.js release and npm. Windows tests need symlink support. The CLI targets Node 18+
and has no build step or runtime dependencies. A checkout needs no npm install.

```sh
npm test
node licensecheck.mjs --help
node tools/bench.mjs
```

The regression suite checks the legacy interface, parser, policy, filesystem,
CLI, offline tarball install and skill contract. Benchmarks create and remove
synthetic packages in a temporary directory. Compare on the same machine.
See [RC.2 validation](docs/rc2/README.md) for opt-in network, client and
package manager checks. The public release corpus is isolated test data.
Never install it in the CLI or run dependency scripts from it.

- Reproduce a bug with the smallest sanitized fixture. Include expected and
  actual status, exit code and affected version.
- Add regression coverage to test/ and preserve the original assertions.
  Keep generated input seeds and failure cases reproducible.
- Check packaged files, help, examples and migration notes after CLI changes.
  A schema break needs a new version. Keep runtime execution offline.
- For SPDX updates follow [the refresh procedure](SPDX-DATA.md). Explain changes
  in risk classification independently of upstream identifier changes.
- Report security issues [privately](SECURITY.md).
