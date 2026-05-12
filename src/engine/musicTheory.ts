/** MIDI note for root in octave 4 */
const roots: Record<string, number> = {
  C: 60,
  'C#': 61,
  D: 62,
  'D#': 63,
  E: 64,
  F: 65,
  'F#': 66,
  G: 67,
  'G#': 68,
  A: 69,
  'A#': 70,
  B: 71,
}

const majorIntervals = [0, 2, 4, 5, 7, 9, 11]
const naturalMinorIntervals = [0, 2, 3, 5, 7, 8, 10]

export function parseRootMidi(root: string, octave: number): number {
  const base = roots[root]
  if (base === undefined) return 60
  return base + (octave - 4) * 12
}

export function scalePitchClasses(root: string, mode: 'major' | 'minor'): number[] {
  const r = roots[root] ?? 60
  const pcRoot = ((r % 12) + 12) % 12
  const iv = mode === 'major' ? majorIntervals : naturalMinorIntervals
  return iv.map((x) => (pcRoot + x) % 12)
}

export function quantizeToScale(midi: number, pcs: number[]): number {
  const pc = ((midi % 12) + 12) % 12
  const octave = Math.floor(midi / 12)
  if (pcs.includes(pc)) return midi
  let best = midi
  let bestDist = 99
  for (const p of pcs) {
    for (const delta of [-12, 0, 12]) {
      const c = octave * 12 + p + delta
      const d = Math.abs(c - midi)
      if (d < bestDist) {
        bestDist = d
        best = c
      }
    }
  }
  return best
}

/** Diatonic triads in major key on keyRoot (pop progressions). */
export function chordSymbolToPitchClasses(symbol: string, keyRoot: string): number[] {
  const keyPc = ((roots[keyRoot] ?? 60) % 12 + 12) % 12
  const majorScale = [0, 2, 4, 5, 7, 9, 11]
  const roman = symbol.toUpperCase().replace(/M$/, '')
  const table: Record<string, { deg: number; q: 'maj' | 'min' | 'dim' }> = {
    I: { deg: 0, q: 'maj' },
    II: { deg: 1, q: 'min' },
    III: { deg: 2, q: 'min' },
    IV: { deg: 3, q: 'maj' },
    V: { deg: 4, q: 'maj' },
    VI: { deg: 5, q: 'min' },
    VII: { deg: 6, q: 'dim' },
  }
  const entry = table[roman] ?? { deg: 0, q: 'maj' as const }
  const rootPc = (keyPc + majorScale[entry.deg]) % 12
  if (entry.q === 'maj') return [rootPc, (rootPc + 4) % 12, (rootPc + 7) % 12]
  if (entry.q === 'min') return [rootPc, (rootPc + 3) % 12, (rootPc + 7) % 12]
  return [rootPc, (rootPc + 3) % 12, (rootPc + 6) % 12]
}
