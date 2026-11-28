import { useCallback, useEffect, useRef, useState } from 'react'
import { audio } from '../audio/engine'
import { randomQuote, randomWords } from '../lib/textgen'
import { accuracy, charCounts, consistency, correctChars, series, wpmFrom } from '../lib/stats'
import { addResult, loadHistory, type Settings, type TestResult } from '../lib/storage'
import { applyKey, finish, initialState, type TestConfig, type TypingState } from '../lib/typing'

export function configFrom(s: Settings): TestConfig {
  return {
    mode: s.mode,
    amount: s.mode === 'time' ? s.timeAmount : s.wordAmount,
    punctuation: s.punctuation,
    numbers: s.numbers,
  }
}

function buildText(cfg: TestConfig, prevQuote?: string): TypingState {
  if (cfg.mode === 'quote') {
    const q = randomQuote(prevQuote)
    return initialState(q.text.split(' '), q)
  }
  const count = cfg.mode === 'words' ? cfg.amount : 100
  return initialState(randomWords(count, cfg))
}

export function useTypingSession(settings: Settings) {
  const cfg = configFrom(settings)
  const cfgKey = JSON.stringify(cfg)
  const cfgRef = useRef(cfg)
  cfgRef.current = cfg
  const settingsRef = useRef(settings)
  settingsRef.current = settings

  const [state, setStateRaw] = useState<TypingState>(() => buildText(cfg))
  const stateRef = useRef(state)
  const setState = useCallback((s: TypingState) => {
    stateRef.current = s
    setStateRaw(s)
  }, [])

  const [now, setNow] = useState(0)
  const [result, setResult] = useState<TestResult | null>(null)
  const [history, setHistory] = useState<TestResult[]>(() => loadHistory())

  const newTest = useCallback(() => {
    audio.stopReplay()
    audio.reset()
    setResult(null)
    setNow(0)
    setState(buildText(cfgRef.current, stateRef.current.quote?.text))
  }, [setState])

  const restart = useCallback(() => {
    audio.stopReplay()
    audio.reset()
    setResult(null)
    setNow(0)
    const s = stateRef.current
    setState(initialState(s.words, s.quote))
  }, [setState])

  // regenerate whenever the test configuration changes
  useEffect(() => {
    newTest()
  }, [cfgKey, newTest])

  const complete = useCallback(
    (final: TypingState) => {
      const c = cfgRef.current
      const st = settingsRef.current
      const ms = c.mode === 'time' ? c.amount * 1000 : Math.max(1, final.endedAt - final.startedAt)
      const ser = series(final, ms)
      const counts = charCounts(final)
      const res: TestResult = {
        id: `${Date.now()}`,
        date: Date.now(),
        mode: c.mode,
        amount: c.mode === 'quote' ? final.words.length : c.amount,
        wpm: wpmFrom(correctChars(final), ms),
        raw: wpmFrom(final.keys.length, ms),
        acc: accuracy(final),
        consistency: consistency(ser.raw),
        seconds: ms / 1000,
        chars: counts,
        mood: st.mood,
        instrument: st.instrument,
        punctuation: c.punctuation,
        numbers: c.numbers,
        quoteSource: final.quote?.source,
        series: ser,
      }
      audio.endSession()
      audio.playFinale()
      // ignore accidental tests (a couple of keystrokes)
      if (final.keys.length >= 5) setHistory(addResult(res))
      setResult(res)
    },
    [],
  )

  const handleKey = useCallback(
    (key: string, ctrl: boolean) => {
      const s = stateRef.current
      if (s.status === 'done') return
      const c = cfgRef.current
      const t = performance.now()
      const { next, outcome, finished } = applyKey(s, { key, ctrl }, c.mode !== 'time', t)
      if (outcome.type === 'none') return
      if (s.status === 'idle') audio.beginSession()

      if (outcome.type === 'char') {
        if (outcome.correct) audio.playChar(outcome.char, outcome.wordStart)
        else audio.playError()
      } else if (outcome.type === 'space') {
        if (outcome.correctWord) audio.playSpace()
        else {
          audio.playError()
          audio.playSpace()
        }
      }

      let ns = next
      // endless text for timed tests
      if (c.mode === 'time' && ns.cur > ns.words.length - 40) {
        ns = { ...ns, words: [...ns.words, ...randomWords(60, c, ns.words[ns.words.length - 1])] }
      }
      setState(ns)
      if (finished) complete(ns)
    },
    [complete, setState],
  )

  // clock for timed tests + live stats
  useEffect(() => {
    if (state.status !== 'running') return
    const id = window.setInterval(() => {
      const s = stateRef.current
      const t = performance.now()
      setNow(t)
      const c = cfgRef.current
      if (c.mode === 'time' && s.status === 'running' && t - s.startedAt >= c.amount * 1000) {
        const done = finish(s, s.startedAt + c.amount * 1000)
        setState(done)
        complete(done)
      }
    }, 100)
    return () => window.clearInterval(id)
  }, [state.status, complete, setState])

  const elapsed = state.status === 'running' ? Math.max(0, now - state.startedAt) : 0
  const liveWpm = state.status === 'running' && elapsed > 1000 ? wpmFrom(correctChars(state), elapsed) : 0

  return {
    state,
    cfg,
    elapsed,
    liveWpm,
    result,
    history,
    setHistory,
    newTest,
    restart,
    handleKey,
  }
}
