import type { ChordEvent, MoodTag, NoteEvent, StyleTag } from '../types'
import { templateById } from './chordTemplates'
import {
  chordSymbolToPitchClasses,
  parseRootMidi,
  quantizeToScale,
  scalePitchClasses,
} from './musicTheory'
import { uid } from './ids'

function pickClosestMidi(prev: number, chordPcs: number[], keyRoot: string): number {
  const base = parseRootMidi(keyRoot, 4)
  const basePc = ((base % 12) + 12) % 12
  let best = prev
  let bestDist = 9999
  for (const pc of chordPcs) {
    const delta = ((pc - basePc + 12) % 12)
    for (const k of [-1, 0, 1, 2]) {
      const m = base + delta + 12 * k
      if (m < 48 || m > 84) continue
      const d = Math.abs(m - prev)
      if (d < bestDist) {
        bestDist = d
        best = m
      }
    }
  }
  return best
}

function pentatonicSubset(pcs: number[]): number[] {
  if (pcs.length < 5) return pcs
  return [pcs[0], pcs[1], pcs[2], pcs[4], pcs[5]]
}

function mergeNotes(raw: { startQ: number; durQ: number; pitch: number }[]): NoteEvent[] {
  if (raw.length === 0) return []
  const out: NoteEvent[] = []
  let cur = { ...raw[0], id: uid('n') }
  for (let i = 1; i < raw.length; i++) {
    const n = raw[i]
    const samePitch = n.pitch === cur.pitch
    const contiguous = Math.abs(n.startQ - (cur.startQ + cur.durQ)) < 0.001
    if (samePitch && contiguous) {
      cur.durQ += n.durQ
    } else {
      out.push({
        id: cur.id,
        pitch: cur.pitch,
        startQ: cur.startQ,
        durationQ: cur.durQ,
        velocity: 96,
      })
      cur = { ...n, id: uid('n') }
    }
  }
  out.push({
    id: cur.id,
    pitch: cur.pitch,
    startQ: cur.startQ,
    durationQ: cur.durQ,
    velocity: 96,
  })
  return out
}

export function generateChords(bars: number, chordTemplateId: string): ChordEvent[] {
  const { progression } = templateById(chordTemplateId)
  const chords: ChordEvent[] = []
  for (let b = 0; b < bars; b++) {
    const sym = progression[b % progression.length]
    chords.push({
      id: uid('c'),
      symbol: sym,
      startQ: b * 4,
      durationQ: 4,
    })
  }
  return chords
}

export function generateMelody(params: {
  bars: number
  keyRoot: string
  mode: 'major' | 'minor'
  mood: MoodTag
  style: StyleTag
  chordTemplateId: string
}): { melody: NoteEvent[]; chords: ChordEvent[] } {
  const { bars, keyRoot, mode, mood, style, chordTemplateId } = params
  const { progression } = templateById(chordTemplateId)
  const scalePcs = scalePitchClasses(keyRoot, mode)
  const totalQ = bars * 4
  let t = 0
  let last = parseRootMidi(keyRoot, 4) + 7
  const raw: { startQ: number; durQ: number; pitch: number }[] = []

  while (t < totalQ - 0.01) {
    const bar = Math.floor(t / 4)
    const sym = progression[bar % progression.length]
    let chordPcs = chordSymbolToPitchClasses(sym, keyRoot)
    if (style === 'guofeng') {
      const pent = pentatonicSubset(scalePcs)
      chordPcs = chordPcs.filter((p) => pent.includes(p))
      if (chordPcs.length === 0) chordPcs = pent
    }

    let pitch = pickClosestMidi(last, chordPcs, keyRoot)
    pitch = quantizeToScale(pitch, scalePcs)

    let step = 0.5
    if (mood === 'calm' && Math.random() < 0.55) step = 1
    if (mood === 'energetic' && Math.random() < 0.45) step = 0.25
    if (style === 'rap') step = 0.25

    let dur = step
    if (style === 'rap' && Math.random() < 0.35) dur = 0.125
    if (mood === 'melancholic' && Math.random() < 0.25) dur = Math.min(1.5, totalQ - t)

    dur = Math.min(dur, totalQ - t)
    if (dur < 0.12) dur = 0.25

    raw.push({ startQ: t, durQ: dur, pitch })
    last = pitch
    t += dur
  }

  return {
    melody: mergeNotes(raw),
    chords: generateChords(bars, chordTemplateId),
  }
}
