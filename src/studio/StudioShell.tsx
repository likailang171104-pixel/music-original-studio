import { LyricsPanel } from './panels/LyricsPanel'
import { MelodyPanel } from './panels/MelodyPanel'
import { MidiPanel } from './panels/MidiPanel'
import { MixerPanel } from './panels/MixerPanel'
import { PostPanel } from './panels/PostPanel'
import { ProjectPanel } from './panels/ProjectPanel'
import { RecordPanel } from './panels/RecordPanel'
import { useStudio } from './StudioContext'
import type { StudioTab } from '../types'

const NAV: { id: StudioTab; label: string }[] = [
  { id: 'lyrics', label: '歌词' },
  { id: 'melody', label: '旋律 / 谱面' },
  { id: 'midi', label: 'MIDI' },
  { id: 'mixer', label: '混音器' },
  { id: 'record', label: '人声录制' },
  { id: 'post', label: '后期' },
  { id: 'project', label: '工程' },
]

export function StudioShell() {
  const { state, dispatch } = useStudio()

  return (
    <div className="studioRoot">
      <aside className="nav">
        <div className="brand">
          <div className="brandTitle">音乐原创制作器</div>
          <div className="brandSub">Web 端原型 · 规则模板 + 小模型占位</div>
        </div>
        <nav>
          {NAV.map((n) => (
            <button
              key={n.id}
              type="button"
              className={state.tab === n.id ? 'navBtn active' : 'navBtn'}
              onClick={() => dispatch({ type: 'SET_TAB', tab: n.id })}
            >
              {n.label}
            </button>
          ))}
        </nav>
      </aside>
      <main className="main">
        {state.tab === 'lyrics' && <LyricsPanel />}
        {state.tab === 'melody' && <MelodyPanel />}
        {state.tab === 'midi' && <MidiPanel />}
        {state.tab === 'mixer' && <MixerPanel />}
        {state.tab === 'record' && <RecordPanel />}
        {state.tab === 'post' && <PostPanel />}
        {state.tab === 'project' && <ProjectPanel />}
      </main>
    </div>
  )
}
