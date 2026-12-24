import { songOfFile } from './file'
import { RATE } from './signal'

type Answer = { ok: boolean; points: number; link: { coverage: number; shift: number }; error?: string }
const button = document.getElementById('link-all') as HTMLButtonElement
const count = document.getElementById('count')!

button.onclick = async () => {
  button.disabled = true
  const list = (await (await fetch('/api/recordings/_list')).json()) as string[]
  const body = document.getElementById('rows')!
  body.replaceChildren()
  const lines = list.map((f) => { const l = body.appendChild(document.createElement('tr')); for (const t of [f, songOfFile(f)?.title ?? '', '', '', '', '']) l.appendChild(document.createElement('td')).textContent = t; return [...l.children] as HTMLElement[] })
  let next = 0, done = 0, linked = 0
  const lane = async () => {
    const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    while (next < list.length) {
      const i = next++
      const c = lines[i]
      const m = songOfFile(list[i])
      const say = (t: string, yes: boolean) => { c[2].textContent = t; c[2].className = yes ? 'yes' : 'no' }
      try {
        if (!m) { say('Name not recognized', false); continue }
        const b = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await (await fetch(`/api/recordings/_source/${i}`)).arrayBuffer())
        const mono = new Float32Array(b.length)
        for (let k = 0; k < b.numberOfChannels; k++) { const d = b.getChannelData(k); for (let j = 0; j < d.length; j++) mono[j] += d[j] / b.numberOfChannels }
        const r = await new Promise<Answer>((ok) => { w.onmessage = (e) => ok(e.data); w.postMessage({ id: m.id, mono }, [mono.buffer]) })
        if (r.error) throw new Error(r.error)
        c[3].textContent = `${Math.round(r.link.coverage * 100)}%`
        c[4].textContent = r.points.toFixed(2)
        c[5].textContent = String(r.link.shift)
        const s = await fetch(`/api/recordings/_link/${m.id}`, r.ok ? { method: 'PUT', body: JSON.stringify({ ...r.link, source: list[i] }) } : { method: 'DELETE' })
        if (!s.ok) throw new Error(`not saved (${s.status})`)
        if (r.ok) linked++
        say(r.ok ? 'Linked' : 'The sound does not match the sheet', r.ok)
      } catch (e) {
        say(String(e), false)
      } finally {
        count.textContent = `${++done} of ${list.length}, ${linked} linked`
      }
    }
    w.terminate()
  }
  await Promise.all(Array.from({ length: Math.max(1, Math.min(5, navigator.hardwareConcurrency >> 1)) }, lane))
  count.textContent += '. Done.'
  button.disabled = false
}
