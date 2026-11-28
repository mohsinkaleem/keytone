// Pure typing model (word based, like most modern typing tests):
// each word has its own input buffer, space moves to the next word, and
// backspace can step back into a previous word only if it was typed wrong.
import type { Quote } from '../data/quotes'

export type Mode = 'time' | 'words' | 'quote'

export interface TestConfig {
  mode: Mode
  /** seconds for "time", word count for "words"; ignored for "quote" */
  amount: number
  punctuation: boolean
  numbers: boolean
}

export interface Keystroke {
  t: number
  correct: boolean
}

export type Status = 'idle' | 'running' | 'done'

export interface TypingState {
  words: string[]
  typed: string[]
  cur: number
  status: Status
  startedAt: number
  endedAt: number
  keys: Keystroke[]
  quote?: Quote
}

export type Outcome =
  | { type: 'none' }
  | { type: 'char'; correct: boolean; char: string; wordStart: boolean }
  | { type: 'space'; correctWord: boolean }
  | { type: 'back' }

const MAX_EXTRA = 12

export function initialState(words: string[], quote?: Quote): TypingState {
  return { words, typed: [''], cur: 0, status: 'idle', startedAt: 0, endedAt: 0, keys: [], quote }
}

export interface KeyInput {
  key: string
  ctrl: boolean
}

export function applyKey(
  s: TypingState,
  input: KeyInput,
  finiteText: boolean,
  now: number,
): { next: TypingState; outcome: Outcome; finished: boolean } {
  const none = { next: s, outcome: { type: 'none' } as Outcome, finished: false }
  if (s.status === 'done') return none
  const word = s.words[s.cur] ?? ''
  const typedW = s.typed[s.cur] ?? ''

  if (input.key === 'Backspace') {
    const typed = s.typed.slice()
    let cur = s.cur
    if (typedW.length > 0) {
      typed[cur] = input.ctrl ? '' : typedW.slice(0, -1)
    } else if (cur > 0 && s.typed[cur - 1] !== s.words[cur - 1]) {
      typed.pop()
      cur -= 1
      if (input.ctrl) typed[cur] = ''
    } else return none
    return { next: { ...s, typed, cur }, outcome: { type: 'back' }, finished: false }
  }

  if (input.key.length !== 1) return none

  const startedAt = s.status === 'idle' ? now : s.startedAt
  const t = now - startedAt
  const status: Status = 'running'

  if (input.key === ' ') {
    if (typedW.length === 0) return none
    const correctWord = typedW === word
    const keys = [...s.keys, { t, correct: correctWord }]
    if (finiteText && s.cur === s.words.length - 1) {
      return {
        next: { ...s, keys, status: 'done', startedAt, endedAt: now },
        outcome: { type: 'space', correctWord },
        finished: true,
      }
    }
    return {
      next: { ...s, keys, status, startedAt, cur: s.cur + 1, typed: [...s.typed, ''] },
      outcome: { type: 'space', correctWord },
      finished: false,
    }
  }

  if (typedW.length >= word.length + MAX_EXTRA) return none
  const correct = word[typedW.length] === input.key
  const typed = s.typed.slice()
  typed[s.cur] = typedW + input.key
  const keys = [...s.keys, { t, correct }]
  const finished = finiteText && s.cur === s.words.length - 1 && typed[s.cur] === word
  return {
    next: { ...s, typed, keys, status: finished ? 'done' : status, startedAt, endedAt: finished ? now : 0 },
    outcome: { type: 'char', correct, char: input.key, wordStart: typedW.length === 0 },
    finished,
  }
}

/** Mark a running test as finished (used when the timer runs out). */
export function finish(s: TypingState, now: number): TypingState {
  return { ...s, status: 'done', endedAt: now }
}
