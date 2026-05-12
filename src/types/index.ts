export type SectionKind = 'verse' | 'chorus' | 'bridge' | 'intro' | 'outro'

export interface LyricLine {
  id: string
  text: string
}

export interface LyricSection {
  id: string
  kind: SectionKind
  title: string
  lines: LyricLine[]
}

export interface LyricsDoc {
  sections: LyricSection[]
}

export interface NoteEvent {
  id: string
  /** MIDI pitch 0–127 */
  pitch: number
  /** Start time in quarter-note units from project start */
  startQ: number
  /** Duration in quarter-note units */
  durationQ: number
  velocity: number
}

export interface ChordEvent {
  id: string
  symbol: string
  startQ: number
  durationQ: number
}

export type MoodTag = 'bright' | 'melancholic' | 'calm' | 'energetic'
export type StyleTag = 'pop' | 'guofeng' | 'rap'

export interface MixerSettings {
  masterDb: number
  melodyDb: number
  drumsDb: number
  vocalDb: number
  melodyPan: number
  vocalPan: number
}

export interface PostSettings {
  /** dB-ish UI gain for three bands (linear mapping in engine) */
  eqLow: number
  eqMid: number
  eqHigh: number
  reverbSend: number
  compAmount: number
}

export interface StudioProject {
  version: 1
  title: string
  bpm: number
  keyRoot: string
  mode: 'major' | 'minor'
  bars: number
  mood: MoodTag
  style: StyleTag
  chordTemplateId: string
  lyrics: LyricsDoc
  melody: NoteEvent[]
  chords: ChordEvent[]
  mixer: MixerSettings
  post: PostSettings
  /** Last vocal take as base64 data URL (small demo; replace with IndexedDB for real use) */
  vocalDataUrl: string | null
}

export type StudioTab =
  | 'lyrics'
  | 'melody'
  | 'midi'
  | 'mixer'
  | 'record'
  | 'post'
  | 'project'
