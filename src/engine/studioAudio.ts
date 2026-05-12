import type { MixerSettings, NoteEvent, PostSettings } from '../types'

function midiToFreq(m: number): number {
  return 440 * 2 ** ((m - 69) / 12)
}

function dbToLin(db: number): number {
  return 10 ** (db / 20)
}

function makeImpulseBuffer(ctx: AudioContext, seconds: number, decay: number): AudioBuffer {
  const rate = ctx.sampleRate
  const len = Math.floor(rate * seconds)
  const buf = ctx.createBuffer(2, len, rate)
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const d = buf.getChannelData(ch)
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay)
    }
  }
  return buf
}

export class StudioAudioEngine {
  private ctx: AudioContext | null = null

  private masterGain!: GainNode
  private dryGain!: GainNode
  private wetGain!: GainNode
  private convolver!: ConvolverNode
  private comp!: DynamicsCompressorNode
  private lowShelf!: BiquadFilterNode
  private midPeak!: BiquadFilterNode
  private highShelf!: BiquadFilterNode

  private melodyGain!: GainNode
  private melodyPan!: StereoPannerNode
  private drumGain!: GainNode
  private vocalGain!: GainNode
  private vocalPan!: StereoPannerNode
  private vocalSource: MediaStreamAudioSourceNode | null = null
  private streamDest!: MediaStreamAudioDestinationNode

  private scheduled: AudioScheduledSourceNode[] = []
  private playTimer: number | null = null
  private playStartCtx = 0
  private playStartWall = 0
  private totalDurSec = 0
  private recorder: MediaRecorder | null = null
  private recordChunks: BlobPart[] = []

  async ensure(): Promise<AudioContext> {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') await this.ctx.resume()
      return this.ctx
    }
    const ctx = new AudioContext({ sampleRate: 48000 })
    this.ctx = ctx

    this.masterGain = ctx.createGain()
    this.masterGain.gain.value = 0.85

    this.comp = ctx.createDynamicsCompressor()
    this.comp.threshold.value = -18
    this.comp.knee.value = 18
    this.comp.ratio.value = 3.2
    this.comp.attack.value = 0.006
    this.comp.release.value = 0.22

    this.lowShelf = ctx.createBiquadFilter()
    this.lowShelf.type = 'lowshelf'
    this.lowShelf.frequency.value = 180

    this.midPeak = ctx.createBiquadFilter()
    this.midPeak.type = 'peaking'
    this.midPeak.frequency.value = 1800
    this.midPeak.Q.value = 0.9

    this.highShelf = ctx.createBiquadFilter()
    this.highShelf.type = 'highshelf'
    this.highShelf.frequency.value = 6500

    this.convolver = ctx.createConvolver()
    this.convolver.buffer = makeImpulseBuffer(ctx, 1.6, 2.4)

    this.dryGain = ctx.createGain()
    this.wetGain = ctx.createGain()
    this.dryGain.gain.value = 1
    this.wetGain.gain.value = 0

    this.melodyGain = ctx.createGain()
    this.melodyPan = ctx.createStereoPanner()
    this.drumGain = ctx.createGain()
    this.vocalGain = ctx.createGain()
    this.vocalPan = ctx.createStereoPanner()

    this.streamDest = ctx.createMediaStreamDestination()

    this.melodyGain.connect(this.melodyPan)
    this.melodyPan.connect(this.masterGain)

    this.drumGain.connect(this.masterGain)

    this.vocalGain.connect(this.vocalPan)
    this.vocalPan.connect(this.masterGain)

    this.masterGain.connect(this.lowShelf)
    this.lowShelf.connect(this.midPeak)
    this.midPeak.connect(this.highShelf)
    this.highShelf.connect(this.comp)

    this.comp.connect(this.dryGain)
    this.comp.connect(this.convolver)
    this.convolver.connect(this.wetGain)

    const merge = ctx.createGain()
    this.dryGain.connect(merge)
    this.wetGain.connect(merge)

    merge.connect(ctx.destination)
    merge.connect(this.streamDest)

