import { useStudio } from '../StudioContext'
import type { StudioProject } from '../../types'

export function ProjectPanel() {
  const { state, dispatch, reset } = useStudio()
  const p = state.project

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(p, null, 2)], { type: 'application/json;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${p.title || 'project'}.mos.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const uploadJson = (file: File) => {
    const r = new FileReader()
    r.onload = () => {
      try {
        const obj = JSON.parse(String(r.result)) as StudioProject
        if (obj.version !== 1) throw new Error('未知工程版本')
        dispatch({ type: 'RESET_PROJECT', project: obj })
      } catch (e) {
        alert(`工程解析失败：${e instanceof Error ? e.message : String(e)}`)
      }
    }
    r.readAsText(file, 'utf-8')
  }

  return (
    <section className="panel">
      <header className="panelHead">
        <div>
          <h2>工程与导出</h2>
          <p className="muted">工程为 JSON（含人声 take 的 data URL 可能较大）；云端备份与 MP3 导出可后续接入。</p>
        </div>
      </header>
      <div className="grid2">
        <div className="card">
          <h3>元数据</h3>
          <label className="field block">
            作品标题
            <input
              value={p.title}
              onChange={(e) => dispatch({ type: 'PATCH_PROJECT', patch: { title: e.target.value } })}
            />
          </label>
          <div className="row wrap">
            <button type="button" className="btn primary" onClick={downloadJson}>
              下载工程 JSON
            </button>
            <label className="btn fileBtn">
              打开工程
              <input
                type="file"
                accept="application/json,.json"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) uploadJson(f)
                  e.target.value = ''
                }}
              />
            </label>
            <button type="button" className="btn danger" onClick={reset}>
              新建工程
            </button>
          </div>
        </div>
        <div className="card">
          <h3>说明</h3>
          <ul className="list">
            <li>旋律试听使用合成器音色；导出 MIDI 使用 GM 程序号。</li>
            <li>总线录音为 WebM/Opus，适合快速 demo，正式发行需接入离线渲染与母带。</li>
            <li>PDF 简谱、版权登记、音源商店为后续迭代模块。</li>
          </ul>
        </div>
      </div>
    </section>
  )
}
