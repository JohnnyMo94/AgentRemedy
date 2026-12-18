# AgentRemedy

![AgentRemedy — Local diagnostics for Codex and Claude Code](https://raw.githubusercontent.com/JohnnyMo94/AgentRemedy/main/banner.svg)

[![CI](https://github.com/JohnnyMo94/AgentRemedy/actions/workflows/ci.yml/badge.svg)](https://github.com/JohnnyMo94/AgentRemedy/actions/workflows/ci.yml)
[![Node.js](https://img.shields.io/badge/Node.js-22.18%2B-55F2BD?labelColor=091525)](https://github.com/JohnnyMo94/AgentRemedy/blob/main/package.json)
[![License](https://img.shields.io/badge/License-MIT-66BAFF?labelColor=091525)](https://github.com/JohnnyMo94/AgentRemedy/blob/main/LICENSE)

**An MCP server worked yesterday. What changed?** AgentRemedy compares your current shell with a saved baseline and points you to the configuration, executable or environment variable worth checking first. Everything runs locally.

[Quick start](#quick-start) · [Commands](#commands) · [MCP troubleshooting](#investigate-mcp-problems) · [Privacy](#scope-and-privacy) · [Visual identity](https://github.com/JohnnyMo94/AgentRemedy/blob/main/BRAND.md)

## A diagnosis in two lines

Suppose you switch terminals and a Codex tool disappears. A comparison might show the following changes.

```text
FAIL  codex.mcp.1        found -> missing
WARN  codex.mcp.1.unset  0 -> 1
```

Check whether the first server’s command is on the new shell’s PATH. Then check which variable in its `env_vars` list is missing. Both findings can come from the same shell change.

## Quick start

Use Node.js 22.18+ and npm. Run a scan in the terminal you want to diagnose.

```sh
npx agentremedy scan
npx agentremedy mcp
```

To compare two environments, run `npx agentremedy snapshot before.json` in the first shell and `npx agentremedy diff before.json` in the second from the same directory. To use the exact same version for both commands, specify `npx agentremedy@0.1.0` instead of `npx agentremedy`.

### Build from source

```sh
git clone https://github.com/JohnnyMo94/AgentRemedy.git
cd AgentRemedy
npm ci
npm run build
node dist/cli.mjs scan
```

Save a baseline while your setup works. After an update or a shell change, run the comparison from the same directory.

```sh
node dist/cli.mjs snapshot before.json
# After the change
node dist/cli.mjs diff before.json
```

## Commands

| Run from the repository root | Result |
| --- | --- |
| `node dist/cli.mjs scan` | Inspect tools, agent configuration and MCP servers. |
| `node dist/cli.mjs mcp` | Focus on server settings and suggested fixes. |
| `node dist/cli.mjs snapshot before.json` | Save a baseline without overwriting an existing file. |
| `node dist/cli.mjs diff before.json` | Show added, removed and changed checks. |
| `node dist/cli.mjs report` | Generate a Markdown report for review before sharing. |

Compare only trusted snapshots. A changed check is a clue, not proof of the cause.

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

## Scope and privacy

- Checks Node version, OS, architecture and nine command names on PATH. Finding an executable does not prove it works.
- Parses Codex config.toml under CODEX_HOME (default ~/.codex) and ~/.claude.json for Claude Code. Checks top-level mcp_servers and mcpServers respectively. No project overrides or full schema validation.
- Numbers servers in configuration order. Reordering can change comparisons. Relative commands require an accessible absolute cwd. Remote connections are never tested.
- Snapshots contain a timestamp and diagnostic results. Markdown reports omit paths, server names, arguments, URLs and environment values. Review reports before sharing. Keep snapshots out of Git.
- No automatic repairs, desktop process inspection or connectivity probes.

## Contributing

Read the [contribution guide](https://github.com/JohnnyMo94/AgentRemedy/blob/main/CONTRIBUTING.md) and [code of conduct](https://github.com/JohnnyMo94/AgentRemedy/blob/main/CODE_OF_CONDUCT.md). [Report a bug or suggest a feature](https://github.com/JohnnyMo94/AgentRemedy/issues/new/choose) with a synthetic example. For vulnerabilities, follow the [security policy](https://github.com/JohnnyMo94/AgentRemedy/blob/main/SECURITY.md) and report privately.

[GitHub Actions](https://github.com/JohnnyMo94/AgentRemedy/actions/workflows/ci.yml) runs the suite on Linux, Windows and macOS with Node.js 22.18 and 24.

[MIT license](https://github.com/JohnnyMo94/AgentRemedy/blob/main/LICENSE) · [Logo and palette](https://github.com/JohnnyMo94/AgentRemedy/blob/main/BRAND.md)
