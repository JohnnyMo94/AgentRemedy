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
