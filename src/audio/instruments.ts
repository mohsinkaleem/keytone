// Synthesized instruments built from raw Web Audio nodes (no samples to load).

export type InstrumentId = 'piano' | 'marimba' | 'bells' | 'kalimba' | 'pluck' | 'glass'

export interface Instrument {
  id: InstrumentId
  label: string
  emoji: string
  play: (ctx: AudioContext, out: AudioNode, freq: number, when: number, vel: number) => void
}

function env(g: GainNode, when: number, peak: number, attack: number, decay: number) {
  g.gain.setValueAtTime(0.0001, when)
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), when + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, when + attack + decay)
}

function osc(ctx: AudioContext, type: OscillatorType, freq: number, when: number, dur: number, dest: AudioNode) {
  const o = ctx.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(freq, when)
  o.connect(dest)
  o.start(when)
  o.stop(when + dur + 0.05)
  o.onended = () => o.disconnect()
  return o
}

function gainNode(ctx: AudioContext, dest: AudioNode) {
  const g = ctx.createGain()
  g.connect(dest)
  return g
}

/** Disconnect helper nodes once the voice is done so the graph stays small. */
function cleanup(nodes: AudioNode[], afterSec: number) {
  setTimeout(() => nodes.forEach((n) => n.disconnect()), afterSec * 1000 + 200)
}

const piano: Instrument = {
  id: 'piano',
  label: 'Piano',
  emoji: '🎹',
  play(ctx, out, f, t, v) {
    const dur = 1.6
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(Math.min(f * 8, 9000), t)
    lp.frequency.exponentialRampToValueAtTime(Math.max(f * 1.5, 300), t + dur)
    lp.connect(out)
    const g = gainNode(ctx, lp)
    env(g, t, 0.5 * v, 0.004, dur)
    osc(ctx, 'triangle', f, t, dur, g)
    const g2 = gainNode(ctx, lp)
    env(g2, t, 0.12 * v, 0.004, dur * 0.5)
    osc(ctx, 'sine', f * 2, t, dur, g2)
    const g3 = gainNode(ctx, lp)
    env(g3, t, 0.05 * v, 0.002, 0.25)
    osc(ctx, 'square', f * 3, t, 0.3, g3)
    cleanup([lp, g, g2, g3], dur)
  },
}

const marimba: Instrument = {
  id: 'marimba',
  label: 'Marimba',
  emoji: '🪵',
  play(ctx, out, f, t, v) {
    const g = gainNode(ctx, out)
    env(g, t, 0.6 * v, 0.003, 0.7)
    osc(ctx, 'sine', f, t, 0.75, g)
    const g2 = gainNode(ctx, out)
    env(g2, t, 0.18 * v, 0.002, 0.12)
    osc(ctx, 'sine', f * 3.93, t, 0.15, g2)
    const g3 = gainNode(ctx, out)
    env(g3, t, 0.08 * v, 0.001, 0.05)
    osc(ctx, 'sine', f * 9.2, t, 0.08, g3)
    cleanup([g, g2, g3], 0.8)
  },
}

const bells: Instrument = {
  id: 'bells',
  label: 'Bells',
  emoji: '🔔',
  play(ctx, out, f, t, v) {
    // classic FM bell: inharmonic modulator ratio, decaying index
    const dur = 2.6
    const carrierGain = gainNode(ctx, out)
    env(carrierGain, t, 0.32 * v, 0.002, dur)
    const carrier = osc(ctx, 'sine', f, t, dur, carrierGain)
    const modGain = ctx.createGain()
    modGain.gain.setValueAtTime(f * 2.2, t)
    modGain.gain.exponentialRampToValueAtTime(f * 0.05, t + dur)
    modGain.connect(carrier.frequency)
    osc(ctx, 'sine', f * 3.5, t, dur, modGain)
    const sh = gainNode(ctx, out)
    env(sh, t, 0.06 * v, 0.001, 0.4)
    osc(ctx, 'sine', f * 2, t, 0.45, sh)
    cleanup([carrierGain, modGain, sh], dur)
  },
}

const kalimba: Instrument = {
  id: 'kalimba',
  label: 'Kalimba',
  emoji: '🎐',
  play(ctx, out, f, t, v) {
    const g = gainNode(ctx, out)
    env(g, t, 0.55 * v, 0.002, 1.1)
    const o = osc(ctx, 'sine', f * 1.01, t, 1.15, g)
    o.frequency.exponentialRampToValueAtTime(f, t + 0.04)
    const g2 = gainNode(ctx, out)
    env(g2, t, 0.14 * v, 0.001, 0.18)
    osc(ctx, 'sine', f * 5.4, t, 0.2, g2)
    const g3 = gainNode(ctx, out)
    env(g3, t, 0.05 * v, 0.001, 0.4)
    osc(ctx, 'triangle', f * 2, t, 0.45, g3)
    cleanup([g, g2, g3], 1.2)
  },
}

const pluck: Instrument = {
  id: 'pluck',
  label: 'Synth Pluck',
  emoji: '🎛️',
  play(ctx, out, f, t, v) {
    const dur = 0.7
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.Q.value = 6
    lp.frequency.setValueAtTime(Math.min(f * 10, 12000), t)
    lp.frequency.exponentialRampToValueAtTime(Math.max(f * 0.9, 200), t + 0.35)
    lp.connect(out)
    const g = gainNode(ctx, lp)
    env(g, t, 0.28 * v, 0.003, dur)
    osc(ctx, 'sawtooth', f, t, dur, g)
    const o2 = osc(ctx, 'sawtooth', f, t, dur, g)
    o2.detune.value = 9
    cleanup([lp, g], dur)
  },
}

const glass: Instrument = {
  id: 'glass',
  label: 'Glass Keys',
  emoji: '💎',
  play(ctx, out, f, t, v) {
    const dur = 1.8
    const g = gainNode(ctx, out)
    env(g, t, 0.3 * v, 0.015, dur)
    osc(ctx, 'sine', f, t, dur, g)
    const g2 = gainNode(ctx, out)
    env(g2, t, 0.12 * v, 0.02, dur * 0.8)
    const o2 = osc(ctx, 'triangle', f * 2, t, dur, g2)
    o2.detune.value = 4
    const g3 = gainNode(ctx, out)
    env(g3, t, 0.05 * v, 0.01, dur * 0.6)
    osc(ctx, 'sine', f * 4, t, dur, g3)
    cleanup([g, g2, g3], dur)
  },
}

export const INSTRUMENTS: Instrument[] = [piano, marimba, kalimba, bells, pluck, glass]
export const getInstrument = (id: InstrumentId) => INSTRUMENTS.find((i) => i.id === id) ?? piano
