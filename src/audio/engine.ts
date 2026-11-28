import { bassNote, getMood, melodyPool, midiToFreq, nextMelodyNote, padVoicing, type Chord, type Mood, type MoodId } from './harmony'
import { getInstrument, type InstrumentId } from './instruments'

export type SoundEvent =
  | { kind: 'note'; midi: number; vel: number; chord: number }
  | { kind: 'bass'; midi: number; vel: number; chord: number }
  | { kind: 'error'; midi: number; vel: number; chord: number }

export interface RecordedEvent {
  t: number
  ev: SoundEvent
}

type Listener = (ev: SoundEvent, chord: Chord) => void

/**
 * Owns the AudioContext, the master chain (reverb → compressor → analyser),
 * the harmonic state (current chord + melody position) and the optional pad.
 */
class AudioEngine {
  private ctx: AudioContext | null = null
  private master!: GainNode
  private dry!: GainNode
  private wet!: GainNode
  private padBus!: GainNode
  analyser: AnalyserNode | null = null

  private mood: Mood = getMood('bright')
  private instrumentId: InstrumentId = 'piano'
  private chordIndex = 0
  private lastMidi = 72
  private lastNoteAt = 0
  private volume = 0.7
  private reverbAmount = 0.35
  errorSoundOn = true
  padOn = false
  private padVoices: { stop: (at: number) => void } | null = null

  private listeners = new Set<Listener>()
  private recording: RecordedEvent[] = []
  private recordStart = 0
  private replayTimer: number | null = null
  private replayBus: GainNode | null = null

