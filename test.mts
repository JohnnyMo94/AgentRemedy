import { test } from 'node:test'
import assert from 'node:assert/strict'
import { available, diff, scan } from './core.mts'
import { dirname } from 'node:path'

test('finds node in its installation folder', () => assert.ok(available('node',dirname(process.execPath))))
test('empty PATH', () => assert.equal(available('node',''),false))
test('detects a lost dependency', () => assert.deepEqual(diff({git:'found'},{git:'missing'}),[{key:'git',before:'found',after:'missing'}]))
test('same snapshot', () => { const s=scan(); assert.deepEqual(diff(s,s),[]) })
import { inspect } from './core.mts'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

for (const [agent,raw,key,expected] of [
  ['codex','[oops','config','invalid'],
  ['claude','{','config','invalid'],
  ['claude','{"mcpServers":null}','config','invalid'],
  ['codex','[mcp_servers.private]\ncommand="missing-555-xyz"','mcp.1','missing'],
  ['claude','{"mcpServers":{"private":{"url":"https://private"}}}','mcp.1','remote (unchecked)'],
  ['codex','[mcp_servers.private]\nenabled=false','mcp.1','disabled'],
  ['codex','[mcp_servers.private]\ncommand="node"\nenv_vars=["private_456789"]','mcp.1.unset','1'],
  ['claude','{"mcpServers":{"private":{"command":"./private"}}}','mcp.1','relative (unchecked)']
] as const) test(agent+' '+key+' '+expected, t=>{
  const dir=mkdtempSync(join(tmpdir(),'agentremedy-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const file=join(dir,'config')
  writeFileSync(file,raw)
  const result=inspect(file,agent)
  assert.equal(result[agent+'.'+key],expected)
  assert.ok(!JSON.stringify(result).includes('private'))
})

import { execFileSync } from 'node:child_process'
function cli(args: string[], config: string, env: NodeJS.ProcessEnv = {}) {
  const dir = mkdtempSync(join(tmpdir(),'agentremedy-ui-'))
  try {
    writeFileSync(join(dir,'config.toml'),config)
    return execFileSync(process.execPath,['cli.mts',...args],{encoding:'utf8',
      env:{...process.env,HOME:dir,USERPROFILE:dir,CODEX_HOME:dir,FORCE_COLOR:'0',...env}})
  } finally { rmSync(dir,{recursive:true,force:true}) }
}

const example = '[mcp_servers.private]\ncommand="unavailable-private-xyz"\nenv_vars=["private_missing_987"]'
test('scan explains missing MCP commands without exposing config',()=>{
  const text = cli(['scan'],example)
  assert.match(text,/FAIL +MCP #1 +missing/)
  assert.match(text,/Summary .*1 WARN +1 FAIL/)
  assert.match(text,/verify the MCP command/)
  assert.doesNotMatch(text,/private|\x1b/)
})
test('color can be enabled or suppressed',()=>{
  const env = {FORCE_COLOR:'1',NO_COLOR:undefined}
  assert.match(cli(['scan'],example,env),/\x1b\[31mFAIL/)
  assert.doesNotMatch(cli(['scan','--no-color'],example,env),/\x1b/)
  assert.doesNotMatch(cli(['scan'],example,{NO_COLOR:'1'}),/\x1b/)
})
test('Markdown stays plain even with forced color',()=>{
  assert.doesNotMatch(cli(['report'],example,{FORCE_COLOR:'1',NO_COLOR:undefined}),/private|\x1b/)
})
test('invalid TOML gives a targeted suggestion',()=>{
  assert.match(cli(['scan'],'[invalid'),/Check config.toml syntax/)
})
