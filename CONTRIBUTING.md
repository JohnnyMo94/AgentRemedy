# Contributing to AgentRemedy

A useful first contribution can be a failing test, a clearer diagnostic hint or a correction to the setup guide. Please follow the [code of conduct](CODE_OF_CONDUCT.md).

## Choose where to start

- **Incorrect result?** Search [existing issues](https://github.com/JohnnyMo94/AgentRemedy/issues) and use the [bug form](https://github.com/JohnnyMo94/AgentRemedy/issues/new?template=bug_report.yml). Include the expected status and the smallest synthetic example that reproduces the problem.
- **New check or command?** [Describe the use case](https://github.com/JohnnyMo94/AgentRemedy/issues/new?template=feature_request.yml) and the evidence the CLI could use. Discuss changes to snapshot formats or data collection before investing in a large patch.
- **Possible vulnerability?** Use the [private reporting process](SECURITY.md). Keep the details out of public issues and pull requests.

## Run a local build

Fork the repository. Replace YOUR-USERNAME below with your GitHub username. Use Node.js 22.18 or 24 and npm.

```sh
git clone https://github.com/YOUR-USERNAME/AgentRemedy.git
cd AgentRemedy
git switch -c fix/mcp-args
npm ci --ignore-scripts
npm run build
npm test
node dist/cli.mjs --help
```

The tests run TypeScript source directly. Rebuild before checking changes in `dist/cli.mjs`. Running a scan reads local agent settings. Use temporary configuration files for reproductions.

## Add a regression test

Start with the behavior a user sees. For example, an invalid argument list should produce a specific finding even when the executable exists. In `test.mts`, use the existing imports and a synthetic object.

```ts
test('rejects a scalar argument list', () => {
  const result = checkServer({ command: 'node', args: '--version' }, 'codex')
  assert.equal(result['.args'], 'invalid')
})
```

- **core.mts** handles executable lookup, configuration parsing and snapshot comparisons. Keep checks local. Never run commands supplied by a configuration or contact its endpoints.
- **cli.mts** turns findings into labels, suggestions and reports. Keep output useful without color. Check how a new finding affects scan, mcp, diff and report.
- **test.mts** covers both functions and CLI output. Test the failure and a nearby valid case. Use fake values and assert that private names, URLs and credentials stay out of output.

## Send a pull request

1. Run `npm run build` and `npm test` for code changes. For documentation changes, check links and examples.
2. Review `git status --short` and `git diff`. Exclude snapshots, personal configs, local paths and generated build output.
3. Push your branch to your fork and open a pull request against `JohnnyMo94/AgentRemedy:main`. Explain what changed, link related issues and state what you tested.
4. Check [CI results](https://github.com/JohnnyMo94/AgentRemedy/actions/workflows/ci.yml) for Linux, Windows and macOS. Note any platform you could not verify.

Contributions are distributed under the project’s [MIT license](LICENSE).
