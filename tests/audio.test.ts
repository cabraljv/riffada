import { describe, expect, it } from 'vitest'
import { chordMatch, CHORD_OK, chroma, detectPitch, noteDistance } from '../src/audio/detect'
import { pluckSamples } from '../src/audio/engine'
import { chordNotes, noteMidi } from '../src/music/chart'
import { freqToMidi } from '../src/music/theory'

const RATE = 44100
const mix = (name: string) => {
  const parts = chordNotes(name).map((n) => pluckSamples(noteMidi(n), RATE, 1))
  const at = Math.floor(RATE * 0.15)
  return Float32Array.from({ length: 8192 }, (_, i) => parts.reduce((s, p) => s + p[at + i], 0) / 6)
}

describe('hearing', () => {
  it('a synthesized string comes out in tune and the tuner gets it right (±4 cents)', () => {
    for (const midi of [40, 45, 50, 55, 59, 64, 69, 76]) {
      const got = detectPitch(pluckSamples(midi, RATE, 1).slice(8000, 16192), RATE)
      expect(got, `midi ${midi}`).not.toBeNull()
      expect(Math.abs(freqToMidi(got!.freq) - midi), `midi ${midi}`).toBeLessThan(0.04)
    }
  })
  it('silence does not become a note', () => expect(detectPitch(new Float32Array(8192), RATE)).toBeNull())
  const names = ['Em', 'E', 'Am', 'A', 'D', 'Dm', 'G', 'C', 'F', 'Bm', 'E5', 'A5', 'G5']
  it('recognizes the chord that was asked for', () => {
    for (const n of names) expect(chordMatch(chroma(mix(n), RATE), n), n).toBeGreaterThan(CHORD_OK)
  })
  it('refuses a swapped chord', () => {
    const wrong: string[] = []
    for (const played of names) for (const asked of names) {
      if (played === asked || asked.endsWith('5') || played.endsWith('5')) continue
      if (chordMatch(chroma(mix(played), RATE), asked) > CHORD_OK) wrong.push(`${played} accepted as ${asked}`)
    }
    expect(wrong).toEqual([])
  })
  it('forgives the wrong octave, but not the wrong note', () => {
    expect(noteDistance(82.4, 40)).toBeLessThan(0.1)
    expect(noteDistance(164.8, 40)).toBeLessThan(0.1)
    expect(noteDistance(87.3, 40)).toBeGreaterThan(0.9)
  })
})
