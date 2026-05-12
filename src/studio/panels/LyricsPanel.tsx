import { useMemo, useState } from 'react'
import {
  generateLyricsDoc,
  lyricsToLrc,
  lyricsToTxt,
  parseTxtToDoc,
  refineLyricsWithSmallModel,
} from '../../engine/lyricsGenerator'
import { useStudio } from '../StudioContext'
import type { MoodTag, StyleTag } from '../../types'

export function LyricsPanel() {
  const { state, dispatch } = useStudio()
  const { lyrics, style, mood } = state.project
  const [busy, setBusy] = useState(false)

  const theme = useMemo(() => state.project.title, [state.project.title])

  return (
    <section className="panel">
      <header className="panelHead">
        <div>
          <h2>歌词生成</h2>
          <p className="muted">规则模板为主，润色为「小模型」占位流程（可替换为服务端 API）。</p>
        </div>
        <div className="row">
          <label className="field">
            曲风
            <select
              value={style}
              onChange={(e) =>
                dispatch({ type: 'PATCH_PROJECT', patch: { style: e.target.value as StyleTag } })
              }
            >
              <option value="pop">流行</option>
              <option value="guofeng">国风</option>
              <option value="rap">Rap</option>
            </select>
          </label>
          <label className="field">
            情绪
            <select
              value={mood}
              onChange={(e) =>
                dispatch({ type: 'PATCH_PROJECT', patch: { mood: e.target.value as MoodTag } })
              }
            >
              <option value="bright">明亮</option>
              <option value="melancholic">伤感</option>
              <option value="calm">舒缓</option>
              <option value="energetic">激昂</option>
            </select>
          </label>
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              dispatch({
                type: 'REPLACE_LYRICS',
                lyrics: generateLyricsDoc({ theme, style, mood }),
              })
            }}
          >
            智能生成
          </button>
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              try {
                const next = await refineLyricsWithSmallModel(lyrics)
                dispatch({ type: 'REPLACE_LYRICS', lyrics: next })
              } finally {
                setBusy(false)
              }
            }}
          >
            {busy ? '润色中…' : '一键润色'}
          </button>
        </div>
      </header>

      <div className="grid2">
        <div className="card">
          <h3>分段编辑</h3>
          <div className="sections">
            {lyrics.sections.map((sec) => (
              <div key={sec.id} className="secBlock">
                <div className="secTitle">
                  <span className="pill">{sec.kind}</span>
                  <input
                    value={sec.title}
                    onChange={(e) => {
                      const next = {
                        ...lyrics,
                        sections: lyrics.sections.map((s) =>
                          s.id === sec.id ? { ...s, title: e.target.value } : s,
                        ),
                      }
                      dispatch({ type: 'REPLACE_LYRICS', lyrics: next })
                    }}
                  />
                </div>
                {sec.lines.map((ln) => (
                  <input
                    key={ln.id}
                    className="lineInput"
                    value={ln.text}
                    onChange={(e) => {
                      const next = {
                        ...lyrics,
                        sections: lyrics.sections.map((s) =>
                          s.id !== sec.id
                            ? s
                            : {
                                ...s,
                                lines: s.lines.map((l) =>
                                  l.id === ln.id ? { ...l, text: e.target.value } : l,
                                ),
                              },
                        ),
                      }
                      dispatch({ type: 'REPLACE_LYRICS', lyrics: next })
                    }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <h3>导入 / 导出</h3>
          <p className="muted">支持从纯文本分段（[段落名] 开头）导入；导出 TXT / LRC。</p>
          <textarea
            className="monoArea"
            rows={10}
            defaultValue={lyricsToTxt(lyrics)}
            key={lyrics.sections.map((s) => s.id).join('|')}
            onBlur={(e) => {
              const t = e.target.value
              if (!t.trim()) return
              dispatch({ type: 'REPLACE_LYRICS', lyrics: parseTxtToDoc(t) })
            }}
          />
          <div className="row wrap">
            <button
              type="button"
              className="btn"
              onClick={() => {
                const blob = new Blob([lyricsToTxt(lyrics)], { type: 'text/plain;charset=utf-8' })
                const a = document.createElement('a')
                a.href = URL.createObjectURL(blob)
                a.download = `${state.project.title || 'lyrics'}.txt`
                a.click()
                URL.revokeObjectURL(a.href)
              }}
            >
              导出 TXT
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                const blob = new Blob([lyricsToLrc(lyrics)], { type: 'text/plain;charset=utf-8' })
                const a = document.createElement('a')
                a.href = URL.createObjectURL(blob)
                a.download = `${state.project.title || 'lyrics'}.lrc`
                a.click()
                URL.revokeObjectURL(a.href)
              }}
            >
              导出 LRC
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
