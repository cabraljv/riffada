import { comprimento, espacoDoNome, menorDistancia, seApresenta } from '../../../music/pista'
import type { ChartEvent } from '../../../music/chart'
import { FINGER_COLORS } from '../../../three/fingers'
import { LANES, nomeia, seta, TEXTO, V_COLOR, type Desenho } from './comum'

/** A pista deitada, como tablatura: Mi agudo em cima, Mi grave embaixo, e as notas vêm da direita. */
export function medidas(W: number, H: number, menor = 1) {
  const topo = H * 0.15
  const vao = (H * 0.76) / 6
  const Y = (corda: number) => topo + vao * (5.5 - corda)
  const hit = Math.max(W * 0.16, 74)
  const cabe = W - hit
  const raio = vao * 0.44
  // Notas rápidas abrem a pista para não se encavalar, mas sempre sobram pelo menos dois tempos e meio à vista.
  const porTempo = Math.min(cabe / 2.5, Math.max(cabe / (W < 600 ? 4 : 8), (raio * 2.1) / menor))
  return { topo, base: topo + vao * 6, vao, raio: Math.min(raio, Math.max(10, porTempo * menor * 0.48)), Y, hit, porTempo, ahead: cabe / porTempo }
}

const menores = new WeakMap<ChartEvent[], number>()
/** A conta percorre a música inteira: uma vez por música basta. */
function menorDe(events: ChartEvent[]) {
  const pronta = menores.get(events) ?? menorDistancia(events)
  menores.set(events, pronta)
  return pronta
}

