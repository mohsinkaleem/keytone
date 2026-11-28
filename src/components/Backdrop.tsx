import { useEffect } from 'react'
import { audio } from '../audio/engine'
import { getMood, type MoodId } from '../audio/harmony'

const setHue = (h: number) => document.documentElement.style.setProperty('--hue', String(h))

/** Soft drifting color blobs; their hue follows whichever chord is sounding. */
export function Backdrop({ mood }: { mood: MoodId }) {
  useEffect(() => {
    setHue(getMood(mood).chords[0].hue)
  }, [mood])

  useEffect(() => audio.subscribe((ev, chord) => ev.kind === 'bass' && setHue(chord.hue)), [])

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div
        className="blob"
        style={{ width: '55vw', height: '55vw', left: '-12vw', top: '-18vw', background: 'hsl(var(--hue) 90% 55%)' }}
      />
      <div
        className="blob"
        style={{
          width: '45vw',
          height: '45vw',
          right: '-10vw',
          top: '20vh',
          background: 'hsl(calc(var(--hue) + 70) 90% 55%)',
          animationDelay: '-8s',
        }}
      />
      <div
        className="blob"
        style={{
          width: '40vw',
          height: '40vw',
          left: '25vw',
          bottom: '-25vw',
          background: 'hsl(calc(var(--hue) - 60) 90% 50%)',
          animationDelay: '-15s',
          opacity: 0.3,
        }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,#0b0716_75%)]" />
    </div>
  )
}
