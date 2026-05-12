import { useEffect, useState } from 'react'
import { CHORD_TEMPLATES } from '../../engine/chordTemplates'
import { generateMelody } from '../../engine/melodyGenerator'
import { studioEngine } from '../../engine/studioAudio'
import { PianoRoll } from '../PianoRoll'
import { useStudio } from '../StudioContext'
import type { MoodTag, StyleTag } from '../../types'

export function MelodyPanel() {
  const { state, dispatch } = useStudio()
  const p = state.project
  const [metro, setMetro] = useState(true)
  const [playhead, setPlayhead] = useState(0)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!studioEngine.isPlaying()) return
    const id = window.setInterval(() => {
      setPlayhead(studioEngine.getPlayheadSec())
      setTick((x) => x + 1)
    }, 60)
    return () => window.clearInterval(id)
  }, [tick, p.melody, p.bpm])

  const onGenerate = () => {
    const { melody, chords } = generateMelody({
      bars: p.bars,
      keyRoot: p.keyRoot,
      mode: p.mode,
      mood: p.mood,
      style: p.style,
      chordTemplateId: p.chordTemplateId,
    })
    dispatch({ type: 'REPLACE_MELODY', melody, chords })
  }

  const onPlay = async () => {
    if (p.melody.length === 0) return
    await studioEngine.ensure()
    studioEngine.updateMixer(p.mixer)
    studioEngine.updatePost(p.post)
    setPlayhead(0)
    studioEngine.scheduleMelody(p.melody, p.bpm, {
      metronome: metro,
      totalBars: p.bars,
    })
    setTick((x) => x + 1)
  }

  const onStop = () => {
    studioEngine.stopPlayback()
    setPlayhead(0)
  }

  return (
    <section className="panel">
      <header className="panelHead">
        <div>
          <h2>旋律与简易谱面</h2>
          <p className="muted">规则模板生成 MIDI 事件；下方为钢琴卷帘（非 PDF 简谱）。</p>
        </div>
        <div className="row wrap">
          <label className="field">
            BPM
            <input
              type="number"
              min={40}
              max={200}
              value={p.bpm}
              onChange={(e) =>
                dispatch({ type: 'PATCH_PROJECT', patch: { bpm: Number(e.target.value) } })
              }
            />
          </label>
          <label className="field">
            调
            <select
              value={p.keyRoot}
              onChange={(e) => dispatch({ type: 'PATCH_PROJECT', patch: { keyRoot: e.target.value } })}
            >
              {['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            调式
            <select
              value={p.mode}
              onChange={(e) =>
                dispatch({
                  type: 'PATCH_PROJECT',
                  patch: { mode: e.target.value as 'major' | 'minor' },
                })
              }
            >
              <option value="major">大调</option>
              <option value="minor">小调</option>
            </select>
          </label>
          <label className="field">
            小节数
            <input
              type="number"
              min={4}
              max={32}
              value={p.bars}
              onChange={(e) =>
                dispatch({ type: 'PATCH_PROJECT', patch: { bars: Number(e.target.value) } })
              }
            />
          </label>
          <label className="field">
            情绪
            <select
              value={p.mood}
              onChange={(e) =>
                dispatch({ type: 'PATCH_PROJECT', patch: { mood: e.target.value as MoodTag } })
              }
            >
              <option value="bright">欢快</option>
              <option value="melancholic">悲伤</option>
              <option value="calm">舒缓</option>
              <option value="energetic">激昂</option>
            </select>
          </label>
          <label className="field">
            曲风
            <select
              value={p.style}
              onChange={(e) =>
                dispatch({ type: 'PATCH_PROJECT', patch: { style: e.target.value as StyleTag } })
              }
            >
              <option value="pop">流行</option>
              <option value="guofeng">国风（五声倾向）</option>
              <option value="rap">Rap（更密节奏）</option>
            </select>
          </label>
          <label className="field">
            和弦模板
            <select
              value={p.chordTemplateId}
              onChange={(e) =>
                dispatch({ type: 'PATCH_PROJECT', patch: { chordTemplateId: e.target.value } })
              }
            >
              {CHORD_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label className="check">
            <input type="checkbox" checked={metro} onChange={(e) => setMetro(e.target.checked)} />
            节拍器
          </label>
          <button type="button" className="btn primary" onClick={onGenerate}>
            生成旋律 + 和弦轨
          </button>
          <button type="button" className="btn" disabled={p.melody.length === 0} onClick={onPlay}>
            试听
          </button>
          <button type="button" className="btn danger" onClick={onStop}>
            停止
          </button>
        </div>
      </header>

      <div className="card">
        <div className="row spread">
          <span className="muted">
            音符数：{p.melody.length}；和弦块：{p.chords.length}
            {studioEngine.isPlaying() ? ` · 播放中 ${playhead.toFixed(2)}s` : ''}
          </span>
        </div>
        <PianoRoll notes={p.melody} bars={p.bars} bpm={p.bpm} playheadSec={playhead} />
      </div>
    </section>
  )
}
