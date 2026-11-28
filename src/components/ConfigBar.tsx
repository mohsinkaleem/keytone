import { MOODS } from '../audio/harmony'
import { INSTRUMENTS } from '../audio/instruments'
import { audio } from '../audio/engine'
import type { Settings } from '../lib/storage'
import type { Mode } from '../lib/typing'

type Update = <K extends keyof Settings>(key: K, value: Settings[K]) => void

const TIMES = [15, 30, 60, 120]
const WORDS = [10, 25, 50, 100]

const Sep = () => <span className="mx-1 h-5 w-px bg-white/10" />

export function ConfigBar({ settings, update, hidden }: { settings: Settings; update: Update; hidden: boolean }) {
  const mode = settings.mode
  const amounts = mode === 'time' ? TIMES : mode === 'words' ? WORDS : []
  const current = mode === 'time' ? settings.timeAmount : settings.wordAmount

  const blurAfter = (e: React.MouseEvent<HTMLButtonElement>) => e.currentTarget.blur()

  return (
    <div
      className={`flex flex-col items-center gap-3 transition-all duration-300 ${hidden ? 'pointer-events-none -translate-y-1 opacity-0' : 'opacity-100'}`}
    >
      <div className="glass flex flex-wrap items-center justify-center gap-1 rounded-2xl px-3 py-1.5 text-sm">
        <button
          onMouseUp={blurAfter}
          className={`chip ${settings.punctuation ? 'on' : ''}`}
          disabled={mode === 'quote'}
          onClick={() => update('punctuation', !settings.punctuation)}
        >
          @ punctuation
        </button>
        <button
          onMouseUp={blurAfter}
          className={`chip ${settings.numbers ? 'on' : ''}`}
          disabled={mode === 'quote'}
          onClick={() => update('numbers', !settings.numbers)}
        >
          # numbers
        </button>
        <Sep />
        {(['time', 'words', 'quote'] as Mode[]).map((m) => (
          <button key={m} onMouseUp={blurAfter} className={`chip ${mode === m ? 'on' : ''}`} onClick={() => update('mode', m)}>
            {m === 'time' ? '⏱ time' : m === 'words' ? 'A words' : '❝ quote'}
          </button>
        ))}
        {amounts.length > 0 && <Sep />}
        {amounts.map((a) => (
          <button
            key={a}
            onMouseUp={blurAfter}
            className={`chip font-mono ${current === a ? 'on' : ''}`}
            onClick={() => update(mode === 'time' ? 'timeAmount' : 'wordAmount', a)}
          >
            {a}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1 text-sm">
        <span className="mr-1 text-white/40">mood</span>
        {MOODS.map((m) => (
          <button
            key={m.id}
            title={m.blurb}
            onMouseUp={blurAfter}
            className={`chip ${settings.mood === m.id ? 'on' : ''}`}
            onClick={() => {
              update('mood', m.id)
              audio.setMood(m.id)
              audio.preview()
            }}
          >
            {m.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-1 text-sm">
        <span className="mr-1 text-white/40">sound</span>
        {INSTRUMENTS.map((i) => (
          <button
            key={i.id}
            onMouseUp={blurAfter}
            className={`chip ${settings.instrument === i.id ? 'on' : ''}`}
            onClick={() => {
              update('instrument', i.id)
              audio.setInstrument(i.id)
              audio.preview()
            }}
          >
            <span className="mr-1">{i.emoji}</span>
            {i.label}
          </button>
        ))}
        <Sep />
        <button onMouseUp={blurAfter} className={`chip ${settings.pad ? 'on' : ''}`} onClick={() => update('pad', !settings.pad)}>
          ☁ pad
        </button>
      </div>
    </div>
  )
}
