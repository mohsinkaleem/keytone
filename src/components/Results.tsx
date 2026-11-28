import { useMemo, useState } from 'react'
import { audio } from '../audio/engine'
import { getMood } from '../audio/harmony'
import { getInstrument } from '../audio/instruments'
import type { TestResult } from '../lib/storage'
import { LineChart } from './LineChart'

export const modeLabel = (r: Pick<TestResult, 'mode' | 'amount'>) =>
  r.mode === 'time' ? `time ${r.amount}s` : r.mode === 'words' ? `words ${r.amount}` : 'quote'

function Stat({ label, value, sub, big }: { label: string; value: string; sub?: string; big?: boolean }) {
  return (
    <div className="flex flex-col">
      <span className="text-xs uppercase tracking-widest text-white/40">{label}</span>
      <span className={`font-mono font-bold ${big ? 'gradient-text text-6xl sm:text-7xl' : 'accent text-3xl'}`}>{value}</span>
      {sub && <span className="font-mono text-xs text-white/40">{sub}</span>}
    </div>
  )
}

export function Results({
  result,
  history,
  onNext,
  onRestart,
}: {
  result: TestResult
  history: TestResult[]
  onNext: () => void
  onRestart: () => void
}) {
  // capture the take now; a new test would otherwise replace it
  const take = useMemo(() => audio.take, [])
  const [playing, setPlaying] = useState(false)

  const { isPb, prevBest } = useMemo(() => {
    const same = history.filter(
      (h) => h.id !== result.id && h.mode === result.mode && (h.mode === 'quote' || h.amount === result.amount),
    )
    const prev = same.reduce((m, h) => Math.max(m, h.wpm), 0)
    return { isPb: result.chars.correct > 0 && result.wpm > prev && same.length > 0, prevBest: prev }
  }, [history, result])

  const notes = take.filter((e) => e.ev.kind === 'note').length
  const chords = take.filter((e) => e.ev.kind === 'bass').length
  const mood = getMood(result.mood)
  const inst = getInstrument(result.instrument)
  const ser = result.series

  const replay = () => {
    if (playing) {
      audio.stopReplay()
      setPlaying(false)
      return
    }
    setPlaying(true)
    audio.replay(take, () => setPlaying(false))
  }

  return (
    <div className="fade-in mx-auto w-full max-w-4xl">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-[auto_1fr]">
        <div className="flex flex-row flex-wrap gap-8 md:flex-col md:gap-5">
          <div>
            <Stat label="wpm" value={String(Math.round(result.wpm))} big />
            {isPb && (
              <span className="accent-bg mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-bold text-black">
                ★ new personal best (+{Math.round(result.wpm - prevBest)})
              </span>
            )}
          </div>
          <Stat label="accuracy" value={`${Math.round(result.acc)}%`} />
        </div>
        <div className="glass rounded-2xl p-4">
          {ser && (
            <LineChart
              series={[
                { values: ser.wpm, color: 'hsl(var(--hue) 95% 70%)', label: 'wpm', fill: true },
                { values: ser.raw, color: 'rgb(255 255 255 / 0.35)', label: 'raw', dashed: true },
              ]}
              dots={{ values: ser.errors, color: '#ff5f7e', label: 'errors' }}
              xLabels={ser.wpm.map((_, i) => String(i + 1))}
            />
          )}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="test" value={modeLabel(result)} sub={[result.punctuation && 'punct', result.numbers && 'nums'].filter(Boolean).join(' · ') || result.quoteSource} />
        <Stat label="raw" value={String(Math.round(result.raw))} />
        <Stat
          label="characters"
          value={`${result.chars.correct}/${result.chars.incorrect}/${result.chars.extra}/${result.chars.missed}`}
          sub="correct / wrong / extra / missed"
        />
        <Stat label="consistency" value={`${Math.round(result.consistency)}%`} />
        <Stat label="time" value={`${Math.round(result.seconds)}s`} />
        <Stat label="music" value={`${notes} ♪`} sub={`${chords} chord changes`} />
      </div>

      <div className="glass mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl p-4 sm:flex-row">
        <div className="text-sm text-white/60">
          You performed a {inst.label.toLowerCase()} piece in <span className="accent font-semibold">{mood.label}</span>{' '}
          <span className="text-white/40">({mood.blurb})</span>
        </div>
        <button
          onClick={replay}
          disabled={take.length === 0}
          className="accent-bg rounded-full px-5 py-2 text-sm font-bold text-black transition hover:brightness-110 disabled:opacity-40"
        >
          {playing ? '■ Stop' : '▶ Replay your melody'}
        </button>
      </div>

      <div className="mt-8 flex items-center justify-center gap-3 text-sm">
        <button onClick={onNext} className="glass rounded-full px-5 py-2 hover:bg-white/10">
          Next test <kbd>tab</kbd>
        </button>
        <button onClick={onRestart} className="glass rounded-full px-5 py-2 hover:bg-white/10">
          Retry <kbd>esc</kbd>
        </button>
      </div>
    </div>
  )
}
