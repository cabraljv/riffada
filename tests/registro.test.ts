// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Evento } from '../src/log/eventos'
import { log, telaDe } from '../src/log/log'

const acorde = (ok: boolean): Evento => ({ tipo: 'acorde', acorde: 'F', como: 'ouvido', ok, ms: 1 })

describe('banco do registro', () => {
  beforeEach(() => log.apagar())

  it('grava, soma as habilidades e entrega em páginas', async () => {
    for (let i = 0; i < 5; i++) log.ev(acorde(i > 1))
    await log.gravar()
    log.ev(acorde(true))
    expect(await log.habilidades()).toMatchObject([{ k: 'acorde:F', n: 6, certas: 4, ultimas: '001111' }])
    const um = await log.proximos(0, 4)
    const dois = await log.proximos(um.ate, 4)
    expect([um.lista.length, dois.lista.length]).toEqual([4, 2])
    expect(new Set([...um.lista, ...dois.lista].map((e) => e.eid)).size).toBe(6)
    expect((await log.proximos(dois.ate, 4)).lista).toEqual([])
  })
  it('voltar depois de meia hora abre outra sessão, uma vez só', async () => {
    log.ev(acorde(true))
    const agora = Date.now()
    const relogio = vi.spyOn(Date, 'now').mockReturnValue(agora + 31 * 60_000)
    log.ev(acorde(true))
    log.ev(acorde(true))
    relogio.mockRestore()
    const tudo = await log.tudo()
    expect(tudo.map((e) => e.tipo)).toEqual(['acorde', 'sessao', 'acorde', 'acorde'])
    expect(new Set(tudo.map((e) => e.sid)).size).toBe(2)
  })
  it('a cifra que vem no endereço não entra no registro', () => {
    expect(telaDe(['musicas', 'nova', 'cifra inteira'])).toBe('musicas/nova')
  })
})
