import type { ChordEvent, NoteEvent } from '../types'
import { chordSymbolToPitchClasses } from './musicTheory'

const PPQ_DEFAULT = 480

function u32be(n: number): Uint8Array {
  const b = new Uint8Array(4)
  b[0] = (n >>> 24) & 0xff
  b[1] = (n >>> 16) & 0xff
  b[2] = (n >>> 8) & 0xff
  b[3] = n & 0xff
  return b
}

function u16be(n: number): Uint8Array {
  const b = new Uint8Array(2)
  b[0] = (n >>> 8) & 0xff
  b[1] = n & 0xff
  return b
}

function encodeVLQ(v: number): Uint8Array {
  const bytes: number[] = []
  bytes.push(v & 0x7f)
  let rest = v >>> 7
  while (rest > 0) {
    bytes.unshift((rest & 0x7f) | 0x80)
    rest >>>= 7
  }
  return Uint8Array.from(bytes)
}

function concat(...parts: Uint8Array[]): Uint8Array {
  const len = parts.reduce((s, p) => s + p.length, 0)
  const out = new Uint8Array(len)
  let o = 0
  for (const p of parts) {
    out.set(p, o)
    o += p.length
  }
  return out
}

function writeChunk(type: string, data: Uint8Array): Uint8Array {
  const tag = new Uint8Array(4)
  for (let i = 0; i < 4; i++) tag[i] = type.charCodeAt(i)
  return concat(tag, u32be(data.length), data)
}

interface AbsEvt {
  tick: number
  bytes: Uint8Array
}

function trackFromEvents(events: AbsEvt[]): Uint8Array {
  events.sort((a, b) => a.tick - b.tick || 0)
  const parts: Uint8Array[] = []
  let lastTick = 0
  for (const ev of events) {
    const delta = ev.tick - lastTick
    lastTick = ev.tick
    parts.push(encodeVLQ(delta), ev.bytes)
  }
  return concat(...parts)
}

function metaText(type: number, text: string): Uint8Array {
  const te = new TextEncoder().encode(text)
  return new Uint8Array([0xff, type, te.length, ...te])
}

function metaTempo(bpm: number): Uint8Array {
  const usq = Math.round(60_000_000 / bpm)
  return new Uint8Array([0xff, 0x51, 0x03, (usq >> 16) & 0xff, (usq >> 8) & 0xff, usq & 0xff])
}

function metaTimeSig(): Uint8Array {
  return new Uint8Array([0xff, 0x58, 0x04, 0x04, 0x02, 0x18, 0x08])
}

function metaEnd(): Uint8Array {
  return new Uint8Array([0xff, 0x2f, 0x00])
}

function noteOn(ch: number, pitch: number, vel: number): Uint8Array {
  return new Uint8Array([0x90 | ch, pitch & 0x7f, vel & 0x7f])
}

function noteOff(ch: number, pitch: number): Uint8Array {
  return new Uint8Array([0x80 | ch, pitch & 0x7f, 0x40])
}

function programChange(ch: number, program: number): Uint8Array {
  return new Uint8Array([0xc0 | ch, program & 0x7f])
}

function bassRootMidi(symbol: string, keyRoot: string): number {
  const pcs = chordSymbolToPitchClasses(symbol, keyRoot)
  const rootPc = pcs[0] ?? 0
  let best = 48 + rootPc
  while (best < 40) best += 12
  while (best > 55) best -= 12
  return best
}

export function buildSmf(params: {
  bpm: number
  ppq?: number
  melody: NoteEvent[]
  chords?: ChordEvent[]
  keyRoot?: string
}): Uint8Array {
  const ppq = params.ppq ?? PPQ_DEFAULT
  const keyRoot = params.keyRoot ?? 'C'
  const melody = params.melody
  const chords = params.chords ?? []

  let maxTick = 0
  for (const n of melody) {
    maxTick = Math.max(maxTick, Math.round((n.startQ + n.durationQ) * ppq))
  }
  for (const c of chords) {
    maxTick = Math.max(maxTick, Math.round((c.startQ + c.durationQ) * ppq))
  }
  maxTick += ppq

  const conductor: AbsEvt[] = [
    { tick: 0, bytes: metaText(0x03, 'Conductor') },
    { tick: 0, bytes: metaTempo(params.bpm) },
    { tick: 0, bytes: metaTimeSig() },
    { tick: maxTick, bytes: metaEnd() },
  ]

  const mel: AbsEvt[] = []
  mel.push({ tick: 0, bytes: metaText(0x03, 'Melody') })
  mel.push({ tick: 0, bytes: programChange(0, 0) })
  for (const n of melody) {
    const st = Math.round(n.startQ * ppq)
    const et = Math.round((n.startQ + n.durationQ) * ppq)
    mel.push({ tick: st, bytes: noteOn(0, n.pitch, n.velocity) })
    mel.push({ tick: et, bytes: noteOff(0, n.pitch) })
  }
  mel.push({ tick: maxTick, bytes: metaEnd() })

  const bass: AbsEvt[] = []
  bass.push({ tick: 0, bytes: metaText(0x03, 'Bass') })
  bass.push({ tick: 0, bytes: programChange(1, 32) })
  for (const c of chords) {
    const st = Math.round(c.startQ * ppq)
    const et = Math.round((c.startQ + c.durationQ) * ppq)
    const root = bassRootMidi(c.symbol, keyRoot)
    bass.push({ tick: st, bytes: noteOn(1, root, 90) })
    bass.push({ tick: et, bytes: noteOff(1, root) })
  }
  bass.push({ tick: maxTick, bytes: metaEnd() })

  const tr0 = trackFromEvents(conductor)
  const tr1 = trackFromEvents(mel)
  const tr2 = trackFromEvents(bass)

  const headerData = concat(u16be(1), u16be(3), u16be(ppq))
  const mthd = writeChunk('MThd', headerData)
  const mtrk0 = writeChunk('MTrk', tr0)
  const mtrk1 = writeChunk('MTrk', tr1)
  const mtrk2 = writeChunk('MTrk', tr2)

  return concat(mthd, mtrk0, mtrk1, mtrk2)
}

export function downloadBlob(filename: string, data: Uint8Array) {
  const copy = new Uint8Array(data.byteLength)
  copy.set(data)
  const blob = new Blob([copy], { type: 'audio/midi' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
