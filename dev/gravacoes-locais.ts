import { createHash } from 'node:crypto'
import { createReadStream, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import type { Plugin } from 'vite'
import type { Ligacao } from '../src/tipos/gravacao'

const LIGACOES = 'src/data/gravacoes'
const TIPOS: Record<string, string> = { '.opus': 'audio/ogg', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.flac': 'audio/flac' }

/**
 * Só no `npm run dev`: entrega as gravações de uma pasta deste computador, como a API faz no servidor, e deixa
 * `dev/ligar.html` gravar as ligações no repositório. A pasta vem de RIFFADA_GRAVACOES, no .env.local.
 */
export function gravacoesLocais(pasta: string | undefined): Plugin {
  const le = (id: string): Ligacao | null => (existsSync(join(LIGACOES, `${id}.json`)) ? JSON.parse(readFileSync(join(LIGACOES, `${id}.json`), 'utf8')) : null)
  const audios = () => (pasta && existsSync(pasta) ? readdirSync(pasta).filter((f) => TIPOS[extname(f).toLowerCase()]).sort() : [])
  return {
    name: 'gravacoes-locais',
    apply: 'serve',
    configureServer(s) {
      s.middlewares.use('/api/gravacoes', (q, r) => {
        const manda = (arquivo: string) => {
          r.setHeader('content-type', TIPOS[extname(arquivo).toLowerCase()])
          createReadStream(join(pasta!, arquivo)).pipe(r)
        }
        const nega = (status: number) => { r.statusCode = status; r.end() }
        const nome = decodeURIComponent((q.url ?? '/').slice(1).split('?')[0])
        if (nome === '_lista') return void r.end(JSON.stringify(audios()))
        const origem = /^_origem\/(\d+)$/.exec(nome)
        if (origem) return audios()[+origem[1]] ? manda(audios()[+origem[1]]) : nega(404)
        const liga = /^_liga\/([a-z0-9-]+)$/.exec(nome)
        if (liga && q.method === 'DELETE') { rmSync(join(LIGACOES, `${liga[1]}.json`), { force: true }); return nega(204) }
        if (liga && q.method === 'PUT') {
          const partes: Buffer[] = []
          q.on('data', (b: Buffer) => partes.push(b))
          q.on('end', () => {
            const l = JSON.parse(Buffer.concat(partes).toString()) as Ligacao
            if (!audios().includes(l.origem)) return nega(400)
            const pronta: Ligacao = { ...l, arquivo: liga[1] + extname(l.origem).toLowerCase(), sha256: createHash('sha256').update(readFileSync(join(pasta!, l.origem))).digest('hex') }
            writeFileSync(join(LIGACOES, `${liga[1]}.json`), `${JSON.stringify(pronta)}\n`)
            nega(204)
          })
          return
        }
        const l = le(nome.replace(/\.\w+$/, ''))
        return l && l.arquivo === nome && audios().includes(l.origem) ? manda(l.origem) : nega(404)
      })
    },
  }
}
