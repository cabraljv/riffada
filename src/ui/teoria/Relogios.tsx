import { useState } from 'react'
import { sequencia, soa, tocador, type Roteiro } from '../../audio/teoria-sons'
import type { Demo } from '../../data/teoria'
import { accidentals, chordOffsets, FIFTHS, FLATS, INTERVALS, mod12, pitch, SCALES, scalePitches, SHARPS, spellChord, spellScale, type ChordTail, type ScaleId } from '../../music/escalas'
import { Clock } from '../Clock'
import { Glyph } from '../Glyph'
import { Escolhas, marcas, Tocar, useGiro, useTrecho, type DemoProps } from './partes'
import { timbre, tocaFaixa, tocaNota, useTocando, useToque } from './toque'

type Of<T extends Demo['t']> = DemoProps<Extract<Demo, { t: T }>>
/** Grafia da tônica depois de girar: maior prefere bemol, menor prefere sustenido onde é mais comum. */
const MENOR = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B']
const ehMenor = (id: ScaleId) => mod12(scalePitches(0, id)[2]) === 3 || id === 'penta-menor' || id === 'blues'
/** Tônica entre Mi e Mi bemol, na região do meio da guitarra. */
const grave = (p: number) => 52 + mod12(p - 4)
const corrida = (root: number, id: ScaleId) => {
  let m = root
  return [[m], ...SCALES[id].passos.map((s) => [(m += s)])]
}
/** A escala subindo por cima da tônica e da quinta seguras: é o chão que dá a cor de cada modo. */
export function escalaComChao(id: string, tonica: number, escala: ScaleId, chao = true): Roteiro {
  const m = grave(tonica)
  const voz = timbre.atual
  const r = sequencia(id, { nome: '', clip: corrida(m, escala), passo: 0.3 }, voz)
  // No lócrio a quinta é diminuta: o chão fica só na tônica.
  const base = SCALES[escala].passos.length === 7 && scalePitches(0, escala)[4] !== 7 ? [m - 12] : [m - 12, m - 5]
  return chao ? { ...r, sons: [{ em: 0, toca: (at, corte) => soa(base, voz, at, corte(voz), { dur: r.dura, vel: 0.5 }) }, ...r.sons] } : r
}

export function Relogio({ d, id, trechos }: Of<'relogio'>) {
  const { trecho, toque } = useTrecho(id, trechos)
  const solto = useToque()
  const riscando = toque && trecho?.risca
  const path = riscando ? trecho.clip.slice(0, toque.i + 1).map((g) => mod12(g[0])) : d.ligar ? d.notas : []
  return <Clock marks={riscando ? marcas(path, path[0]) : marcas(d.notas, d.notas[0])} path={path} closed={!riscando} desenha={!riscando} aceso={toque?.notas ?? solto?.notas} onSom={tocaNota} label="Notas em destaque no relógio" />
}

/** Régua da escala: notas com o tamanho de cada passo entre elas. */
export function Regua({ root, id, aceso = [], fim }: { root: string; id: ScaleId; aceso?: number[]; fim?: boolean }) {
  const names = spellScale(root, id)
  const on = new Set(aceso.map(mod12))
  return (
    <div className="steps" aria-label={`${names.join(', ')}. Passos ${SCALES[id].passos.join(', ')}`} role="img">
      {names.map((n, i) => (
        <span key={i} style={{ flexGrow: SCALES[id].passos[i] }}><b className={on.has(pitch(n)) && !(fim && i === 0) ? 'on' : ''}>{n}</b><i className={SCALES[id].passos[i] === 1 ? 'curto' : ''}>{SCALES[id].passos[i]}</i></span>
      ))}
      <span className="end"><b className={fim ? 'on' : ''}>{names[0]}</b></span>
    </div>
  )
}

