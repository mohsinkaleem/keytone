import type { MoodId } from '../audio/harmony'
import type { InstrumentId } from '../audio/instruments'
import type { CharCounts, Series } from './stats'
import type { Mode } from './typing'

export interface TestResult {
  id: string
  date: number
  mode: Mode
  amount: number
  wpm: number
  raw: number
  acc: number
  consistency: number
  seconds: number
  chars: CharCounts
  mood: MoodId
  instrument: InstrumentId
  punctuation: boolean
  numbers: boolean
  quoteSource?: string
  /** only kept for the latest result, not persisted */
  series?: Series
}

export interface Settings {
  mode: Mode
  timeAmount: number
  wordAmount: number
  punctuation: boolean
  numbers: boolean
  mood: MoodId
  instrument: InstrumentId
  volume: number
  reverb: number
  pad: boolean
  errorSound: boolean
  particles: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  mode: 'time',
  timeAmount: 30,
  wordAmount: 25,
  punctuation: false,
  numbers: false,
  mood: 'dreamy',
  instrument: 'piano',
  volume: 0.7,
  reverb: 0.35,
  pad: false,
  errorSound: true,
  particles: true,
}

const SETTINGS_KEY = 'keytone.settings.v2'
const HISTORY_KEY = 'keytone.history.v2'
const MAX_HISTORY = 500

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage full or blocked — not fatal */
  }
}

export const loadSettings = (): Settings => ({ ...DEFAULT_SETTINGS, ...read<Partial<Settings>>(SETTINGS_KEY, {}) })
export const saveSettings = (s: Settings) => write(SETTINGS_KEY, s)

export const loadHistory = (): TestResult[] => read<TestResult[]>(HISTORY_KEY, [])

export function addResult(r: TestResult): TestResult[] {
  const slim = { ...r }
  delete slim.series
  const next = [slim, ...loadHistory()].slice(0, MAX_HISTORY)
  write(HISTORY_KEY, next)
  return next
}

export function clearHistory() {
  write(HISTORY_KEY, [])
}
