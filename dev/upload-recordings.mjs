// Manda ao servidor os áudios das músicas ligadas (src/data/gravacoes), já com o nome que o app pede.
//   npm run gravacoes            só mostra o que falta
//   npm run gravacoes -- --vai   envia
// Lê do .env.local: RIFFADA_GRAVACOES (a pasta daqui) e RIFFADA_SERVIDOR (usuario@maquina). Se a chave estiver no
// WSL, RIFFADA_SSH=wsl -e ssh
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadEnv } from 'vite'

const DESTINO = '/srv/appdata/guitar/gravacoes'
const { RIFFADA_GRAVACOES: pasta, RIFFADA_SERVIDOR: servidor, RIFFADA_SSH: cliente = 'ssh' } = loadEnv('development', '.', 'RIFFADA_')
if (!pasta || !servidor) throw new Error('Defina RIFFADA_GRAVACOES e RIFFADA_SERVIDOR no .env.local')
const ssh = (comando, input) => execFileSync(cliente.split(' ')[0], [...cliente.split(' ').slice(1), '-o', 'BatchMode=yes', servidor, comando], { input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'inherit'] })

const ligadas = readdirSync('src/data/gravacoes').map((f) => JSON.parse(readFileSync(join('src/data/gravacoes', f), 'utf8')))
const la = new Map(ssh(`cd ${DESTINO} 2>/dev/null && sha256sum -- *.* 2>/dev/null; true`).split('\n').filter(Boolean).map((l) => [l.slice(66), l.slice(0, 64)]))
const faltam = ligadas.filter((l) => la.get(l.arquivo) !== l.sha256)
console.log(`${ligadas.length} ligadas, ${ligadas.length - faltam.length} já no servidor, ${faltam.length} para enviar`)
if (!process.argv.includes('--vai')) process.exit()
// A pasta nasce no deploy do homelab, com dono certo.
ssh(`test -w ${DESTINO}`)
for (const l of faltam) {
  const dados = readFileSync(join(pasta, l.origem))
  if (createHash('sha256').update(dados).digest('hex') !== l.sha256) throw new Error(`${l.origem} mudou desde que foi ligado. Abra dev/ligar.html de novo.`)
  // Só troca de nome depois de inteiro: ninguém recebe um arquivo pela metade.
  ssh(`cat > ${DESTINO}/.${l.arquivo}.parte && chmod 644 ${DESTINO}/.${l.arquivo}.parte && mv ${DESTINO}/.${l.arquivo}.parte ${DESTINO}/${l.arquivo}`, dados)
  console.log(`  ${l.arquivo}  <-  ${l.origem}`)
}
