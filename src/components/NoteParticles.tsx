import { useEffect, useRef } from 'react'
import { audio, type SoundEvent } from '../audio/engine'
import type { Chord } from '../audio/harmony'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  hue: number
  size: number
  glyph: string | null
  ring: boolean
}

const GLYPHS = ['♪', '♫', '♩', '♬']

/** Full-screen canvas: notes float up from the caret, chord changes ripple outward. */
export function NoteParticles({ enabled }: { enabled: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!enabled) return
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    const particles: Particle[] = []
    let raf = 0
    let running = false
    const dpr = Math.min(2, window.devicePixelRatio || 1)

    const resize = () => {
      canvas.width = window.innerWidth * dpr
      canvas.height = window.innerHeight * dpr
    }
    resize()
    window.addEventListener('resize', resize)

    const origin = () => {
      // use the caret's target position (its CSS left/top), not its mid-transition rect
      const caret = document.getElementById('caret')
      const parent = caret?.offsetParent as HTMLElement | null
      if (caret && parent) {
        const pr = parent.getBoundingClientRect()
        const left = parseFloat(caret.style.left) || 0
        const top = parseFloat(caret.style.top) || 0
        return { x: pr.left + left, y: pr.top + top + caret.offsetHeight / 2 }
      }
      return { x: window.innerWidth / 2, y: window.innerHeight * 0.45 }
    }

    const loop = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.life++
        const k = p.life / p.max
        if (k >= 1) {
          particles.splice(i, 1)
          continue
        }
        p.x += p.vx
        p.y += p.vy
        p.vy *= 0.985
        const alpha = (1 - k) ** 1.5
        if (p.ring) {
          ctx.strokeStyle = `hsla(${p.hue} 95% 70% / ${alpha * 0.5})`
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.size * (0.2 + k * 3), 0, Math.PI * 2)
          ctx.stroke()
        } else if (p.glyph) {
          ctx.fillStyle = `hsla(${p.hue} 95% 75% / ${alpha})`
          ctx.shadowColor = `hsla(${p.hue} 95% 60% / ${alpha})`
          ctx.shadowBlur = 12
          ctx.font = `${p.size}px Outfit, sans-serif`
          ctx.fillText(p.glyph, p.x, p.y)
          ctx.shadowBlur = 0
        } else {
          ctx.fillStyle = `hsla(${p.hue} 95% 70% / ${alpha})`
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.size * (1 - k * 0.5), 0, Math.PI * 2)
          ctx.fill()
        }
      }
      if (particles.length) raf = requestAnimationFrame(loop)
      else {
        running = false
        ctx.clearRect(0, 0, canvas.width, canvas.height)
      }
    }
    const kick = () => {
      if (!running) {
        running = true
        raf = requestAnimationFrame(loop)
      }
    }

    const unsub = audio.subscribe((ev, chord) => {
      if (ev.vel === 0) return
      // wait a frame so React has moved the caret for this keystroke
      requestAnimationFrame(() => spawn(ev, chord))
    })

    const spawn = (ev: SoundEvent, chord: Chord) => {
      const { x, y } = origin()
      if (ev.kind === 'note') {
        const hue = chord.hue + ((ev.midi % 12) - 6) * 8
        particles.push({
          x: x - 6,
          y,
          vx: (Math.random() - 0.5) * 1.2,
          vy: -1.4 - Math.random() * 1.2 - ev.vel,
          life: 0,
          max: 55 + Math.random() * 25,
          hue,
          size: 14 + ev.vel * 10,
          glyph: GLYPHS[ev.midi % GLYPHS.length],
          ring: false,
        })
        for (let i = 0; i < 3; i++)
          particles.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 3,
            vy: (Math.random() - 0.8) * 2.5,
            life: 0,
            max: 25 + Math.random() * 15,
            hue: hue + 30,
            size: 1.5 + Math.random() * 1.5,
            glyph: null,
            ring: false,
          })
      } else if (ev.kind === 'bass') {
        particles.push({ x, y, vx: 0, vy: 0, life: 0, max: 45, hue: chord.hue, size: 22, glyph: null, ring: true })
      } else {
        for (let i = 0; i < 4; i++)
          particles.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 2,
            vy: Math.random() * 1.5,
            life: 0,
            max: 20,
            hue: 350,
            size: 2,
            glyph: null,
            ring: false,
          })
      }
      if (particles.length > 400) particles.splice(0, particles.length - 400)
      kick()
    }

    return () => {
      unsub()
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [enabled])

  if (!enabled) return null
  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-20 h-full w-full" />
}
