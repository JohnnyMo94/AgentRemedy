import { accessSync, constants, statSync } from 'node:fs'
import { delimiter, join } from 'node:path'

export function available(command: string, path = process.env.PATH ?? '') {
  const extensions = process.platform === 'win32' ? ['','.exe','.cmd','.bat','.com'] : ['']
  return path.split(delimiter).filter(Boolean).some(dir => extensions.some(ext => {
    try {
      const file = join(dir, command + ext)
      accessSync(file, constants.X_OK)
      return statSync(file).isFile()
    } catch { return false }
  }))
}

export function scan() {
  const state: Record<string,string> = { node: process.version, os: process.platform, arch: process.arch }
  for (const cmd of ['git','npm','npx','python','python3','codex','claude','uv','uvx']) {
    state[cmd] = available(cmd) ? 'found' : 'missing'
  }
  return Object.assign(state,
    inspect(join(process.env.CODEX_HOME || join(homedir(),'.codex'),'config.toml'),'codex'),
    inspect(join(homedir(),'.claude.json'),'claude'))
}

export function diff(before: Record<string,string>, after: Record<string,string>) {
  return [...new Set([...Object.keys(before),...Object.keys(after)])].filter(key => before[key] !== after[key])
    .map(key => ({ key, before: before[key], after: after[key] }))
}
import { parse } from 'smol-toml'
import { homedir } from 'node:os'
import { readFileSync } from 'node:fs'
import { isAbsolute, basename, dirname } from 'node:path'

function record(x: unknown): x is Record<string,unknown> {
  return !!x && typeof x === 'object' && !Array.isArray(x)
}

export function inspect(file: string, agent: 'codex'|'claude') {
  const result: Record<string,string> = {}
  const key = agent + '.config'
  let raw: string
  try { raw = readFileSync(file,'utf8') }
  catch (e) {
    result[key] = (e as NodeJS.ErrnoException).code === 'ENOENT' ? 'missing' : 'unreadable'
    return result
  }
  try {
    const data = agent === 'codex' ? parse(raw) : JSON.parse(raw)
    if (!record(data)) throw Error()
    const field = agent === 'codex' ? 'mcp_servers' : 'mcpServers'
    const servers = Object.hasOwn(data,field) ? data[field] : {}
    if (!record(servers)) throw Error()
    result[key] = 'parsed'
    result[agent+'.servers'] = String(Object.keys(servers).length)
    Object.values(servers).forEach((server,i) => {
      const id = agent+'.mcp.'+(i+1)
      if (!record(server)) { result[id]='invalid'; return }
      const cmd = server.command
      if (server.enabled === false) result[id]='disabled'
      else if (typeof server.url === 'string' && server.url) result[id]='remote (unchecked)'
      else if (typeof cmd !== 'string' || !cmd.trim()) result[id]='invalid command'
      else if (/^(?:\\\\|\/\/)/.test(cmd)) result[id]='network path (unchecked)'
      else if (!isAbsolute(cmd) && /[\\/]/.test(cmd)) result[id]='relative (unchecked)'
      else result[id] = (isAbsolute(cmd) ? available(basename(cmd),dirname(cmd)) : available(cmd)) ? 'found' : 'missing'
      if (Array.isArray(server.env_vars)) {
        result[id+'.unset'] = String(server.env_vars.filter(v=>typeof v==='string' && !process.env[v]).length)
      }
    })
  } catch { result[key]='invalid' }
  return result
}

