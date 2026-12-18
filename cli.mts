#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs'
import { scan, diff } from './core.mts'

const [, , command = 'scan', file = 'snapshot.json'] = process.argv
const usage = 'agentremedy scan | snapshot [file] | diff [file] | report'
try {
  if (['--help','-h'].includes(command)) console.log(usage)
  else {
    const state = scan()
    switch (command) {
      case 'scan': console.table(state); break
      case 'snapshot':
        writeFileSync(file, JSON.stringify({version:1, time:new Date(), state}, null, 2), { flag:'wx', mode:0o600 })
        console.log('Snapshot saved')
        break
      case 'diff': {
        const previous = JSON.parse(readFileSync(file,'utf8'))
        if (previous?.version !== 1 || typeof previous.state !== 'object' || !previous.state || Array.isArray(previous.state)) throw Error()
        const changes = diff(previous.state,state)
        if (changes.length) console.table(changes)
        else console.log('No changes detected')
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
