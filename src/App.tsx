import { useEffect, useState } from 'react'
import { audio } from './audio/engine'
import { Backdrop } from './components/Backdrop'
import { ConfigBar } from './components/ConfigBar'
import { History } from './components/History'
import { LiveStats } from './components/LiveStats'
import { NoteParticles } from './components/NoteParticles'
import { Results } from './components/Results'
import { SettingsPanel } from './components/SettingsPanel'
import { TypingArea } from './components/TypingArea'
import { Visualizer } from './components/Visualizer'
import { useSettings } from './hooks/useSettings'
import { useTypingSession } from './hooks/useTypingSession'
import { loadHistory } from './lib/storage'

type View = 'type' | 'history'

const isEditable = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))

export default function App() {
  const { settings, update } = useSettings()
  const session = useTypingSession(settings)
  const { state, result, handleKey, newTest, restart } = session
  const [view, setView] = useState<View>('type')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [focused, setFocused] = useState(true)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (settingsOpen) {
        if (e.key === 'Escape') setSettingsOpen(false)
        return
      }
      if (isEditable(e.target)) return
      if (e.key === 'Tab') {
        e.preventDefault()
        setView('type')
        newTest()
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        setView('type')
        restart()
        return
      }
      if (view !== 'type' || result) return
      if (e.metaKey) return
      if (e.ctrlKey && e.key !== 'Backspace') return
      if (e.key === 'Backspace' || e.key.length === 1) {
        // don't let space/enter re-trigger whichever button was last clicked
        if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) document.activeElement.blur()
        e.preventDefault()
        setFocused(true)
        handleKey(e.key, e.ctrlKey || e.altKey)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [settingsOpen, view, result, handleKey, newTest, restart])

  // dim the text when the window loses focus so users know keys aren't landing
  useEffect(() => {
    const blur = () => setFocused(false)
    const focus = () => setFocused(true)
    window.addEventListener('blur', blur)
    window.addEventListener('focus', focus)
    return () => {
      window.removeEventListener('blur', blur)
      window.removeEventListener('focus', focus)
    }
  }, [])

  const running = state.status === 'running'

  return (
    <div className="relative flex min-h-full flex-col">
      <Backdrop mood={settings.mood} />
      <NoteParticles enabled={settings.particles} />
      <Visualizer />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 pt-6 sm:px-6">
        <button
          onClick={() => {
            setView('type')
            newTest()
          }}
          className="flex items-center gap-2"
        >
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="h-8 w-8" />
          <span className="gradient-text text-2xl font-extrabold tracking-tight">keytone</span>
        </button>
        <nav className={`flex flex-wrap items-center gap-1 text-sm transition-opacity ${running ? 'opacity-20 hover:opacity-100' : ''}`}>
          <button className={`chip ${view === 'type' ? 'on' : ''}`} onClick={() => setView('type')}>
            ⌨ type
          </button>
          <button className={`chip ${view === 'history' ? 'on' : ''}`} onClick={() => setView('history')}>
            📈 history
          </button>
          <button className="chip" onClick={() => setSettingsOpen(true)} aria-label="Settings">
            ⚙ settings
          </button>
        </nav>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 pb-32 pt-8 sm:px-6">
        {view === 'history' ? (
          <History history={session.history} onCleared={() => session.setHistory(loadHistory())} />
        ) : result ? (
          <Results key={result.id} result={result} history={session.history} onNext={newTest} onRestart={restart} />
        ) : (
          <div className="flex flex-col gap-6">
            <ConfigBar settings={settings} update={update} hidden={running} />
            <div className="mt-6">
              <LiveStats state={state} cfg={session.cfg} elapsed={session.elapsed} wpm={session.liveWpm} />
              <div className="relative mt-2" onClick={() => setFocused(true)}>
                <TypingArea state={state} dimmed={!focused} />
                {!focused && (
                  <div className="absolute inset-0 flex items-center justify-center text-white/80">
                    Click here or press any key to focus
                  </div>
                )}
              </div>
              {state.quote && <div className="mt-3 text-right text-sm text-white/40">— {state.quote.source}</div>}
            </div>
            <div className={`mt-4 flex items-center justify-center gap-4 text-xs text-white/35 transition-opacity ${running ? 'opacity-0' : ''}`}>
              <span>
                <kbd>tab</kbd> new test
              </span>
              <span>
                <kbd>esc</kbd> restart
              </span>
              <span>start typing to play ♪</span>
            </div>
          </div>
        )}
      </main>

      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} settings={settings} update={update} />
      {/* keep the engine object reachable for debugging in devtools */}
      {import.meta.env.DEV && <DevHook />}
    </div>
  )
}

function DevHook() {
  useEffect(() => {
    ;(window as unknown as { keytone: typeof audio }).keytone = audio
  }, [])
  return null
}
