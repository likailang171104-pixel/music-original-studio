import { studioEngine } from '../../engine/studioAudio'
import { useStudio } from '../StudioContext'

export function MixerPanel() {
  const { state, dispatch } = useStudio()
  const m = state.project.mixer

  const push = (patch: Partial<typeof m>) => {
    const next = { ...m, ...patch }
    dispatch({ type: 'PATCH_PROJECT', patch: { mixer: next } })
    if (studioEngine.hasContext()) studioEngine.updateMixer(next)
  }

  const autoBalance = () => {
    push({
      masterDb: -1.5,
      melodyDb: -5,
      drumsDb: -20,
      vocalDb: -3,
      melodyPan: 0.08,
      vocalPan: -0.08,
    })
  }

  return (
    <section className="panel">
      <header className="panelHead">
        <div>
          <h2>混音器</h2>
          <p className="muted">多轨电平与声像；与 Web Audio 总线联动（初始化音频后实时生效）。</p>
        </div>
        <button type="button" className="btn" onClick={autoBalance}>
          一键粗平衡
        </button>
      </header>
      <div className="card sliders">
        <label>
          主输出 (dB)
          <input
            type="range"
            min={-24}
            max={6}
            step={0.5}
            value={m.masterDb}
            onChange={(e) => push({ masterDb: Number(e.target.value) })}
          />
          <span>{m.masterDb.toFixed(1)}</span>
        </label>
        <label>
          旋律 (dB)
          <input
            type="range"
            min={-40}
            max={6}
            step={0.5}
            value={m.melodyDb}
            onChange={(e) => push({ melodyDb: Number(e.target.value) })}
          />
          <span>{m.melodyDb.toFixed(1)}</span>
        </label>
        <label>
          节拍器 / 打击 (dB)
          <input
            type="range"
            min={-50}
            max={0}
            step={0.5}
            value={m.drumsDb}
            onChange={(e) => push({ drumsDb: Number(e.target.value) })}
          />
          <span>{m.drumsDb.toFixed(1)}</span>
        </label>
        <label>
          人声 (dB)
          <input
            type="range"
            min={-40}
            max={6}
            step={0.5}
            value={m.vocalDb}
            onChange={(e) => push({ vocalDb: Number(e.target.value) })}
          />
          <span>{m.vocalDb.toFixed(1)}</span>
        </label>
        <label>
          旋律声像
          <input
            type="range"
            min={-1}
            max={1}
            step={0.05}
            value={m.melodyPan}
            onChange={(e) => push({ melodyPan: Number(e.target.value) })}
          />
          <span>{m.melodyPan.toFixed(2)}</span>
        </label>
        <label>
          人声声像
          <input
            type="range"
            min={-1}
            max={1}
            step={0.05}
            value={m.vocalPan}
            onChange={(e) => push({ vocalPan: Number(e.target.value) })}
          />
          <span>{m.vocalPan.toFixed(2)}</span>
        </label>
      </div>
    </section>
  )
}
