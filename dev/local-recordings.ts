import { createHash } from 'node:crypto'
import { createReadStream, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import type { Plugin } from 'vite'
import type { RecordingLink } from '../src/types/recording'

const LINKS = 'src/data/recordings'
const TYPES: Record<string, string> = { '.opus': 'audio/ogg', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.flac': 'audio/flac' }

/**
 * Só no `npm run dev`: entrega as gravações de uma pasta deste computador, como a API faz no servidor, e deixa
 * `dev/link.html` gravar as ligações no repositório. A pasta vem de RIFFADA_GRAVACOES, no .env.local.
 */
export function localRecordings(folder: string | undefined): Plugin {
  const readLink = (id: string): RecordingLink | null => (existsSync(join(LINKS, `${id}.json`)) ? JSON.parse(readFileSync(join(LINKS, `${id}.json`), 'utf8')) : null)
  const audios = () => (folder && existsSync(folder) ? readdirSync(folder).filter((f) => TYPES[extname(f).toLowerCase()]).sort() : [])
  return {
    name: 'local-recordings',
    apply: 'serve',
    configureServer(s) {
      s.middlewares.use('/api/recordings', (q, r) => {
        const sendTo = (file: string) => {
          r.setHeader('content-type', TYPES[extname(file).toLowerCase()])
          createReadStream(join(folder!, file)).pipe(r)
        }
        const deny = (status: number) => { r.statusCode = status; r.end() }
        const name = decodeURIComponent((q.url ?? '/').slice(1).split('?')[0])
        if (name === '_list') return void r.end(JSON.stringify(audios()))
        const source = /^_source\/(\d+)$/.exec(name)
        if (source) return audios()[+source[1]] ? sendTo(audios()[+source[1]]) : deny(404)
        const wire = /^_link\/([a-z0-9-]+)$/.exec(name)
        if (wire && q.method === 'DELETE') { rmSync(join(LINKS, `${wire[1]}.json`), { force: true }); return deny(204) }
        if (wire && q.method === 'PUT') {
          const parts: Buffer[] = []
          q.on('data', (b: Buffer) => parts.push(b))
          q.on('end', () => {
            const l = JSON.parse(Buffer.concat(parts).toString()) as RecordingLink
            if (!audios().includes(l.source)) return deny(400)
            const ready: RecordingLink = { ...l, file: wire[1] + extname(l.source).toLowerCase(), sha256: createHash('sha256').update(readFileSync(join(folder!, l.source))).digest('hex') }
            writeFileSync(join(LINKS, `${wire[1]}.json`), `${JSON.stringify(ready)}\n`)
            deny(204)
          })
          return
        }
        const l = readLink(name.replace(/\.\w+$/, ''))
        return l && l.file === name && audios().includes(l.source) ? sendTo(l.source) : deny(404)
      })
    },
  }
}
