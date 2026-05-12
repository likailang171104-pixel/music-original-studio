import { buildSmf, downloadBlob } from '../../engine/smf'
import { useStudio } from '../StudioContext'

export function MidiPanel() {
  const { state } = useStudio()
  const p = state.project

  return (
    <section className="panel">
      <header className="panelHead">
        <div>
          <h2>MIDI 生成</h2>
          <p className="muted">
            由当前旋律与和弦时间线生成标准 MIDI（三轨：指挥、旋律、贝司根音）。GM 音色：旋律钢琴、贝司 Acoustic
            Bass。
          </p>
        </div>
        <button
          type="button"
          className="btn primary"
          disabled={p.melody.length === 0}
          onClick={() => {
            const data = buildSmf({
              bpm: p.bpm,
              melody: p.melody,
              chords: p.chords,
              keyRoot: p.keyRoot,
            })
            downloadBlob(`${p.title || 'project'}.mid`, data)
          }}
        >
          导出 MIDI
        </button>
      </header>
      <div className="card">
        <h3>后续扩展位</h3>
        <ul className="list">
          <li>多轨鼓组（GM Channel 10）与弦乐铺底</li>
          <li>可视化钢琴卷帘编辑与力度/控制器</li>
          <li>导入外部 MIDI 再混排</li>
        </ul>
      </div>
    </section>
  )
}