export function Passos({ d, id, trechos }: Of<'passos'>) {
  const lista = d.compara ?? [d.escala]
  const [qual, setQual] = useState<ScaleId>(d.escala)
  const [giro, gira] = useGiro()
  const { trecho, toque } = useTrecho(id, trechos)
  const meu = `${id}:passos`
  const anda = useTocando(meu)
  // Um trecho gravado está no tom do cartão: enquanto ele toca, o desenho volta para lá.
  const g = toque ? giro - mod12(giro) : giro
  const escala = (toque && trecho?.escala) || qual
  const p = mod12(pitch(d.tonica) + g)
  const root = mod12(g) === 0 ? d.tonica : (ehMenor(escala) ? MENOR : FLATS)[p]
  const pcs = scalePitches(p, escala)
  const aceso = (toque ?? anda)?.notas ?? []
  const ouve = (e: ScaleId, tom: number) => tocador.tocar(escalaComChao(meu, tom, e, !!d.compara))
  const vira = (n: number) => { gira(n); ouve(qual, p + n) }
  return (
    <>
      {d.compara && <Escolhas label="Escala" nomes={lista.map((e) => SCALES[e].nome)} atual={lista.indexOf(escala)} onEscolhe={(i) => { setQual(lista[i]); ouve(lista[i], p) }} />}
      <Clock marks={marcas(pcs, p)} path={pcs} giro={g} desenha aceso={aceso} onSom={tocaNota} label="A escala no relógio" />
      <Regua root={root} id={escala} aceso={aceso} fim={anda?.i === pcs.length} />
      {d.clima && <p className="fala">{SCALES[escala].clima}</p>}
      <div className="row centro">
        <button type="button" className="round" onClick={() => vira(-1)} aria-label="Girar um semitom para trás"><Glyph name="menos" /></button>
        <Tocar id={meu} faz={() => (anda ? tocador.parar() : ouve(qual, p))}>{`${root} ${SCALES[escala].nome.toLowerCase()}`}</Tocar>
        <button type="button" className="round" onClick={() => vira(1)} aria-label="Girar um semitom para a frente"><Glyph name="mais" /></button>
      </div>
    </>
  )
}

/** Escolha de onde sair e quanto andar. O ponteiro conta um por um e passa pelo 12. */
export function Soma({ d, id }: Of<'soma'>) {
  const [de, setDe] = useState(d.de)
  const [n, setN] = useState(d.anda)
  const meu = `${id}:soma`
  const toque = useTocando(meu)
  const total = de + n
  const chega = mod12(total)
  const passos = toque && toque.i >= 0 ? Math.min(n, toque.i) : null
  const anda = (a: number, q: number) => tocador.tocar(sequencia(meu, { nome: '', clip: [...Array.from({ length: q + 1 }, (_, i) => [60 + a + i]), [], [60 + a], [60 + a + q], [60 + a, 60 + a + q]], passo: 0.24 }, timbre.atual))
  return (
    <>
      <Clock marks={{ [chega]: 'sel', [de]: 'dado' }} aceso={toque?.notas} onSom={tocaNota} onPick={(p) => { setDe(p); anda(p, n) }} label="Escolha a nota de saída" />
      <p className="leitura" aria-live="polite">
        <strong>{passos !== null && passos < n ? `${de} + ${passos} = ${de + passos}${de + passos > 11 ? `, que é ${mod12(de + passos)}` : ''}` : total > 11 ? `${de} + ${n} = ${total}, e ${total} − 12 = ${chega}` : `${de} + ${n} = ${total}`}</strong>
        <span>De {SHARPS[de]} a {SHARPS[chega]}: {INTERVALS[n]}.</span>
      </p>
      <label className="deslize">Andar {n} {n === 1 ? 'semitom' : 'semitons'}<input type="range" min={1} max={12} value={n} onChange={(e) => { setN(+e.target.value); tocaNota(60 + de + +e.target.value) }} /></label>
      <Tocar id={meu} faz={() => (toque ? tocador.parar() : anda(de, n))}>Andar no relógio</Tocar>
    </>
  )
}

const CARA = ['', 'Aperta. Dá medo.', 'Um passo de escala, sem susto.', 'Triste.', 'Alegre.', 'Chama, abre caminho.', 'Incomoda. O som do perigo.', 'Sólida. É o power chord.', 'Dramática.', 'Doce, de canção.', 'Quer andar. Cheira a blues.', 'Arde: falta um para fechar.', 'A mesma nota, mais aguda.']
export function Intervalos({ id }: DemoProps<unknown>) {
  const [n, setN] = useState(7)
  const meu = `${id}:intervalo`
  const toque = useTocando(meu)
  const ouve = (k: number) => { setN(k); tocador.tocar(sequencia(meu, { nome: '', clip: [[52], [52 + k], [52, 52 + k], []], passo: 0.5 }, timbre.atual)) }
  // A conta sai de Mi, a corda mais grave da guitarra.
  return (
    <div className="lado-a-lado">
      <Clock marks={{ 4: 'dado', [mod12(4 + n)]: n === 12 ? 'dado' : 'sel' }} path={n === 12 ? [] : [4, mod12(4 + n)]} closed={false} desenha aceso={toque?.notas} onSom={tocaNota} label="Intervalo a partir de Mi" />
      <div className="intervalos">
        <p className="leitura"><strong>{INTERVALS[n]}</strong><span>{CARA[n]}</span></p>
        <div className="intervalos-lista" role="group" aria-label="Intervalos">
          {INTERVALS.slice(1).map((nome, i) => <button key={nome} type="button" aria-pressed={n === i + 1} onClick={() => ouve(i + 1)}><b>{i + 1}</b><span>{nome}</span></button>)}
        </div>
      </div>
    </div>
  )
}

