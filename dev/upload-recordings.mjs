// Sends the audio of the linked songs (src/data/recordings) to the server, already under the name the app asks for.
//   npm run recordings             only shows what is missing
//   npm run recordings -- --send   sends it
// Reads from .env.local: RIFFADA_RECORDINGS (the folder here) and RIFFADA_SERVER (user@machine). If the key is in WSL,
// RIFFADA_SSH=wsl -e ssh
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadEnv } from 'vite'

const LINKS = 'src/data/recordings'
// The folder already exists on the server under this name: only the constant is in English.
const SERVER_FOLDER = '/srv/appdata/guitar/gravacoes'
const { RIFFADA_RECORDINGS: folder, RIFFADA_SERVER: server, RIFFADA_SSH: client = 'ssh' } = loadEnv('development', '.', 'RIFFADA_')
if (!folder || !server) throw new Error('Set RIFFADA_RECORDINGS and RIFFADA_SERVER in .env.local')
const ssh = (command, input) => execFileSync(client.split(' ')[0], [...client.split(' ').slice(1), '-o', 'BatchMode=yes', server, command], { input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'inherit'] })

const linked = readdirSync(LINKS).map((f) => JSON.parse(readFileSync(join(LINKS, f), 'utf8')))
const onServer = new Map(ssh(`cd ${SERVER_FOLDER} 2>/dev/null && sha256sum -- *.* 2>/dev/null; true`).split('\n').filter(Boolean).map((l) => [l.slice(66), l.slice(0, 64)]))
const missing = linked.filter((l) => onServer.get(l.file) !== l.sha256)
console.log(`${linked.length} linked, ${linked.length - missing.length} already on the server, ${missing.length} to send`)
if (!process.argv.includes('--send')) process.exit()
// The folder is created by the homelab deploy, with the right owner.
ssh(`test -w ${SERVER_FOLDER}`)
for (const l of missing) {
  const data = readFileSync(join(folder, l.source))
  if (createHash('sha256').update(data).digest('hex') !== l.sha256) throw new Error(`${l.source} has changed since it was linked. Open dev/link.html again.`)
  // It only gets its real name once it is whole: nobody receives half a file.
  ssh(`cat > ${SERVER_FOLDER}/.${l.file}.part && chmod 644 ${SERVER_FOLDER}/.${l.file}.part && mv ${SERVER_FOLDER}/.${l.file}.part ${SERVER_FOLDER}/${l.file}`, data)
  console.log(`  ${l.file}  <-  ${l.source}`)
}
