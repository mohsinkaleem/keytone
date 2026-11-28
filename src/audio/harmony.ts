// Music theory for Keytone: moods define a key, a chord progression and colors.
// Every correct keystroke picks a note from the current chord; every space
// advances the progression, so each word is sung over its own chord.

export type MoodId = 'bright' | 'dreamy' | 'melancholy' | 'jazzy' | 'pentatonic'

export interface Chord {
  name: string
  /** semitones above the key root */
  root: number
  /** semitones above the chord root */
  tones: number[]
  /** background hue (0-360) while this chord sounds */
  hue: number
}

export interface Mood {
  id: MoodId
  label: string
  blurb: string
  /** pitch class of the key root, 0 = C */
  key: number
  chords: Chord[]
  /** if set, every chord draws melody notes from this scale instead of its own tones */
  scale?: number[]
}

export const MOODS: Mood[] = [
  {
    id: 'bright',
    label: 'Bright Pop',
    blurb: 'C major · I–V–vi–IV',
    key: 0,
    chords: [
      { name: 'C', root: 0, tones: [0, 4, 7], hue: 42 },
      { name: 'G', root: 7, tones: [0, 4, 7], hue: 190 },
      { name: 'Am', root: 9, tones: [0, 3, 7], hue: 290 },
      { name: 'F', root: 5, tones: [0, 4, 7], hue: 340 },
    ],
  },
  {
    id: 'dreamy',
    label: 'Dreamy',
    blurb: 'F lydian · maj9 colors',
    key: 5,
    chords: [
      { name: 'Fmaj9', root: 0, tones: [0, 4, 7, 11, 14], hue: 265 },
      { name: 'G/F', root: 2, tones: [0, 4, 7, 14], hue: 200 },
      { name: 'Em7', root: 11, tones: [0, 3, 7, 10], hue: 310 },
      { name: 'Am9', root: 4, tones: [0, 3, 7, 10, 14], hue: 170 },
    ],
  },
  {
    id: 'melancholy',
    label: 'Melancholy',
    blurb: 'A minor · i–VI–III–VII',
    key: 9,
    chords: [
      { name: 'Am', root: 0, tones: [0, 3, 7], hue: 225 },
      { name: 'F', root: 8, tones: [0, 4, 7], hue: 260 },
      { name: 'C', root: 3, tones: [0, 4, 7], hue: 200 },
      { name: 'G', root: 10, tones: [0, 4, 7], hue: 285 },
    ],
  },
  {
    id: 'jazzy',
    label: 'Jazzy',
    blurb: 'B♭ · ii–V–I–vi with extensions',
    key: 10,
    chords: [
      { name: 'Cm9', root: 2, tones: [0, 3, 7, 10, 14], hue: 20 },
      { name: 'F13', root: 7, tones: [0, 4, 10, 14, 21], hue: 330 },
      { name: 'B♭maj9', root: 0, tones: [0, 4, 7, 11, 14], hue: 45 },
      { name: 'Gm7', root: 9, tones: [0, 3, 7, 10], hue: 300 },
    ],
  },
  {
    id: 'pentatonic',
    label: 'Pentatonic',
    blurb: 'G major pentatonic · can’t sound wrong',
    key: 7,
    scale: [0, 2, 4, 7, 9],
    chords: [
      { name: 'G6/9', root: 0, tones: [0, 4, 7, 9, 14], hue: 150 },
      { name: 'Em7', root: 9, tones: [0, 3, 7, 10], hue: 185 },
      { name: 'Cmaj9', root: 5, tones: [0, 4, 7, 11, 14], hue: 115 },
      { name: 'Dsus', root: 7, tones: [0, 5, 7], hue: 70 },
    ],
  },
]

export const getMood = (id: MoodId): Mood => MOODS.find((m) => m.id === id) ?? MOODS[0]

const MELODY_LO = 60 // C4
const MELODY_HI = 86 // D6
const BASS_LO = 38
const PAD_LO = 50

export const midiToFreq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12)

/** All melody pitches available over a chord, ascending. */
export function melodyPool(mood: Mood, chord: Chord): number[] {
  const rel = mood.scale ? mood.scale.map((s) => s) : chord.tones.map((t) => t + chord.root)
  const pcs = new Set(rel.map((r) => (((mood.key + r) % 12) + 12) % 12))
  const out: number[] = []
  for (let m = MELODY_LO; m <= MELODY_HI; m++) if (pcs.has(m % 12)) out.push(m)
  return out
}

export function bassNote(mood: Mood, chord: Chord): number {
  const pc = (mood.key + chord.root) % 12
  let m = BASS_LO
  while (m % 12 !== pc) m++
  return m
}

/** Close-voiced chord for the background pad. */
export function padVoicing(mood: Mood, chord: Chord): number[] {
  const root = bassNote(mood, chord) + 12
  const notes = chord.tones.slice(0, 4).map((t) => root + (t % 12))
  return notes.map((n) => (n < PAD_LO ? n + 12 : n))
}

// Letters always move the melody the same way, so repeated words become motifs.
const STEP_TABLE = [1, 2, -1, 1, -2, 1, -1, 0, 2, -1, 1, -3]

export function nextMelodyNote(pool: number[], last: number, char: string): number {
  if (pool.length === 0) return last
  // nearest index to the previous note keeps lines smooth across chord changes
  let idx = 0
  let best = Infinity
  for (let i = 0; i < pool.length; i++) {
    const d = Math.abs(pool[i] - last)
    if (d < best) {
      best = d
      idx = i
    }
  }
  let step = STEP_TABLE[char.toLowerCase().charCodeAt(0) % STEP_TABLE.length]
  // gentle gravity toward the middle of the range
  const pos = idx / (pool.length - 1 || 1)
  if (pos > 0.78 && step > 0) step = -step
  if (pos < 0.18 && step < 0) step = -step
  let next = idx + step
  if (next < 0) next = -next
  if (next >= pool.length) next = 2 * (pool.length - 1) - next
  return pool[Math.max(0, Math.min(pool.length - 1, next))]
}

const NOTE_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
export const noteName = (midi: number) => `${NOTE_NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`
