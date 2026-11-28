import { useEffect, useRef } from 'react'
import { audio } from '../audio/engine'

/** Mirrored spectrum bars along the bottom edge, tinted with the current chord hue. */
export function Visualizer() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    let raf = 0
    let data: Uint8Array<ArrayBuffer> | null = null
    const dpr = Math.min(2, window.devicePixelRatio || 1)

    const draw = () => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (canvas.width !== w * dpr) {
        canvas.width = w * dpr
        canvas.height = h * dpr
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      const hue = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hue')) || 265
      const an = audio.analyser
      const bars = 64
      if (an) {
        if (!data) data = new Uint8Array(an.frequencyBinCount)
        an.getByteFrequencyData(data)
      }
      const bw = w / bars
      for (let i = 0; i < bars; i++) {
        // mirror around the centre so low notes sit in the middle
        const idx = Math.abs(i - bars / 2)
        const v = data ? data[Math.floor(2 + idx * 1.6)] / 255 : 0
        const bh = 2 + v * v * h
        ctx.fillStyle = `hsla(${hue + (idx / bars) * 120} 95% 65% / ${0.25 + v * 0.6})`
        ctx.fillRect(i * bw + 1, h - bh, bw - 2, bh)
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 z-0 h-24 w-full opacity-70" />
}