const MODOS = ['Jônio', 'Dórico', 'Frígio', 'Lídio', 'Mixolídio', 'Eólio', 'Lócrio']
const MODO_ID: ScaleId[] = ['maior', 'dorico', 'frigio', 'lidio', 'mixolidio', 'menor', 'locrio']
/** As notas ficam onde estão. A casa muda, e a receita dá a volta junto. */
export function Casa({ d, id }: Of<'casa'>) {
  const [k, setK] = useState(0)
  const meu = `${id}:casa`
  const toque = useTocando(meu)
  const notas = spellScale(d.tonica, d.escala)
  const pcs = notas.map(pitch)
  const grau = d.graus[k]
  const { passos } = SCALES[d.escala]
  const vai = (i: number) => { setK(i); tocador.tocar(escalaComChao(meu, pcs[d.graus[i]], MODO_ID[d.graus[i]])) }
  const par = d.graus.length === 2
  return (
    <>
      <Escolhas label="Casa" nomes={d.graus.map((g) => (par ? `Casa em ${notas[g]}` : `${notas[g]} ${MODOS[g].toLowerCase()}`))} atual={k} onEscolhe={vai} />
      <Clock marks={marcas(pcs, pcs[grau])} path={pcs} desenha aceso={toque?.notas} onSom={tocaNota} label={`Notas de ${d.tonica} maior com a casa em ${notas[grau]}`} />
      <div className="receita" role="img" aria-label={`Passos ${[...passos.slice(grau), ...passos.slice(0, grau)].join(' ')}`}>
        {passos.map((p, i) => <span key={i} className={p === 1 ? 'curto' : ''} style={{ transform: `translateX(${mod7(i - grau) * 100}%)` }}><b>{p}</b></span>)}
      </div>
      <p className="fala">{notas[grau]} {par ? (grau ? 'menor' : 'maior') : MODOS[grau].toLowerCase()}: {[...notas.slice(grau), ...notas.slice(0, grau)].join(' ')}</p>
      <div className="row centro">
        <Tocar id={meu} faz={() => (toque ? tocador.parar() : vai(k))}>Ouvir desta casa</Tocar>
        <button type="button" className="btn" onClick={() => vai((k + 1) % d.graus.length)}><Glyph name="girar" size={20} /> {par ? 'Mudar de casa' : 'Girar'}</button>
      </div>
    </>
  )
}
const mod7 = (n: number) => ((n % 7) + 7) % 7

const nasQuintas = (p: number) => mod12(p * 7)
const TOM = Array.from({ length: 12 }, (_, p) => FIFTHS.slice(1).find((k) => pitch(k) === p)!)
export function Quintas({ id }: DemoProps<unknown>) {
  const [p, setP] = useState(0)
  const meu = `${id}:quintas`
  const toque = useTocando(meu)
  const tom = TOM[p]
  const escala = spellScale(tom, 'maior')
  const n = accidentals(tom)
  const vai = (x: number) => { setP(x); const m = grave(x); tocador.tocar(sequencia(meu, { nome: '', clip: [[m - 12, m, m + 4, m + 7], [], ...corrida(m, 'maior')], passo: 0.24 }, timbre.atual)) }
  // Na ordem do círculo, as sete notas do tom são vizinhas.
  const fatia = Array.from({ length: 7 }, (_, i) => mod12(p + 7 * (i - 1)))
  return (
    <>
      <div className="quintas">
        <Clock ordem={nasQuintas} nomes={(x) => TOM[x]} marks={marcas(fatia, p)} path={fatia} closed={false} desenha aceso={toque?.notas} onSom={() => {}} onPick={vai} label="Círculo das quintas. Escolha um tom" />
      </div>
      <p className="leitura" aria-live="polite"><strong>{tom} maior: {n === 0 ? 'nenhum acidente' : `${Math.abs(n)} ${n > 0 ? (n === 1 ? 'sustenido' : 'sustenidos') : n === -1 ? 'bemol' : 'bemóis'}`}</strong><span className="acidentes">{escala.map((x) => <b key={x} className={x.length > 1 ? 'on' : ''}>{x}</b>)}</span></p>
      <div className="row centro">
        <button type="button" className="btn btn-line" onClick={() => vai(mod12(p - 7))}>Uma quinta para a esquerda</button>
        <button type="button" className="btn btn-line" onClick={() => (toque ? tocador.parar() : vai(p))} aria-label={`Ouvir ${tom} maior`}><Glyph name={toque ? 'parar' : 'tocar'} size={18} /></button>
        <button type="button" className="btn btn-line" onClick={() => vai(mod12(p + 7))}>Uma quinta para a direita</button>
      </div>
    </>
  )
}

