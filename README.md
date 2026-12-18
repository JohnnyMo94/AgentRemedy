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
- Numbers servers in configuration order. Reordering can change comparisons. Relative commands require an accessible absolute cwd. Remote connections are never tested.
- Snapshots contain a timestamp and diagnostic results. Markdown reports omit paths, server names, arguments, URLs and environment values. Review reports before sharing. Keep snapshots out of Git.
- No automatic repairs, desktop process inspection or connectivity probes.

## Development

Run npm test and npm run build before submitting a change. Include a synthetic regression case and avoid real credentials or personal configuration in issues and tests. Initial local tests ran on Windows.

[MIT license](LICENSE)

## Reading a scan

Green **OK** marks a successful check. Yellow **WARN** flags missing environment variables. Red **FAIL** marks invalid or unreadable configuration and missing MCP commands. **SKIP** covers disabled or unchecked servers. **INFO** includes optional tools absent from PATH and server counts. The summary counts rows, not unique problems. MCP numbers follow configuration order.

Run `node dist/cli.mjs scan --no-color` for plain output. Colors are automatic in interactive terminals. Set NO_COLOR=1 to suppress them or FORCE_COLOR=1 to preview them in a pipeline. Markdown reports always stay plain. Findings are advisory and do not change the process exit code.

## Investigate MCP problems

Run `node dist/cli.mjs mcp` to hide the general tool inventory. Use `scan` for the same checks alongside PATH results. For example, a server with a missing executable and one unresolved environment reference produces two separate findings.

    FAIL  MCP #1               missing
    WARN  MCP #1 unset vars    1

Find the first server in the corresponding configuration. Verify the executable in the same shell that starts the agent, check its working directory, then review the variable references. Rerun the command after making changes. Save a new snapshot when changing AgentRemedy versions because new checks add rows to older baselines.

| Area | Static checks |
| --- | --- |
| Local commands | Executable lookup, absolute working directory, string arguments and environment maps |
| Transport | Conflicting command and URL, malformed HTTP(S) URL, embedded credentials and plain HTTP outside common loopback hosts |
| [Codex](https://developers.openai.com/codex/mcp/) | Local env_vars, bearer_token_env_var and env_http_headers. Remote sources stay unchecked. |
| [Claude Code](https://code.claude.com/docs/en/mcp) | Simple variable references in command, args, env, URL and headers. References with a default do not count as missing. |

These checks use the current process environment. They do not replicate client-specific PATH overrides, expand templates, validate credentials, start subprocesses or test endpoint availability. Template commands and URLs remain unchecked. A missing variable may be optional. Local server names, environment values and raw endpoints are excluded from findings.
