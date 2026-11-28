import { memo, useLayoutEffect, useRef, useState } from 'react'
import type { TypingState } from '../lib/typing'

interface WordProps {
  word: string
  typed: string
  state: 'past' | 'current' | 'future'
}

const Word = memo(function Word({ word, typed, state }: WordProps) {
  const len = Math.max(word.length, typed.length)
  const chars = []
  for (let i = 0; i < len; i++) {
    let cls = 'text-white/35'
    let ch = word[i]
    if (i < typed.length) {
      if (i >= word.length) {
        cls = 'ch-extra'
        ch = typed[i]
      } else cls = typed[i] === word[i] ? 'ch-correct' : 'ch-wrong'
    }
    chars.push(
      <span key={i} className={`ch ${cls}`}>
        {ch}
      </span>,
    )
  }
  const missed = state === 'past' && typed !== word
  return (
    <span
      data-word={state === 'current' ? 'current' : undefined}
      className={`mr-[0.6em] inline-block ${missed ? 'word-missed' : ''} ${state === 'past' && !missed ? 'pulse-word' : ''}`}
    >
      {chars}
    </span>
  )
})

const VISIBLE_LINES = 3

export function TypingArea({ state, dimmed }: { state: TypingState; dimmed: boolean }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const [caret, setCaret] = useState({ left: 0, top: 0, h: 0 })
  const [offset, setOffset] = useState(0)

  // words are memoized; only render a limited look-ahead so endless timed text stays light
  const end = Math.min(state.words.length, state.cur + 120)

  useLayoutEffect(() => {
    const inner = innerRef.current
    if (!inner) return
    const wordEl = inner.querySelector<HTMLElement>('[data-word="current"]')
    if (!wordEl) return
    const chars = wordEl.querySelectorAll<HTMLElement>('.ch')
    const typedLen = state.typed[state.cur]?.length ?? 0
    const lineH = wordEl.offsetHeight
    // char spans share the inner container as offsetParent with the word itself
    let left: number
    if (typedLen < chars.length) left = chars[typedLen].offsetLeft
    else {
      const last = chars[chars.length - 1]
      left = last ? last.offsetLeft + last.offsetWidth : wordEl.offsetLeft
    }
    const top = wordEl.offsetTop
    // keep the active word on the second line once we're past the first
    const line = Math.round(top / lineH)
    setOffset(line >= 1 ? (line - 1) * lineH : 0)
    setCaret({ left, top, h: lineH })
  }, [state.cur, state.typed, state.words])

  return (
    <div
      ref={boxRef}
      className={`relative overflow-hidden font-mono text-[1.65rem] leading-[1.75] tracking-wide transition-opacity duration-300 sm:text-[1.9rem] ${dimmed ? 'opacity-40 blur-[1px]' : ''}`}
      style={{ height: `${VISIBLE_LINES * 1.75}em` }}
    >
      <div
        ref={innerRef}
        className="relative transition-transform duration-200 ease-out"
        style={{ transform: `translateY(-${offset}px)` }}
      >
        {state.words.slice(0, end).map((w, idx) => {
          return (
            <Word
              key={idx}
              word={w}
              typed={state.typed[idx] ?? ''}
              state={idx < state.cur ? 'past' : idx === state.cur ? 'current' : 'future'}
            />
          )
        })}
        {state.status !== 'done' && (
          <div
            id="caret"
            className={`caret ${state.status === 'idle' ? 'blink' : ''}`}
            style={{ left: caret.left - 1, top: caret.top + caret.h * 0.18, height: caret.h * 0.64 }}
          />
        )}
      </div>
    </div>
  )
}