  /** Create / resume the context. Must be called from a user gesture. */
  ensure(): AudioContext {
    if (!this.ctx) {
      const ctx = new AudioContext({ latencyHint: 'interactive' })
      this.ctx = ctx
      const comp = ctx.createDynamicsCompressor()
      comp.threshold.value = -14
      comp.ratio.value = 4
      comp.attack.value = 0.003
      comp.release.value = 0.2
      this.master = ctx.createGain()
      this.master.gain.value = this.volume
      this.analyser = ctx.createAnalyser()
      this.analyser.fftSize = 512
      this.analyser.smoothingTimeConstant = 0.82
      comp.connect(this.master).connect(this.analyser).connect(ctx.destination)

      this.dry = ctx.createGain()
      this.dry.connect(comp)
      const reverb = ctx.createConvolver()
      reverb.buffer = this.impulse(ctx, 2.8, 2.6)
      this.wet = ctx.createGain()
      this.wet.gain.value = this.reverbAmount
      reverb.connect(this.wet).connect(comp)
      this.dry.connect(reverb)

      this.padBus = ctx.createGain()
      this.padBus.gain.value = 1
      const padLp = ctx.createBiquadFilter()
      padLp.type = 'lowpass'
      padLp.frequency.value = 900
      this.padBus.connect(padLp)
      padLp.connect(comp)
      padLp.connect(reverb)
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
    return this.ctx
  }

  private impulse(ctx: AudioContext, seconds: number, decay: number) {
    const len = Math.floor(ctx.sampleRate * seconds)
    const buf = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c)
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay)
    }
    return buf
  }

  // ---------- settings ----------
  setMood(id: MoodId) {
    this.mood = getMood(id)
    this.chordIndex = 0
    if (this.padVoices) this.startPad()
  }
  setInstrument(id: InstrumentId) {
    this.instrumentId = id
  }
  setVolume(v: number) {
    this.volume = v
    if (this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05)
  }
  setReverb(v: number) {
    this.reverbAmount = v
    if (this.ctx) this.wet.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05)
  }
  setPad(on: boolean) {
    this.padOn = on
    if (!on) this.stopPad()
  }

  get chord(): Chord {
    return this.mood.chords[this.chordIndex]
  }
  get moodInfo(): Mood {
    return this.mood
  }

  subscribe(fn: Listener) {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }

  // ---------- session lifecycle ----------
  /** Reset harmony to the first chord and start recording a fresh take. */
  beginSession() {
    this.ensure()
    this.stopReplay()
    this.chordIndex = 0
    this.lastMidi = 72
    this.recording = []
    this.recordStart = performance.now()
    if (this.padOn) this.startPad()
  }

  endSession() {
    this.stopPad()
  }

  /** Called when nothing is being typed (restart / idle) so the pad does not linger. */
  reset() {
    this.chordIndex = 0
    this.lastMidi = 72
    this.stopPad()
    this.emitChord()
  }

  // ---------- keystroke sounds ----------
  playChar(char: string, wordStart: boolean) {
    const pool = melodyPool(this.mood, this.chord)
    const midi = nextMelodyNote(pool, this.lastMidi, char)
    this.lastMidi = midi
    const now = performance.now()
    const dt = now - this.lastNoteAt
    this.lastNoteAt = now
    // fast typing gets lighter so it doesn't turn to mush; word starts are accented
    let vel = dt < 70 ? 0.6 : dt < 140 ? 0.75 : 0.9
    if (wordStart) vel = Math.min(1, vel + 0.15)
    this.fire({ kind: 'note', midi, vel, chord: this.chordIndex })
  }

  playSpace() {
    this.chordIndex = (this.chordIndex + 1) % this.mood.chords.length
    const midi = bassNote(this.mood, this.chord)
    this.fire({ kind: 'bass', midi, vel: 0.85, chord: this.chordIndex })
    if (this.padVoices) this.startPad()
  }

  playError() {
    this.fire({ kind: 'error', midi: this.lastMidi + 1, vel: 0.5, chord: this.chordIndex })
  }

  /** A rising arpeggio over the current chord to celebrate a finished test. */
  playFinale() {
    const ctx = this.ensure()
    const pool = melodyPool(this.mood, this.chord)
    const root = bassNote(this.mood, this.chord)
    const t0 = ctx.currentTime + 0.05
    this.voice('bass', root, 0.9, t0)
    this.voice('bass', root + 12, 0.6, t0)
    pool.slice(0, 9).forEach((m, i) => this.voice('note', m, 0.8, t0 + i * 0.075))
  }

  private fire(ev: SoundEvent) {
    const ctx = this.ensure()
    if (ev.kind === 'error' && !this.errorSoundOn) {
      this.emit(ev)
      return
    }
    this.voice(ev.kind, ev.midi, ev.vel, ctx.currentTime)
    if (this.recording.length < 5000) this.recording.push({ t: performance.now() - this.recordStart, ev })
    this.emit(ev)
  }

  private emit(ev: SoundEvent) {
    const chord = this.mood.chords[ev.chord] ?? this.chord
    this.listeners.forEach((l) => l(ev, chord))
  }

  private emitChord() {
    this.listeners.forEach((l) => l({ kind: 'bass', midi: 0, vel: 0, chord: this.chordIndex }, this.chord))
  }

  private voice(kind: SoundEvent['kind'], midi: number, vel: number, when: number, dest: AudioNode = this.dry) {
    const ctx = this.ctx!
    if (kind === 'error') {
      this.blip(ctx, midiToFreq(midi), when, vel, dest)
      return
    }
    const inst = getInstrument(this.instrumentId)
    if (kind === 'bass') {
      // bass uses a soft sine underneath plus the instrument an octave up
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, when)
      g.gain.exponentialRampToValueAtTime(0.35 * vel, when + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, when + 1.4)
      g.connect(dest)
      const o = ctx.createOscillator()
      o.type = 'sine'
      o.frequency.value = midiToFreq(midi)
      o.connect(g)
      o.start(when)
      o.stop(when + 1.5)
      o.onended = () => {
        o.disconnect()
        g.disconnect()
      }
      inst.play(ctx, dest, midiToFreq(midi + 12), when, vel * 0.55)
      return
    }
    inst.play(ctx, dest, midiToFreq(midi), when, vel)
  }

  /** Soft dissonant blip: a muffled minor second with a slight pitch sag. */
  private blip(ctx: AudioContext, f: number, t: number, vel: number, dest: AudioNode) {
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 1400
    lp.connect(dest)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.22 * vel, t + 0.005)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18)
    g.connect(lp)
    for (const [ratio, type] of [
      [1, 'triangle'],
      [1.06, 'sine'],
    ] as const) {
      const o = ctx.createOscillator()
      o.type = type
      o.frequency.setValueAtTime(f * ratio, t)
      o.frequency.exponentialRampToValueAtTime(f * ratio * 0.94, t + 0.18)
      o.connect(g)
      o.start(t)
      o.stop(t + 0.22)
      o.onended = () => o.disconnect()
    }
    setTimeout(() => {
      g.disconnect()
      lp.disconnect()
    }, 600)
  }

  // ---------- pad ----------
  private startPad() {
    const ctx = this.ensure()
    const now = ctx.currentTime
    this.padVoices?.stop(now)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, now)
    g.gain.exponentialRampToValueAtTime(0.05, now + 0.9)
    g.connect(this.padBus)
    const oscs: OscillatorNode[] = []
    for (const m of padVoicing(this.mood, this.chord)) {
      for (const detune of [-7, 7]) {
        const o = ctx.createOscillator()
        o.type = 'sawtooth'
        o.frequency.value = midiToFreq(m)
        o.detune.value = detune
        o.connect(g)
        o.start(now)
        oscs.push(o)
      }
    }
    this.padVoices = {
      stop: (at: number) => {
        g.gain.cancelScheduledValues(at)
        g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), at)
        g.gain.exponentialRampToValueAtTime(0.0001, at + 1.2)
        oscs.forEach((o) => o.stop(at + 1.3))
        setTimeout(() => g.disconnect(), 1500)
      },
    }
  }

  private stopPad() {
    if (this.padVoices && this.ctx) this.padVoices.stop(this.ctx.currentTime)
    this.padVoices = null
  }

  // ---------- replay ----------
  get take(): RecordedEvent[] {
    return this.recording
  }

  /** Play back a recorded take. Returns its duration in ms. */
  replay(take: RecordedEvent[], onDone?: () => void): number {
    const ctx = this.ensure()
    this.stopReplay()
    if (take.length === 0) return 0
    const t0 = ctx.currentTime + 0.1
    const startChord = this.chordIndex
    // replay goes through its own bus so it can be cut off mid-way
    const bus = ctx.createGain()
    bus.connect(this.dry)
    this.replayBus = bus
    for (const { t, ev } of take) {
      if (ev.kind === 'error' && !this.errorSoundOn) continue
      this.voice(ev.kind, ev.midi, ev.vel, t0 + t / 1000, bus)
    }
    // fire visual events in sync with the audio
    const startedAt = performance.now()
    let i = 0
    const tick = () => {
      const el = performance.now() - startedAt - 100
      while (i < take.length && take[i].t <= el) {
        this.emit(take[i].ev)
        i++
      }
      if (i < take.length) this.replayTimer = requestAnimationFrame(tick)
      else {
        this.replayTimer = null
        this.chordIndex = startChord
        onDone?.()
      }
    }
    this.replayTimer = requestAnimationFrame(tick)
    return take[take.length - 1].t + 1500
  }

  stopReplay() {
    if (this.replayTimer !== null) cancelAnimationFrame(this.replayTimer)
    this.replayTimer = null
    const bus = this.replayBus
    if (bus && this.ctx) {
      bus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05)
      setTimeout(() => bus.disconnect(), 400)
    }
    this.replayBus = null
  }

  /** Quick sample so users hear an instrument/mood when they pick it. */
  preview() {
    const ctx = this.ensure()
    const pool = melodyPool(this.mood, this.chord)
    const mid = Math.floor(pool.length / 2) - 2
    const t0 = ctx.currentTime + 0.02
    this.voice('bass', bassNote(this.mood, this.chord), 0.7, t0)
    ;[0, 1, 2, 3].forEach((k, i) => this.voice('note', pool[Math.max(0, mid + k)], 0.75, t0 + i * 0.11))
  }
}

export const audio = new AudioEngine()
