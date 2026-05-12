import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react'
import type { LyricsDoc, StudioProject, StudioTab } from '../types'
import { generateLyricsDoc } from '../engine/lyricsGenerator'

export interface StudioState {
  tab: StudioTab
  project: StudioProject
}

export type StudioAction =
  | { type: 'SET_TAB'; tab: StudioTab }
  | { type: 'PATCH_PROJECT'; patch: Partial<StudioProject> }
  | { type: 'REPLACE_LYRICS'; lyrics: LyricsDoc }
  | { type: 'REPLACE_MELODY'; melody: StudioProject['melody']; chords: StudioProject['chords'] }
  | { type: 'RESET_PROJECT'; project: StudioProject }

function createDefaultProject(): StudioProject {
  const lyrics = generateLyricsDoc({ theme: '', style: 'pop', mood: 'bright' })
  return {
    version: 1,
    title: '未命名作品',
    bpm: 92,
    keyRoot: 'C',
    mode: 'major',
    bars: 8,
    mood: 'bright',
    style: 'pop',
    chordTemplateId: 'pop_1645',
    lyrics,
    melody: [],
    chords: [],
    mixer: {
      masterDb: -1,
      melodyDb: -4,
      drumsDb: -18,
      vocalDb: -2,
      melodyPan: 0,
      vocalPan: 0,
    },
    post: { eqLow: 0, eqMid: 0, eqHigh: 0, reverbSend: 18, compAmount: 35 },
    vocalDataUrl: null,
  }
}

function reducer(state: StudioState, action: StudioAction): StudioState {
  switch (action.type) {
    case 'SET_TAB':
      return { ...state, tab: action.tab }
    case 'PATCH_PROJECT':
      return { ...state, project: { ...state.project, ...action.patch } }
    case 'REPLACE_LYRICS':
      return { ...state, project: { ...state.project, lyrics: action.lyrics } }
    case 'REPLACE_MELODY':
      return {
        ...state,
        project: { ...state.project, melody: action.melody, chords: action.chords },
      }
    case 'RESET_PROJECT':
      return { ...state, project: action.project }
    default:
      return state
  }
}

const Ctx = createContext<{
  state: StudioState
  dispatch: Dispatch<StudioAction>
  reset: () => void
} | null>(null)

export function StudioProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => ({
    tab: 'lyrics' as const,
    project: createDefaultProject(),
  }))
  const reset = useCallback(() => {
    dispatch({ type: 'RESET_PROJECT', project: createDefaultProject() })
  }, [])
  const value = useMemo(() => ({ state, dispatch, reset }), [state, dispatch, reset])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStudio() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStudio must be used within StudioProvider')
  return v
}