/** Riff de três power chords, no tom que a pessoa girar. */
const GRAUS = [0, 5, 7]
const RIFF = [0, 5, 7, -1, 0, 5, 7, 5]
export function Transpor({ id }: DemoProps<unknown>) {
  const [giro, gira] = useGiro()
  const meu = `${id}:transpor`
  const toque = useTocando(meu)
  const s = mod12(giro)
  const ouve = (g: number) => {
    const r = grave(g) - 12
    tocador.tocar(sequencia(meu, { nome: '', clip: RIFF.map((x) => (x < 0 ? [] : [r + x, r + x + 7, r + x + 12])), passo: 0.44, voz: 'crunch', bateria: 'rock' }, 'crunch'))
  }
  const vira = (n: number) => { gira(n); ouve(giro + n) }
  const pcs = GRAUS.map((x) => mod12(x + s))
  const agora = toque && toque.i >= 0 ? mod12(toque.notas[0]) : null
  return (
    <>
      <Clock marks={marcas(pcs, pcs[0])} path={pcs} giro={giro} aceso={agora === null ? [] : [60 + agora]} onSom={tocaNota} label="Três acordes no relógio" />
      <div className="soma-tons" aria-live="polite">
        {GRAUS.map((x) => <span key={x} className={agora === mod12(x + s) ? 'on' : ''}><small>{FLATS[x]}</small><i>+{s}</i><strong>{FLATS[mod12(x + s)]}</strong></span>)}
      </div>
      <div className="row centro">
        <button type="button" className="btn btn-line" onClick={() => vira(-1)}>Um semitom abaixo</button>
        <Tocar id={meu} faz={() => (toque ? tocador.parar() : ouve(giro))}>Tocar o riff</Tocar>
        <button type="button" className="btn btn-line" onClick={() => vira(1)}>Um semitom acima</button>
      </div>
      <p className="muted">{s === 0 ? 'Este é o tom original.' : `Com capotraste na casa ${s} e as formas de C F G, soa ${pcs.map((p) => FLATS[p]).join(' ')}.`}</p>
    </>
  )
}

