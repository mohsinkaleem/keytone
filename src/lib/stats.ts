import type { TypingState } from './typing'

export interface CharCounts {
  correct: number
  incorrect: number
  extra: number
  missed: number
}

export interface Series {
  wpm: number[]
  raw: number[]
  errors: number[]
}

/** Characters that count toward WPM: correct words plus the spaces after them. */
export function correctChars(s: TypingState): number {
  let n = 0
  for (let i = 0; i <= s.cur && i < s.words.length; i++) {
    const w = s.words[i]
    const t = s.typed[i] ?? ''
    if (i < s.cur) {
      if (t === w) n += w.length + 1
    } else if (t.length > 0 && w.startsWith(t)) {
      n += t.length
    }
  }
  return n
}

export function charCounts(s: TypingState): CharCounts {
  const c: CharCounts = { correct: 0, incorrect: 0, extra: 0, missed: 0 }
  for (let i = 0; i <= s.cur && i < s.words.length; i++) {
    const w = s.words[i]
    const t = s.typed[i] ?? ''
    for (let j = 0; j < Math.max(w.length, t.length); j++) {
      if (j >= t.length) {
        if (i < s.cur) c.missed++
      } else if (j >= w.length) c.extra++
      else if (t[j] === w[j]) c.correct++
      else c.incorrect++
    }
  }
  return c
}

export const wpmFrom = (chars: number, ms: number) => (ms <= 0 ? 0 : chars / 5 / (ms / 60000))

export function accuracy(s: TypingState): number {
  if (s.keys.length === 0) return 100
  return (s.keys.filter((k) => k.correct).length / s.keys.length) * 100
}

export function series(s: TypingState, totalMs: number): Series {
  const secs = Math.max(1, Math.ceil(totalMs / 1000))
  const out: Series = { wpm: [], raw: [], errors: [] }
  let cumCorrect = 0
  let k = 0
  for (let sec = 1; sec <= secs; sec++) {
    const end = Math.min(sec * 1000, totalMs)
    let inSec = 0
    let errs = 0
    while (k < s.keys.length && s.keys[k].t < end) {
      inSec++
      if (s.keys[k].correct) cumCorrect++
      else errs++
      k++
    }
    const secLen = end - (sec - 1) * 1000 || 1000
    out.raw.push(Math.round(wpmFrom(inSec, secLen)))
    out.wpm.push(Math.round(wpmFrom(cumCorrect, end)))
    out.errors.push(errs)
  }
  return out
}

/** 100 = perfectly even pace, based on the coefficient of variation of raw speed. */
export function consistency(raw: number[]): number {
  if (raw.length < 2) return 100
  const mean = raw.reduce((a, b) => a + b, 0) / raw.length
  if (mean === 0) return 0
  const sd = Math.sqrt(raw.reduce((a, b) => a + (b - mean) ** 2, 0) / raw.length)
  return Math.max(0, Math.min(100, 100 * (1 - sd / mean)))
}
