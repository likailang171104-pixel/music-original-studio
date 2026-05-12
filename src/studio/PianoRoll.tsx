import { useEffect, useMemo, useRef } from 'react'
import type { NoteEvent } from '../types'

const LOW = 52
const HIGH = 79

export function PianoRoll({
  notes,
  bars,
  playheadSec,
  bpm,
}: {
  notes: NoteEvent[]
  bars: number
  playheadSec: number
  bpm: number
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const totalQ = bars * 4
  const spq = 60 / bpm

  const layout = useMemo(() => {
    const w = 960
    const h = 280
    const padL = 44
    const padT = 10
    const innerW = w - padL - 8
    const innerH = h - padT - 8
    return { w, h, padL, padT, innerW, innerH }
  }, [])

  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const { w, h, padL, padT, innerW, innerH } = layout
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    c.width = Math.floor(w * dpr)
    c.height = Math.floor(h * dpr)
    c.style.width = `${w}px`
    c.style.height = `${h}px`
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    ctx.fillStyle = '#0f1118'
    ctx.fillRect(0, 0, w, h)

    const rows = HIGH - LOW + 1
    const rowH = innerH / rows
    ctx.strokeStyle = '#222633'
    ctx.lineWidth = 1
    for (let i = 0; i <= rows; i++) {
      const y = padT + i * rowH
      ctx.beginPath()
      ctx.moveTo(padL, y)
      ctx.lineTo(padL + innerW, y)
      ctx.stroke()
    }
    const beats = bars * 4
    for (let b = 0; b <= beats; b++) {
      const x = padL + (b / beats) * innerW
      ctx.strokeStyle = b % 4 === 0 ? '#2f3548' : '#1c2030'
      ctx.beginPath()
      ctx.moveTo(x, padT)
      ctx.lineTo(x, padT + innerH)
      ctx.stroke()
    }

    ctx.fillStyle = '#8b93a7'
    ctx.font = '11px ui-monospace, Consolas, monospace'
    for (let p = LOW; p <= HIGH; p++) {
      const y = padT + (HIGH - p) * rowH
      if ([60, 64, 67].includes(p % 12)) {
        ctx.fillStyle = 'rgba(126,224,199,0.06)'
        ctx.fillRect(padL, y, innerW, rowH)
      }
      ctx.fillStyle = '#6f778c'
      ctx.fillText(String(p), 6, y + rowH * 0.72)
    }

    for (const n of notes) {
      const x0 = padL + (n.startQ / totalQ) * innerW
      const x1 = padL + ((n.startQ + n.durationQ) / totalQ) * innerW
      const y = padT + (HIGH - n.pitch) * rowH
      const rw = Math.max(2, x1 - x0)
      ctx.fillStyle = 'rgba(201,166,255,0.85)'
      ctx.fillRect(x0 + 0.5, y + 1, rw - 1, rowH - 2)
    }

    const ph = (playheadSec / (totalQ * spq)) * innerW
    ctx.fillStyle = 'rgba(126,224,199,0.95)'
    ctx.fillRect(padL + ph, padT, 2, innerH)
  }, [notes, bars, playheadSec, bpm, layout, totalQ, spq])

  return (
    <canvas
      ref={ref}
      aria-label="简易谱面（钢琴卷帘）"
      style={{ width: '100%', maxWidth: 960, borderRadius: 10, border: '1px solid #262a38' }}
    />
  )
}