export const horizontal: Desenho = {
  toque: (W, H, corda) => {
    const m = medidas(W, H)
    return [m.hit, m.Y(corda)]
  },
  brasas: (W, H) => {
    const { topo, base, hit } = medidas(W, H)
    return [
      { de: [0, topo], ate: [W, topo], peso: 0.6 },
      { de: [0, base], ate: [W, base], peso: 0.6 },
      { de: [hit, base], ate: [hit, topo], peso: 0.8 },
    ]
  },
  desenha: ({ g, W, H, beat, largada, now, chart, seen, rotulo, cores, fogo }) => {
    const { meter, events, beats } = chart
    const { topo, base, vao, raio, Y, hit, porTempo, ahead: AHEAD } = medidas(W, H, menorDe(events))
    const x = (ahead: number) => hit + ahead * porTempo
    const fundo = g.createLinearGradient(0, topo, 0, base)
    fundo.addColorStop(0, '#2b3250')
    fundo.addColorStop(1, '#171b31')
    g.fillStyle = fundo
    g.fillRect(0, topo, W, base - topo)
    fogo.desenhaChamas(g, horizontal.brasas(W, H), H)
    // O que já passou fica mais escuro: o olho vai para o que vem.
    g.fillStyle = 'rgb(8 9 17 / 0.4)'
    g.fillRect(0, topo, hit, base - topo)

    for (let b = Math.max(0, Math.ceil(beat - hit / porTempo)); b <= Math.min(beats, beat + AHEAD); b++) {
      const forte = b % meter === 0
      g.strokeStyle = forte ? 'rgb(239 231 210 / 0.6)' : 'rgb(180 187 208 / 0.18)'
      g.lineWidth = forte ? 3 : 1.5
      g.beginPath()
      g.moveTo(x(b - beat), topo)
      g.lineTo(x(b - beat), base)
      g.stroke()
    }
    for (let l = 0; l < 6; l++) {
      g.strokeStyle = l < 3 ? 'rgb(201 180 140 / 0.8)' : 'rgb(223 227 234 / 0.65)'
      g.lineWidth = 3.6 - l * 0.4
      g.beginPath()
      g.moveTo(0, Y(l))
      g.lineTo(W, Y(l))
      g.stroke()
    }
    g.strokeStyle = '#d9a441'
    g.lineWidth = 3
    g.setLineDash([10, 7])
    // A costura anda junto com as notas.
    g.lineDashOffset = beat * porTempo
    for (const y of [topo, base]) {
      g.beginPath()
      g.moveTo(0, y)
      g.lineTo(W, y)
      g.stroke()
    }
    g.setLineDash([])

    const linhaDeToque = (largura: number) => {
      g.strokeStyle = '#efe7d2'
      g.lineWidth = largura
      g.beginPath()
      g.moveTo(hit, topo - vao * 0.12)
      g.lineTo(hit, base + vao * 0.12)
      g.stroke()
    }
    linhaDeToque(5)
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    for (let l = 0; l < 6; l++) {
      g.lineWidth = 3
      g.fillStyle = 'rgb(18 22 42 / 0.9)'
      g.beginPath()
      g.ellipse(hit, Y(l), raio * 0.62, raio * 0.62, 0, 0, 7)
      g.fill()
      g.stroke()
    }

    const nomes: (() => void)[] = []
    for (let i = events.length - 1; i >= 0; i--) {
      const e = events[i]
      const ahead = e.beat - beat
      const fim = ahead + comprimento(e.dur)
      if (ahead > AHEAD + 0.5 || e.beat < largada - 1e-6 || !e.notes.length || x(fim) < -vao) continue
      const v = seen.get(i)
      const flash = v && v.v !== 'erro' ? Math.min(1, (now - v.at) / 380) : 1
      const full = seApresenta(events, i, meter)
      const ls = e.notes.map((n) => n.string)
      const lo = Math.min(...ls)
      const hi = Math.max(...ls)
      // Passou sem resposta: ou ninguém está avaliando, ou ela ainda vai chegar.
      const alfa = v?.v === 'erro' ? 0.4 : v ? 0.8 : ahead < -0.3 ? 0.5 : 1
      const X = x(ahead)
      g.globalAlpha = alfa

      if (rotulo === 'nome' && e.chord) {
        const w = x(fim) - X
        const [y0, y1] = [Y(hi) - vao * 0.44, Y(lo) + vao * 0.44]
        const canto = Math.min(vao * 0.2, w / 3)
        g.fillStyle = v ? V_COLOR[v.v] : cores.get(e.chord)!
        g.beginPath()
        g.roundRect(X, y0, w, y1 - y0, canto)
        g.fill()
        g.fillStyle = 'rgb(255 255 255 / 0.45)'
        g.beginPath()
        g.roundRect(X, y0, Math.min(w, vao * 0.11), y1 - y0, canto)
        g.fill()
        if (flash < 1) {
          g.globalAlpha = 0.7 * (1 - flash)
          g.fillStyle = '#fff'
          g.beginPath()
          g.roundRect(X, y0, w, y1 - y0, canto)
          g.fill()
        }
        g.globalAlpha = alfa
        if (e.stroke) seta(g, X + Math.min(w, vao * 1.4) / 2, Y(lo), Math.min(vao * 0.56, w * 0.7), e.stroke)
        // Por último: o nome pode passar por cima do bloco seguinte do mesmo acorde.
        if (full) nomes.push(() => {
          g.globalAlpha = alfa
          g.textAlign = 'left'
          const linhas = Math.max(1, hi - lo - (e.stroke ? 1 : 0))
          nomeia(g, e.chord!, X + vao * 0.24, (Y(hi) + Y(e.stroke ? Math.min(hi, lo + 1) : lo)) / 2, vao * Math.min(1.35, 0.6 + linhas * 0.4), espacoDoNome(events, i, meter) * porTempo - vao * 0.4)
          g.textAlign = 'center'
        })
        continue
      }

      const r = raio * (1 + 0.5 * (1 - flash))
      if (ls.length > 1) {
        g.fillStyle = v ? V_COLOR[v.v] : e.stroke === 'u' ? 'rgb(155 107 255 / 0.85)' : 'rgb(239 231 210 / 0.85)'
        const w = raio * (full ? 0.36 : 0.5)
        g.beginPath()
        g.roundRect(X - w / 2, Y(hi) - raio * 0.9, w, Y(lo) - Y(hi) + raio * 1.8, w / 2)
        g.fill()
        if (e.stroke) seta(g, X, (base + H) / 2, Math.min(raio * 1.2, (H - base) * 0.7), e.stroke, '#b4bbd0')
      }
      if (full) for (const n of e.notes) {
        const cor = v ? V_COLOR[v.v] : FINGER_COLORS[n.finger]
        const y = Y(n.string)
        // O rastro diz quanto a nota dura.
        if (!e.chord && x(fim) - X > raio * 1.3) {
          g.globalAlpha = alfa * 0.45
          g.fillStyle = cor
          g.beginPath()
          g.roundRect(X, y - raio * 0.36, x(fim) - X, raio * 0.72, raio * 0.36)
          g.fill()
          g.globalAlpha = alfa
        }
        g.fillStyle = 'rgb(0 0 0 / 0.45)'
        g.beginPath()
        g.ellipse(X, y + r * 0.14, r, r, 0, 0, 7)
        g.fill()
        g.fillStyle = cor
        g.beginPath()
        g.ellipse(X, y, r, r, 0, 0, 7)
        g.fill()
        g.fillStyle = '#161a29'
        g.font = `800 ${r * 1.25}px ${TEXTO}`
        g.fillText(String(n.fret), X, y + r * 0.06)
      }
      if (full && e.chord) nomes.push(() => {
        g.globalAlpha = alfa
        nomeia(g, e.chord!, X, topo / 2, Math.min(topo * 0.8, vao), espacoDoNome(events, i, meter) * porTempo * 0.95)
      })
    }
    // Os blocos passam por cima dela, e é ela que diz a hora.
    g.globalAlpha = 1
    if (rotulo === 'nome') linhaDeToque(4)
    nomes.forEach((f) => f())
    g.globalAlpha = 1

    // As letras ficam por cima do que já passou.
    g.font = `750 ${Math.min(vao * 0.5, 26)}px ${TEXTO}`
    for (let l = 0; l < 6; l++) {
      g.fillStyle = 'rgb(12 14 26 / 0.8)'
      g.beginPath()
      g.ellipse(vao * 0.5, Y(l), vao * 0.36, vao * 0.36, 0, 0, 7)
      g.fill()
      g.fillStyle = '#efe7d2'
      g.fillText(LANES[l], vao * 0.5, Y(l) + 1)
    }
  },
}
