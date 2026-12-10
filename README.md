# Keytone

**Practice online: [mohsinkaleem.github.io/keytone](https://mohsinkaleem.github.io/keytone/)**

A typing practice app where every keystroke plays music. Correct letters sing notes from the current chord, each space moves the harmony to the next chord with a bass note, and mistakes make a soft dissonant blip.

## Features

- **Modes:** time (15/30/60/120s), words (10/25/50/100), and quotes, with optional punctuation and numbers
- **Moods:** Bright Pop, Dreamy, Melancholy, Jazzy, and Pentatonic, each with its own key, progression, and color palette
- **Instruments:** Piano, Marimba, Kalimba, Bells, Synth Pluck, and Glass Keys, all synthesized with Web Audio (no samples)
- **Optional ambient pad**, plus reverb and volume controls
- **Stats:** WPM, raw WPM, accuracy, consistency, character breakdown, and a per-second chart
- **Replay your melody:** hear the piece you just typed
- **History:** personal bests per mode, a progress chart, and recent runs, all stored in localStorage
- **Visuals:** the background hue follows the chord, notes float up from the caret, and a spectrum visualizer runs along the bottom

## How the music works

Each letter always moves the melody by the same step through the chord's notes, so repeated words turn into small motifs. Fast typing plays softer, and the first letter of each word gets an accent. See `src/audio/harmony.ts`.

## Run

```bash
npm install
npm run dev
```

Shortcuts: `Tab` starts a new test, `Esc` restarts the same text, and `Ctrl`/`Alt` + `Backspace` deletes a word.
