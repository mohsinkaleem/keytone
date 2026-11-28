import { useEffect, useState } from 'react'
import { audio } from '../audio/engine'
import type { TestConfig, TypingState } from '../lib/typing'

export function LiveStats({ state, cfg, elapsed, wpm }: { state: TypingState; cfg: TestConfig; elapsed: number; wpm: number }) {
  const [chord, setChord] = useState(audio.chord.name)
  useEffect(() => audio.subscribe((ev, c) => ev.kind === 'bass' && setChord(c.name)), [])
  useEffect(() => setChord(audio.moodInfo.chords[0].name), [state.words])

  const running = state.status === 'running'
  let progress: string
  if (cfg.mode === 'time') progress = String(Math.max(0, Math.ceil(cfg.amount - elapsed / 1000)))
  else progress = `${state.cur}/${state.words.length}`

  return (
    <div className="flex h-12 items-end justify-between px-1 font-mono">
      <div className={`flex items-baseline gap-5 transition-opacity duration-300 ${running ? 'opacity-100' : 'opacity-0'}`}>
        <span className="accent text-3xl font-bold">{progress}</span>
        <span className="text-xl text-white/60">
          {Math.round(wpm)} <span className="text-sm text-white/35">wpm</span>
        </span>
      </div>
      <div className="flex items-baseline gap-2 text-white/50">
        <span className="text-xs uppercase tracking-widest text-white/30">chord</span>
        <span key={chord} className="accent fade-in text-2xl font-bold">
          {chord}
        </span>
      </div>
    </div>
  )
}
