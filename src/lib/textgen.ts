import { WORDS } from '../data/words'
import { QUOTES, type Quote } from '../data/quotes'

export interface TextOptions {
  punctuation: boolean
  numbers: boolean
}

const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)]

export function randomWords(count: number, opts: TextOptions, prev?: string): string[] {
  const out: string[] = []
  let sentenceStart = true
  let last = prev ?? ''
  for (let i = 0; i < count; i++) {
    let w = pick(WORDS)
    while (w === last) w = pick(WORDS)
    last = w
    if (opts.numbers && Math.random() < 0.1) {
      w = String(Math.floor(Math.random() * (Math.random() < 0.5 ? 100 : 10000)))
    }
    if (opts.punctuation) {
      if (sentenceStart && /^[a-z]/.test(w)) w = w[0].toUpperCase() + w.slice(1)
      sentenceStart = false
      const r = Math.random()
      if (r < 0.1) {
        w += pick(['.', '.', '.', '?', '!'])
        sentenceStart = true
      } else if (r < 0.2) w += ','
      else if (r < 0.23) w += pick([';', ':'])
      else if (r < 0.26) w = `"${w}"`
      else if (r < 0.28) w = `(${w})`
      else if (r < 0.3 && i > 0 && i < count - 1) w = '-'
    }
    out.push(w)
  }
  if (opts.punctuation && out.length && !/[.?!]$/.test(out[out.length - 1])) {
    out[out.length - 1] = out[out.length - 1].replace(/[,;:]$/, '') + '.'
  }
  return out
}

export function randomQuote(exclude?: string): Quote {
  let q = pick(QUOTES)
  while (QUOTES.length > 1 && q.text === exclude) q = pick(QUOTES)
  return q
}