    return ctx
  }

  hasContext(): boolean {
    return this.ctx !== null
  }

  updateMixer(m: MixerSettings) {
    if (!this.ctx) return
    this.masterGain.gain.value = dbToLin(m.masterDb)
    this.melodyGain.gain.value = dbToLin(m.melodyDb)
    this.drumGain.gain.value = dbToLin(m.drumsDb)
    this.vocalGain.gain.value = dbToLin(m.vocalDb)
    this.melodyPan.pan.value = m.melodyPan
    this.vocalPan.pan.value = m.vocalPan
  }

  updatePost(p: PostSettings) {
    if (!this.ctx) return
    const lowDb = p.eqLow * 0.35
    const midDb = p.eqMid * 0.35
    const highDb = p.eqHigh * 0.35
    this.lowShelf.gain.value = lowDb
    this.midPeak.gain.value = midDb
    this.highShelf.gain.value = highDb

    const w = Math.max(0, Math.min(1, p.reverbSend / 100))
    this.wetGain.gain.value = w * 0.55
    this.dryGain.gain.value = 1 - w * 0.35

    const amt = Math.max(0, Math.min(1, p.compAmount / 100))
    this.comp.threshold.value = -22 + amt * 10
    this.comp.ratio.value = 2 + amt * 6
  }

  stopPlayback() {
    for (const s of this.scheduled) {
      try {
        s.stop(0)
        s.disconnect()
      } catch {
        /* ignore */
      }
    }
    this.scheduled = []
    if (this.playTimer !== null) {
      window.clearInterval(this.playTimer)
      this.playTimer = null
    }
  }

  getPlayheadSec(): number {
    if (!this.ctx || this.playTimer === null) return 0
    return Math.min(this.totalDurSec, this.ctx.currentTime - this.playStartCtx + this.playStartWall)
  }

  isPlaying(): boolean {
    return this.playTimer !== null
  }

  scheduleMelody(
    notes: NoteEvent[],
    bpm: number,
    options: { metronome: boolean; totalBars: number },
  ) {
    const ctx = this.ctx
    if (!ctx) return
    this.stopPlayback()
    const spq = 60 / bpm
    this.totalDurSec = options.totalBars * 4 * spq
    const start = ctx.currentTime + 0.08
    this.playStartCtx = start
    this.playStartWall = 0

    for (const n of notes) {
      const t0 = start + n.startQ * spq
      const dur = Math.max(0.05, n.durationQ * spq)
      const osc = ctx.createOscillator()
      osc.type = 'triangle'
      const g = ctx.createGain()
      g.gain.value = 0
      osc.connect(g)
      g.connect(this.melodyGain)
      osc.frequency.setValueAtTime(midiToFreq(n.pitch), t0)
      const vel = 0.08 + (n.velocity / 127) * 0.16
      g.gain.setValueAtTime(0.0001, t0)
      g.gain.exponentialRampToValueAtTime(vel, t0 + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
      osc.start(t0)
      osc.stop(t0 + dur + 0.02)
      this.scheduled.push(osc)
    }

    if (options.metronome) {
      const beats = Math.ceil(options.totalBars * 4)
      for (let i = 0; i < beats; i++) {
        const t = start + i * spq
        const click = ctx.createOscillator()
        click.type = 'square'
        const cg = ctx.createGain()
        cg.gain.value = 0
        click.connect(cg)
        cg.connect(this.drumGain)
        const accent = i % 4 === 0
        const f = accent ? 1900 : 1200
        click.frequency.setValueAtTime(f, t)
        const amp = accent ? 0.12 : 0.07
        cg.gain.setValueAtTime(0.0001, t)
        cg.gain.exponentialRampToValueAtTime(amp, t + 0.002)
        cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.05)
        click.start(t)
        click.stop(t + 0.06)
        this.scheduled.push(click)
      }
    }

    this.playTimer = window.setInterval(() => {
      if (!this.ctx) return
      if (this.getPlayheadSec() >= this.totalDurSec - 0.02) {
        this.stopPlayback()
      }
    }, 120)
  }

  async attachMic(): Promise<void> {
    const ctx = await this.ensure()
    if (this.vocalSource) {
      this.vocalSource.disconnect()
      this.vocalSource = null
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    })
    this.vocalSource = ctx.createMediaStreamSource(stream)
    this.vocalSource.connect(this.vocalGain)
  }

  detachMic() {
    if (this.vocalSource) {
      const stream = this.vocalSource.mediaStream
      stream.getTracks().forEach((t) => t.stop())
      this.vocalSource.disconnect()
      this.vocalSource = null
    }
  }

  async startRecorder(): Promise<void> {
    await this.ensure()
    const stream = this.streamDest.stream
    this.recordChunks = []
    const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : ''
    const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream)
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) this.recordChunks.push(e.data)
    }
    rec.start(120)
    this.recorder = rec
  }

  async stopRecorder(): Promise<Blob | null> {
    const rec = this.recorder
    if (!rec) return null
    await new Promise<void>((resolve) => {
      rec.addEventListener('stop', () => resolve(), { once: true })
      rec.stop()
    })
    this.recorder = null
    if (this.recordChunks.length === 0) return null
    return new Blob(this.recordChunks, { type: 'audio/webm' })
  }
}

export const studioEngine = new StudioAudioEngine()
