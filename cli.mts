#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs'
import { scan, diff } from './core.mts'

const args = process.argv.slice(2)
const [command = 'scan', file = 'snapshot.json'] = args.filter(a => a !== '--no-color')
const usage = [
  'AgentRemedy  /  Local environment diagnostics',
  '',
  '  agentremedy scan             Inspect tools and MCP configuration',
  '  agentremedy mcp              Focus on MCP servers and configuration',
  '  agentremedy snapshot [file]  Save a baseline (default: snapshot.json)',
  '  agentremedy diff [file]      Compare this shell with a baseline',
  '  agentremedy report           Print shareable Markdown',
  '',
  'Use --no-color or NO_COLOR to disable colors. No servers are started.'
].join('\n')

const color = !args.includes('--no-color') && !process.env.NO_COLOR &&
  process.env.FORCE_COLOR !== '0' && (process.env.FORCE_COLOR === '1' ||
    (process.stdout.isTTY && process.env.TERM !== 'dumb'))
const paint = (code: number, text: string) => color ? '\x1b['+code+'m'+text+'\x1b[0m' : text
const heading = (s: string) => paint(96, s)
const palette = { OK:32, WARN:33, FAIL:31, SKIP:90, INFO:36 }
type Status = keyof typeof palette
type State = Record<string,string>

function diagnose(key: string, value: string): [Status, string?] {
  const agent = key.startsWith('codex.') ? 'Codex' : 'Claude'
  const config = agent === 'Codex' ? 'config.toml' : '.claude.json'
  if (key.endsWith('.servers')) return ['INFO']
  if (value === 'parsed' || value === 'found') return ['OK']
  if (value === 'disabled') return ['SKIP']
  if (key.includes('.mcp.')) {
    const [, , n, field] = key.split('.')
    const prefix = agent+' MCP #'+n+': '
    if (field==='unset') return value==='0' ? ['OK'] :
      ['WARN',prefix+'check referenced environment variables in the launch shell.']
    if (value.includes('unchecked')) return ['SKIP',prefix+(
      value.startsWith('relative') || field==='cwd' ? 'verify the working directory or use an absolute path.' :
      value.includes('template') ? 'check variable expansion in Claude Code.' :
      'verify this resource in the agent.')]
    if (field==='tls') return ['WARN',prefix+'use HTTPS for non-loopback connections.']
    if (field==='auth') return ['WARN',prefix+'remove credentials from the URL and configure authentication separately.']
    if (field==='cwd') return ['FAIL',prefix+'check that cwd points to an accessible directory.']
    if (field==='args') return ['FAIL',prefix+'use an array of strings for args.']
    if (field==='env_vars') return ['FAIL',prefix+'use variable names or entries with name and source.']
    if (field==='bearer') return ['FAIL',prefix+'set bearer_token_env_var to an environment variable name.']
    if (field) return ['FAIL',prefix+'use a string map for '+field+'.']
    if (value==='transport conflict') return ['FAIL',prefix+'choose command for stdio or url for HTTP and match the transport type.']
    if (value==='invalid URL') return ['FAIL',prefix+'provide an absolute HTTP or HTTPS URL.']
    if (value==='invalid') return ['FAIL',prefix+'provide a server object in '+config+'.']
    return ['FAIL',prefix+'verify the MCP command in '+config+' and its executable on PATH.']
  }
  if (key.endsWith('.config')) {
    if (value === 'missing') return ['INFO', agent+': if configured, verify the location of '+config+'.']
    if (value === 'unreadable') return ['FAIL','Check read permissions for '+config+'.']
    return ['FAIL','Check '+config+' syntax and the MCP server table.']
  }
  return ['INFO']
}

function render(state: State, focus = false) {
  const counts = { OK:0, WARN:0, FAIL:0, SKIP:0, INFO:0 }
  const tips = new Set<string>()
  const rows: Record<string,string[]> = { Tools:[], Codex:[], 'Claude Code':[] }
  for (const [key,value] of Object.entries(state)) {
    if (['node','os','arch'].includes(key)) continue
    if (focus && !key.includes('.')) continue
    const [agent,field,index,detail] = key.split('.')
    const group = agent === 'codex' ? 'Codex' : agent === 'claude' ? 'Claude Code' : 'Tools'
    const label = field === 'mcp' ? 'MCP #'+index+(detail ? ' '+(detail==='unset' ? 'unset vars' : detail) : '') :
      field === 'servers' ? 'MCP servers' : field === 'config' ? 'Configuration' : key
    const [status,tip] = diagnose(key,value)
    counts[status]++
    if (tip) tips.add(tip)
    const display = !field && value === 'missing' ? 'not on PATH' : value
    rows[group].push('  '+paint(palette[status],status.padEnd(5))+' '+label.padEnd(20)+' '+display)
  }
  if (!focus && (state.npm === 'missing' || state.npx === 'missing'))
    tips.add('If you use npm or npx, check your Node installation and PATH.')
  console.log(heading('AgentRemedy')+'  /  '+state.os+' '+state.arch+'  /  Node '+state.node)
  for (const [title,lines] of Object.entries(rows)) if (lines.length) console.log('\n'+heading(title)+'\n'+lines.join('\n'))
  console.log('\n'+heading('Summary')+'  '+(Object.keys(counts) as Status[])
    .map(s=>paint(palette[s],counts[s]+' '+s)).join('  '))
  if (tips.size) console.log('\n'+heading('Next steps')+'\n'+[...tips].map(t=>'  - '+t).join('\n'))
}

try {
  if (['--help','-h'].includes(command)) console.log(usage)
  else {
    const state = scan()
    switch (command) {
      case 'scan': render(state); break
      case 'mcp': render(state,true); break
      case 'snapshot':
        writeFileSync(file, JSON.stringify({version:1, time:new Date(), state}, null, 2), { flag:'wx', mode:0o600 })
        console.log(paint(32,'OK')+'  Snapshot saved')
        break
      case 'diff': {
        const previous = JSON.parse(readFileSync(file,'utf8'))
        if (previous?.version !== 1 || typeof previous.state !== 'object' || !previous.state || Array.isArray(previous.state)) throw Error()
        const changes = diff(previous.state,state)
        console.log(heading('AgentRemedy / Changes')+'  '+changes.length)
        for (const change of changes) {
          const {key,before,after} = change
          if (!/^[a-z0-9.]+$/.test(key) || (before !== undefined && (typeof before !== 'string' || /[^ -~]/.test(before)))) throw Error()
          const [status,tip] = after === undefined ? ['SKIP' as const,undefined] : diagnose(key,after)
          console.log(paint(palette[status],status.padEnd(5))+' '+key+'  '+(before ?? '-')+' -> '+(after ?? '-'))
          if (tip) console.log('      '+tip)
        }
        if (!changes.length) console.log('No changes detected')
        break
      }
      case 'report':
        console.log('# AgentRemedy environment report\n')
        for (const [key,value] of Object.entries(state)) console.log('- '+key+': '+value)
        break
      default: console.error(usage); process.exitCode = 2
    }
  }
} catch (error) {
  console.error((error as NodeJS.ErrnoException).code === 'EEXIST' ? 'Snapshot already exists. Choose another filename.' : 'Cannot read or write snapshot. Check the file and format.')
  process.exitCode = 1
}
