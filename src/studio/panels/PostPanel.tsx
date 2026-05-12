import { studioEngine } from '../../engine/studioAudio'
import { useStudio } from '../StudioContext'

export function PostPanel() {
  const { state, dispatch } = useStudio()
  const p = state.project.post

  const push = (patch: Partial<typeof p>) => {
    const next = { ...p, ...patch }
    dispatch({ type: 'PATCH_PROJECT', patch: { post: next } })
    if (studioEngine.hasContext()) studioEngine.updatePost(next)
  }

  return (
    <section className="panel">
      <header className="panelHead">
        <div>
          <h2>后期处理</h2>
          <p className="muted">母线 EQ、压缩与混响干湿（卷积脉冲）；属轻量演示链路。</p>
        </div>
      </header>
      <div className="card sliders">
        <label>
          低频 (相对)
          <input
            type="range"
            min={-30}
            max={30}
            step={1}
            value={p.eqLow}
            onChange={(e) => push({ eqLow: Number(e.target.value) })}
          />
          <span>{p.eqLow}</span>
        </label>
        <label>
          中频
          <input
            type="range"
            min={-30}
            max={30}
            step={1}
            value={p.eqMid}
            onChange={(e) => push({ eqMid: Number(e.target.value) })}
          />
          <span>{p.eqMid}</span>
        </label>
        <label>
          高频
          <input
            type="range"
            min={-30}
            max={30}
            step={1}
            value={p.eqHigh}
            onChange={(e) => push({ eqHigh: Number(e.target.value) })}
          />
          <span>{p.eqHigh}</span>
        </label>
        <label>
          混响发送 (%)
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={p.reverbSend}
            onChange={(e) => push({ reverbSend: Number(e.target.value) })}
          />
          <span>{p.reverbSend}</span>
        </label>
        <label>
          压缩强度 (%)
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={p.compAmount}
            onChange={(e) => push({ compAmount: Number(e.target.value) })}
          />
          <span>{p.compAmount}</span>
        </label>
      </div>
    </section>
  )
}
