import type { Settings } from '../lib/storage'

type Update = <K extends keyof Settings>(key: K, value: Settings[K]) => void

function Toggle({ label, hint, value, onChange }: { label: string; hint: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
      <div>
        <div className="font-medium">{label}</div>
        <div className="text-xs text-white/45">{hint}</div>
      </div>
      <button
        role="switch"
        aria-checked={value}
        onClick={() => onChange(!value)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${value ? 'accent-bg' : 'bg-white/15'}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${value ? 'left-5.5' : 'left-0.5'}`} />
      </button>
    </label>
  )
}

function Slider({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="block py-3">
      <div className="flex justify-between">
        <span className="font-medium">{label}</span>
        <span className="font-mono text-sm text-white/50">{Math.round(value * 100)}%</span>
      </div>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="mt-2 w-full"
      />
    </label>
  )
}

export function SettingsPanel({ open, onClose, settings, update }: { open: boolean; onClose: () => void; settings: Settings; update: Update }) {
  return (
    <>
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/50 transition-opacity ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      />
      <aside
        aria-hidden={!open}
        className={`fixed right-0 top-0 z-50 flex h-full w-full max-w-sm flex-col overflow-y-auto border-l border-white/10 bg-[#130d24]/95 p-6 backdrop-blur-xl transition-transform duration-300 ${open ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">Settings</h2>
          <button onClick={onClose} className="rounded-full px-2 text-2xl text-white/50 hover:text-white" aria-label="Close settings">
            ×
          </button>
        </div>

        <h3 className="mt-2 text-xs uppercase tracking-widest text-white/40">Sound</h3>
        <div className="divide-y divide-white/5">
          <Slider label="Volume" value={settings.volume} onChange={(v) => update('volume', v)} />
          <Slider label="Reverb" value={settings.reverb} onChange={(v) => update('reverb', v)} />
          <Toggle label="Ambient pad" hint="A soft chord bed that follows the progression" value={settings.pad} onChange={(v) => update('pad', v)} />
          <Toggle label="Mistake sound" hint="A soft dissonant blip on wrong keys" value={settings.errorSound} onChange={(v) => update('errorSound', v)} />
        </div>

        <h3 className="mt-6 text-xs uppercase tracking-widest text-white/40">Visuals</h3>
        <div className="divide-y divide-white/5">
          <Toggle label="Floating notes" hint="Notes and ripples rise from the caret" value={settings.particles} onChange={(v) => update('particles', v)} />
        </div>

        <h3 className="mt-6 text-xs uppercase tracking-widest text-white/40">How it sounds</h3>
        <p className="mt-2 text-sm leading-relaxed text-white/55">
          Each correct letter sings a note from the current chord, and every letter always moves the melody the same way, so
          repeated words become little motifs. Pressing space moves to the next chord with a bass note. Pick a mood to change
          the key and the progression.
        </p>

        <h3 className="mt-6 text-xs uppercase tracking-widest text-white/40">Shortcuts</h3>
        <ul className="mt-2 space-y-2 text-sm text-white/60">
          <li><kbd>tab</kbd> new test</li>
          <li><kbd>esc</kbd> restart the same text</li>
          <li><kbd>ctrl</kbd>/<kbd>alt</kbd> + <kbd>backspace</kbd> delete word</li>
        </ul>
      </aside>
    </>
  )
}
