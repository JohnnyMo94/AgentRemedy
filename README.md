# AgentRemedy

Find out what changed between two runs of Codex or Claude Code. AgentRemedy checks the current terminal environment locally, without starting MCP servers.

## Try it from source

Use Node.js 22.18+ or 24 and npm. The package is not published to npm.

    git clone https://github.com/JohnnyMo94/AgentRemedy.git
    cd AgentRemedy
    npm ci
    npm run build
    node dist/cli.mjs scan
    node dist/cli.mjs snapshot before.json

After changing shells, updating tools or editing your configuration, run these from the same directory.

    node dist/cli.mjs diff before.json
    node dist/cli.mjs report

If npx changes from found to missing, check the current shell's PATH before reinstalling anything. A changed check is evidence to investigate, not proof of the cause. Snapshots never overwrite existing files. Compare only trusted snapshots.

## Scope and privacy

- Checks Node version, OS, architecture and nine command names on PATH. Finding an executable does not prove it works.
- Parses Codex config.toml under CODEX_HOME (default ~/.codex) and ~/.claude.json for Claude Code. Checks top-level mcp_servers and mcpServers respectively. No project overrides or full schema validation.
- Numbers servers in configuration order. Reordering can change comparisons. Relative commands and remote endpoints remain unchecked. Missing Codex env_vars are counted.
- Snapshots contain a timestamp and diagnostic results. Markdown reports omit paths, server names, arguments, URLs and environment values. Review reports before sharing. Keep snapshots out of Git.
- No automatic repairs, desktop process inspection or connectivity probes.

## Development

Run npm test and npm run build before submitting a change. Include a synthetic regression case and avoid real credentials or personal configuration in issues and tests. Initial local tests ran on Windows.

[MIT license](LICENSE)

## Reading a scan

Green **OK** marks a successful check. Yellow **WARN** flags missing environment variables. Red **FAIL** marks invalid or unreadable configuration and missing MCP commands. **SKIP** covers disabled or unchecked servers. **INFO** includes optional tools absent from PATH and server counts. The summary counts rows, not unique problems. MCP numbers follow configuration order.

Run `node dist/cli.mjs scan --no-color` for plain output. Colors are automatic in interactive terminals. Set NO_COLOR=1 to suppress them or FORCE_COLOR=1 to preview them in a pipeline. Markdown reports always stay plain. Findings are advisory and do not change the process exit code.
