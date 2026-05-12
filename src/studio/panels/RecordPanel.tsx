import { useRef, useState } from 'react'
import { studioEngine } from '../../engine/studioAudio'
import { useStudio } from '../StudioContext'

export function RecordPanel() {
  const { state, dispatch } = useStudio()
  const p = state.project
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const audioRef = useRef<HTMLAudioElement>(null)

  const durationMs = () => Math.ceil(p.bars * 4 * (60 / p.bpm) * 1000) + 400

  const blobToDataUrl = (blob: Blob) =>
    new Promise<string>((resolve, reject) => {
      const r = new FileReader()
      r.onload = () => resolve(String(r.result))
      r.onerror = () => reject(new Error('read failed'))
      r.readAsDataURL(blob)
    })

  const armMic = async () => {
    setBusy(true)
    try {
      await studioEngine.ensure()
      await studioEngine.attachMic()
      setStatus('麦克风已接入（可与人声轨一起进总线）。')
    } catch (e) {
      setStatus(`麦克风失败：${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setBusy(false)
    }
  }

  const disarmMic = () => {
    studioEngine.detachMic()
    setStatus('麦克风已断开。')
  }

  const recordMix = async () => {
    if (p.melody.length === 0) {
      setStatus('请先生成旋律，再录制伴奏+人声混音。')
      return
    }
    setBusy(true)
    try {
      await studioEngine.ensure()
      studioEngine.updateMixer(p.mixer)
      studioEngine.updatePost(p.post)
      await studioEngine.startRecorder()
      studioEngine.scheduleMelody(p.melody, p.bpm, {
        metronome: false,
        totalBars: p.bars,
      })
      await new Promise((r) => setTimeout(r, durationMs()))
      const blob = await studioEngine.stopRecorder()
      studioEngine.stopPlayback()
      if (!blob) {
        setStatus('未得到录音数据。')
        return
      }
      const url = await blobToDataUrl(blob)
      dispatch({ type: 'PATCH_PROJECT', patch: { vocalDataUrl: url } })
      setStatus('已保存一次「总线」录音到工程（WebM）。可在下方试听。')
      if (audioRef.current) {
        audioRef.current.src = url
        audioRef.current.load()
      }
    } catch (e) {
      setStatus(`录制失败：${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel">
      <header className="panelHead">
        <div>
          <h2>人声录制</h2>
          <p className="muted">
            浏览器内录：先接麦克风，再「录制总线」会在旋律播放期间把混音写入 WebM（含人声轨）。需 HTTPS 或
            localhost。
          </p>
        </div>
      </header>
      <div className="card">
        <div className="row wrap">
          <button type="button" className="btn" disabled={busy} onClick={armMic}>
            接入麦克风
          </button>
          <button type="button" className="btn danger" disabled={busy} onClick={disarmMic}>
            断开麦克风
          </button>
          <button type="button" className="btn primary" disabled={busy} onClick={recordMix}>
            播放旋律并录制总线
          </button>
        </div>
        <p className="muted">{status}</p>
        <audio ref={audioRef} controls className="audioPreview" />
      </div>
    </section>
  )
}
