import { createHash } from 'node:crypto'
import { createReadStream, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import type { Plugin } from 'vite'
import type { RecordingLink } from '../src/types/recording'

const LINKS = 'src/data/recordings'
const TYPES: Record<string, string> = { '.opus': 'audio/ogg', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.flac': 'audio/flac' }

/**
 * Only in `npm run dev`: serves the recordings from a folder on this computer, as the API does on the server, and lets
 * `dev/link.html` write the links into the repository. The folder comes from RIFFADA_RECORDINGS, in .env.local.
 */
export function localRecordings(folder: string | undefined): Plugin {
  const readLink = (id: string): RecordingLink | null => (existsSync(join(LINKS, `${id}.json`)) ? JSON.parse(readFileSync(join(LINKS, `${id}.json`), 'utf8')) : null)
  const audios = () => (folder && existsSync(folder) ? readdirSync(folder).filter((f) => TYPES[extname(f).toLowerCase()]).sort() : [])
  return {
    name: 'local-recordings',
    apply: 'serve',
    configureServer(s) {
      s.middlewares.use('/api/recordings', (q, r) => {
        const send = (file: string) => {
          r.setHeader('content-type', TYPES[extname(file).toLowerCase()])
          createReadStream(join(folder!, file)).pipe(r)
        }
        const answer = (status: number) => { r.statusCode = status; r.end() }
        const name = decodeURIComponent((q.url ?? '/').slice(1).split('?')[0])
        if (name === '_list') return void r.end(JSON.stringify(audios()))
        const source = /^_source\/(\d+)$/.exec(name)
        if (source) return audios()[+source[1]] ? send(audios()[+source[1]]) : answer(404)
        const link = /^_link\/([a-z0-9-]+)$/.exec(name)
        if (link && q.method === 'DELETE') { rmSync(join(LINKS, `${link[1]}.json`), { force: true }); return answer(204) }
        if (link && q.method === 'PUT') {
          const parts: Buffer[] = []
          q.on('data', (b: Buffer) => parts.push(b))
          q.on('end', () => {
            const sent = JSON.parse(Buffer.concat(parts).toString()) as RecordingLink
            if (!audios().includes(sent.source)) return answer(400)
            const ready: RecordingLink = { ...sent, file: link[1] + extname(sent.source).toLowerCase(), sha256: createHash('sha256').update(readFileSync(join(folder!, sent.source))).digest('hex') }
            writeFileSync(join(LINKS, `${link[1]}.json`), `${JSON.stringify(ready)}\n`)
            answer(204)
          })
          return
        }
        const l = readLink(name.replace(/\.\w+$/, ''))
        return l && l.file === name && audios().includes(l.source) ? send(l.source) : answer(404)
      })
    },
  }
}
