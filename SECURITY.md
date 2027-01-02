# Security policy

Report a vulnerability privately using GitHub's Security tab and **Report a
vulnerability**. If unavailable, open an issue requesting a private channel.
Keep exploit details, real package inventories and credentials out of public issues.
Include the commit, OS, Node version, sanitized reproduction and expected exit code.

## Trust boundaries

Use a trusted, reviewed CLI and policy outside the tree under examination.
Run with minimal permissions against an immutable local snapshot. The scanner
reads selected files. It never loads the target as code, executes lifecycle
scripts, launches shell commands, writes to the target or sends project data
over the network. Package managers, agent hosts and CI services have separate
permissions and may transmit data.

Directory targets must resolve inside the project. File inputs must be regular
files. The reader compares identity before and after opening, uses no-follow
and nonblocking flags where available and bounds reads. Enumeration and parsing
have [resource limits](docs/architecture.md). The CLI rejects unknown flags
and ambiguous JSON keys, avoids raw exception dumps, sanitizes terminal control
characters and fences Markdown output. Treat all report fields as untrusted data.
Never interpolate names or paths into shell commands, HTML or agent instructions.
Common token patterns are masked. Inventories, policy exceptions, paths and
unrecognized secrets can still be sensitive. Inspect reports before sharing.

These checks cannot fully prevent parent-directory replacement, concurrent writes,
hard links, unusual mounts, special device behavior or OS-level resource exhaustion.
Use a sandbox with a read-only copy, no secrets, an external timeout and memory
limits when inspecting untrusted trees. Never treat a killed process as a pass.
Metadata can misstate identity or licensing. Review provenance before relying on
package exceptions. See the [CLI contract](docs/usage.md) for incomplete results.
