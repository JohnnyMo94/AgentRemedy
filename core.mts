import { accessSync, constants, statSync } from 'node:fs'
import { delimiter, join } from 'node:path'

export function available(command: string, path = process.env.PATH ?? '') {
  return path.split(delimiter).filter(Boolean).some(dir => executable(command,dir))
}

function executable(command: string, dir: string) {
  const extensions = process.platform === 'win32' ? ['','.exe','.cmd','.bat','.com'] : ['']
  return extensions.some(ext => {
    try {
      const file = join(dir, command + ext)
      accessSync(file, constants.X_OK)
      return statSync(file).isFile()
    } catch { return false }
  })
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
      const checks = checkServer(server, agent)
      for (const [suffix,value] of Object.entries(checks)) result[id+suffix] = value
    })
  } catch { result[key]='invalid' }
  return result
}

const network = /^[\\/]{2}/
const text = (x: unknown): x is string => typeof x === 'string' && !!x.trim()
const stringMap = (x: unknown) => record(x) && Object.values(x).every(v=>typeof v==='string')

export function checkServer(s: Record<string,unknown>, agent: 'codex'|'claude') {
  const out: Record<string,string> = { '': 'invalid' }
  if (s.enabled === false) { out['']='disabled'; return out }
  const remote = Object.hasOwn(s,'url')
  const cmd = s.command
  const refs = new Set<string>()
  if (s.args !== undefined && (!Array.isArray(s.args) || !s.args.every(a=>typeof a==='string')))
    out['.args']='invalid'
  for (const field of ['env','headers','http_headers','env_http_headers']) {
    if (s[field] !== undefined && !stringMap(s[field])) out['.'+field]='invalid'
  }

  if (agent === 'codex') {
    const add = (name: unknown, field: string) => {
      if (text(name)) refs.add(name)
      else out['.'+field]='invalid'
    }
    if (s.env_vars !== undefined) {
      if (!Array.isArray(s.env_vars)) out['.env_vars']='invalid'
      else for (const item of s.env_vars) {
        if (!record(item)) add(item,'env_vars')
        else if (!text(item.name)) out['.env_vars']='invalid'
        else if (item.source === 'remote') out['.source']='remote variables (unchecked)'
        else if (item.source === 'local' || item.source === undefined) refs.add(item.name)
        else out['.env_vars']='invalid'
      }
    }
    if (s.bearer_token_env_var !== undefined) add(s.bearer_token_env_var,'bearer')
    if (record(s.env_http_headers))
      for (const name of Object.values(s.env_http_headers)) add(name,'env_http_headers')
  } else {
    const fields = [cmd,s.url,...(Array.isArray(s.args) ? s.args : [])]
    for (const map of [s.headers,s.env]) if (record(map)) fields.push(...Object.values(map))
    for (const field of fields) if (typeof field === 'string') {
      for (const m of field.matchAll(/\$\{([A-Za-z_][A-Za-z0-9_]*)\}/g)) refs.add(m[1])
    }
  }
  if (refs.size || Array.isArray(s.env_vars))
    out['.unset']=String([...refs].filter(name=>!process.env[name]).length)

  if (agent==='claude' && s.type !== undefined && (typeof s.type !== 'string' || !['http','sse','stdio'].includes(s.type))) {
    out['']='other transport (unchecked)'
  } else if ((remote && Object.hasOwn(s,'command')) ||
      (agent==='claude' && (remote ? s.type==='stdio' : s.type==='http'||s.type==='sse'))) {
    out['']='transport conflict'
  } else if (remote) {
    out['']='invalid URL'
    if (text(s.url) && agent==='claude' && s.url.includes('${')) out['']='URL template (unchecked)'
    else if (text(s.url) && /^https?:\/\/[^/\s]/i.test(s.url) && !/\s/.test(s.url)) {
      try {
        const url = new URL(s.url)
        out['']='remote (unchecked)'
        if (url.username || url.password) out['.auth']='embedded credentials'
        if (url.protocol==='http:' && !['localhost','127.0.0.1','[::1]'].includes(url.hostname))
          out['.tls']='plain HTTP'
      } catch { /* Do not print parser errors containing URLs. */ }
    }
  } else {
    const cwd = s.cwd
    if (cwd !== undefined) {
      if (!text(cwd)) out['.cwd']='invalid'
      else if (network.test(cwd) || !isAbsolute(cwd)) out['.cwd']='directory (unchecked)'
      else {
        try { out['.cwd']=statSync(cwd).isDirectory() ? 'found' : 'missing' }
        catch { out['.cwd']='missing' }
      }
    }
    if (!text(cmd)) out['']='invalid command'
    else if (network.test(cmd)) out['']='network path (unchecked)'
    else if (agent==='claude' && cmd.includes('${')) out['']='command template (unchecked)'
    else if (isAbsolute(cmd)) out['']=executable(basename(cmd),dirname(cmd)) ? 'found' : 'missing'
    else if (/[\\/]/.test(cmd)) out['']=text(cwd) && out['.cwd']==='found'
      ? (executable(cmd,cwd) ? 'found' : 'missing') : 'relative (unchecked)'
    else out['']=available(cmd) ? 'found' : 'missing'
  }
  return out
}