/** O aumentado sobe a quinta: a letra é a mesma, com um degrau a mais. */
const grafia = (root: string, tail: ChordTail | '+') => {
  if (tail !== '+') return spellChord(root, tail)
  const [a, b, c] = spellChord(root, '')
  return [a, b, c.endsWith('♭') ? c.slice(0, -1) : `${c}♯`]
}
const distancias = (tail: ChordTail | '+') => (tail === '+' ? [0, 4, 8] : chordOffsets(tail))
export function Pilha({ d, id }: Of<'pilha'>) {
  const [k, setK] = useState(0)
  const [giro, gira] = useGiro()
  const meu = `${id}:pilha`
  const toque = useTocando(meu)
  const o = d.opcoes[k]
  const root = FLATS[mod12(giro)]
  const alturas = distancias(o.tail)
  const nomes = grafia(root, o.tail)
  const ouve = (i: number, g: number) => {
    const m = grave(g) + (mod12(g - 4) > 7 ? 0 : 12)
    const c = distancias(d.opcoes[i].tail).map((x) => m + x)
    tocador.tocar(sequencia(meu, { nome: '', clip: [c, [], ...c.map((x) => [x]), c, []], passo: 0.36 }, timbre.atual))
  }
  const vira = (n: number) => { gira(n); ouve(k, giro + n) }
  const pcs = alturas.map((x) => mod12(x + giro))
  const on = new Set((toque?.notas ?? []).map(mod12))
  return (
    <>
      <Escolhas label="Acorde" nomes={d.opcoes.map((x) => x.nome)} atual={k} onEscolhe={(i) => { setK(i); ouve(i, giro) }} />
      <div className="lado-a-lado">
        <Clock marks={marcas(pcs, pcs[0])} path={pcs} giro={giro} desenha aceso={toque && toque.notas.length === 1 ? toque.notas : []} onSom={tocaNota} label={`${o.nome}: ${nomes.join(' ')}`} />
        <div className="pilha" role="img" aria-label={`Pilha: ${nomes.join(', ')}`}>
          {nomes.map((n, i) => (
            <div key={i} className={`pilha-nota ${on.has(pcs[i]) ? 'on' : ''}`} style={{ bottom: `${(alturas[i] / 12) * 100}%` }}>
              <b>{n}</b>
            </div>
          ))}
          {alturas.slice(1).map((a, i) => <span key={i} className={a - alturas[i] === 3 ? 'tres' : 'quatro'} style={{ bottom: `${(alturas[i] / 12) * 100}%`, height: `${((a - alturas[i]) / 12) * 100}%` }}>{a - alturas[i]}</span>)}
        </div>
      </div>
      <p className="leitura" aria-live="polite"><strong>{nomes.join(' ')}</strong><span>{o.fala}</span></p>
      <div className="row centro">
        <button type="button" className="round" onClick={() => vira(-1)} aria-label="Girar um semitom para trás"><Glyph name="menos" /></button>
        <Tocar id={meu} faz={() => (toque ? tocador.parar() : ouve(k, giro))}>{`Ouvir em ${root}`}</Tocar>
        <button type="button" className="round" onClick={() => vira(1)} aria-label="Girar um semitom para a frente"><Glyph name="mais" /></button>
      </div>
    </>
  )
}

const FORMAS = [
  { cifra: 'C', nome: 'Posição fundamental', fala: 'Tônica embaixo: firme, chão.' },
  { cifra: 'C/E', nome: '1ª inversão', fala: 'Terça embaixo: mais leve, pedindo para andar.' },
  { cifra: 'C/G', nome: '2ª inversão', fala: 'Quinta embaixo: suspensa, esperando pousar.' },
]
const DO = [{ n: 'C', m: 60 }, { n: 'E', m: 64 }, { n: 'G', m: 67 }]
/** Tire a nota de baixo e ponha em cima. O triângulo não se mexe. */
export function Inversao({ id }: DemoProps<unknown>) {
  const [k, setK] = useState(0)
  const meu = `${id}:inversao`
  const toque = useTocando(meu)
  const de = (i: number) => DO.map((x, j) => x.m + (j < i ? 12 : 0)).sort((a, b) => a - b)
  const vai = (i: number) => { setK(i); const c = de(i); tocaFaixa(meu, { nome: '', clip: [c, [], ...c.map((x) => [x]), c, []], passo: 0.36 }) }
  const troca = (i: number) => { tocador.parar(); vai(i) }
  const on = new Set(toque?.notas ?? [])
  const baixo = mod12(DO[k].m)
  const f = FORMAS[k]
  return (
    <>
      <Escolhas label="Inversão" nomes={FORMAS.map((x) => x.nome)} atual={k} onEscolhe={troca} />
      <div className="lado-a-lado">
        <Clock marks={marcas([0, 4, 7], baixo)} path={[0, 4, 7]} aceso={toque && toque.notas.length === 1 ? toque.notas : []} onSom={tocaNota} label="Dó maior no relógio" />
        <div className="pilha solta" role="img" aria-label={`De baixo para cima: ${de(k).map((m) => SHARPS[mod12(m)]).join(', ')}`}>
          {DO.map((x, j) => {
            const m = x.m + (j < k ? 12 : 0)
            return <div key={x.n} className={`pilha-nota ${on.has(m) ? 'on' : ''} ${j === k ? 'baixo' : ''}`} style={{ bottom: `${((m - 60) / 17) * 100}%` }}><b>{x.n}</b>{j === k && <small>baixo</small>}</div>
          })}
        </div>
      </div>
      <p className="leitura" aria-live="polite"><strong>{f.cifra}</strong><span>{f.fala}</span></p>
      <div className="row centro">
        <Tocar id={meu} faz={() => vai(k)}>Ouvir</Tocar>
        <button type="button" className="btn" onClick={() => troca((k + 1) % 3)}><Glyph name={k === 2 ? 'repetir' : 'cima'} size={20} /> {k === 2 ? 'Voltar ao começo' : 'Passar a de baixo para cima'}</button>
      </div>
    </>
  )
}
