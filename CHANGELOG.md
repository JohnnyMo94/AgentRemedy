# Changelog

## [0.1.0](https://github.com/JohnnyMo94/AgentRemedy/releases/tag/v0.1.0) — 2026-12-18

First public release of AgentRemedy. Run `npx agentremedy@0.1.0 scan` with Node.js 22.18 or later and npm.

### Added

- `scan` checks the current shell for developer tools and parses Codex and Claude Code user configuration. Findings include status labels, totals and suggested next steps.
- `mcp` focuses on server commands, arguments, working directories, environment references and HTTP configuration. Reports omit raw server names, endpoints and credential values.
- `snapshot` saves a local baseline without overwriting an existing file. `diff` compares a trusted baseline with the current environment.
- `report` produces plain Markdown for issue reports. Review the output before sharing.
- The CLI supports `--no-color` and `NO_COLOR`. GitHub Actions covers Linux, Windows and macOS with Node.js 22.18 and 24.

### Known limitations

Checks are static. AgentRemedy does not start MCP servers, test connectivity, apply repairs or inspect desktop processes. Server numbers follow configuration order, so reordering entries can affect comparisons. Diagnostic findings are advisory and do not by themselves change the exit code.

[Package on npm](https://www.npmjs.com/package/agentremedy/v/0.1.0) · [Usage](README.md) · [Security policy](SECURITY.md)
