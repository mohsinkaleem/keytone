import { useMemo } from 'react'
import { getMood } from '../audio/harmony'
import { clearHistory, type TestResult } from '../lib/storage'
import { LineChart } from './LineChart'
import { modeLabel } from './Results'

const BEST_SLOTS: { mode: TestResult['mode']; amount?: number }[] = [
  { mode: 'time', amount: 15 },
  { mode: 'time', amount: 30 },
  { mode: 'time', amount: 60 },
  { mode: 'time', amount: 120 },
  { mode: 'words', amount: 10 },
  { mode: 'words', amount: 25 },
  { mode: 'words', amount: 50 },
  { mode: 'words', amount: 100 },
  { mode: 'quote' },
]

function Card({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-2xl p-4">
      <div className="text-xs uppercase tracking-widest text-white/40">{label}</div>
      <div className="accent mt-1 font-mono text-3xl font-bold">{value}</div>
    </div>
  )
}

const fmtTime = (s: number) => {
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return h ? `${h}h ${m}m` : `${m}m ${Math.round(s % 60)}s`
}

export function History({ history, onCleared }: { history: TestResult[]; onCleared: () => void }) {
  const stats = useMemo(() => {
    const last10 = history.slice(0, 10)
    const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)
    return {
      count: history.length,
      time: history.reduce((a, h) => a + h.seconds, 0),
      best: history.reduce((m, h) => Math.max(m, h.wpm), 0),
      avg10: avg(last10.map((h) => h.wpm)),
      acc10: avg(last10.map((h) => h.acc)),
    }
  }, [history])

  const chronological = useMemo(() => history.slice(0, 60).reverse(), [history])

  if (history.length === 0) {
    return (
      <div className="fade-in flex flex-col items-center gap-3 py-20 text-center text-white/50">
        <div className="text-5xl">🎼</div>
        <div>No tests yet. Finish a test and your progress will show up here.</div>
      </div>
    )
  }

  return (
    <div className="fade-in mx-auto w-full max-w-5xl space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <Card label="tests" value={String(stats.count)} />
        <Card label="time typing" value={fmtTime(stats.time)} />
        <Card label="best wpm" value={String(Math.round(stats.best))} />
        <Card label="avg wpm (10)" value={String(Math.round(stats.avg10))} />
        <Card label="avg acc (10)" value={`${Math.round(stats.acc10)}%`} />
      </div>

      <div className="glass rounded-2xl p-4">
        <div className="mb-2 text-sm text-white/50">Progress · last {chronological.length} tests</div>
        <LineChart
          series={[
            { values: chronological.map((h) => Math.round(h.wpm)), color: 'hsl(var(--hue) 95% 70%)', label: 'wpm', fill: true },
            { values: chronological.map((h) => Math.round(h.acc)), color: 'hsl(calc(var(--hue) + 80) 80% 65%)', label: 'accuracy %', dashed: true },
          ]}
          xLabels={chronological.map((_, i) => String(i + 1))}
        />
      </div>

      <div>
        <div className="mb-2 text-sm text-white/50">Personal bests</div>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
          {BEST_SLOTS.map((slot) => {
            const runs = history.filter((h) => h.mode === slot.mode && (slot.amount === undefined || h.amount === slot.amount))
            const best = runs.reduce<TestResult | null>((b, h) => (!b || h.wpm > b.wpm ? h : b), null)
            return (
              <div key={`${slot.mode}${slot.amount ?? ''}`} className="glass rounded-xl p-3 text-center">
                <div className="text-xs text-white/40">{slot.amount ? modeLabel({ mode: slot.mode, amount: slot.amount }) : 'quote'}</div>
                <div className={`font-mono text-2xl font-bold ${best ? 'accent' : 'text-white/20'}`}>{best ? Math.round(best.wpm) : '–'}</div>
                <div className="font-mono text-xs text-white/40">{best ? `${Math.round(best.acc)}%` : ''}</div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="glass overflow-x-auto rounded-2xl">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-wider text-white/40">
            <tr>
              <th className="px-4 py-3">wpm</th>
              <th className="px-4 py-3">raw</th>
              <th className="px-4 py-3">acc</th>
              <th className="px-4 py-3">consistency</th>
              <th className="px-4 py-3">test</th>
              <th className="px-4 py-3">mood</th>
              <th className="px-4 py-3">date</th>
            </tr>
          </thead>
          <tbody className="font-mono">
            {history.slice(0, 50).map((h) => (
              <tr key={h.id} className="border-t border-white/5 hover:bg-white/5">
                <td className="accent px-4 py-2 font-bold">{Math.round(h.wpm)}</td>
                <td className="px-4 py-2 text-white/60">{Math.round(h.raw)}</td>
                <td className="px-4 py-2 text-white/60">{Math.round(h.acc)}%</td>
                <td className="px-4 py-2 text-white/60">{Math.round(h.consistency)}%</td>
                <td className="px-4 py-2 text-white/60">{modeLabel(h)}</td>
                <td className="px-4 py-2 text-white/60">{getMood(h.mood).label}</td>
                <td className="px-4 py-2 text-white/40">{new Date(h.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="text-center">
        <button
          onClick={() => {
            if (confirm('Delete all saved test history? This cannot be undone.')) {
              clearHistory()
              onCleared()
            }
          }}
          className="text-xs text-white/30 hover:text-rose-400"
        >
          clear history
        </button>
      </div>
    </div>
  )
}
