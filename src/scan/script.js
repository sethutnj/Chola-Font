// Is what was read Tamil? Other scripts (Kannada, Devanagari, Greek, English…) give few clear
// letters, and most of those are single strokes taken for ர. Measured on 600 pictures of them.
const CLEAR = 0.7
const STROKES = new Set(['ர', 'ஈ', 'ஃ'])
const FEWEST = 5
const KINDS = 4
const PART = 0.25

// lines: as `readPicture` gives them
export function isTamil(lines) {
  const all = lines.flat()
  const names = all.filter(({ options: [{ name, share }] }) => share > CLEAR && !STROKES.has(name)).map(({ options }) => options[0].name)
  return names.length >= FEWEST && names.length >= all.length * PART && new Set(names).size >= KINDS
}

// The same, of a careful reading of carved stone (`plain` of `readRows`), which sees small and worn
// letters the first look misses. Of 184 pictures of other scripts none gave it as many as this.
const SURE = 0.6
const MANY = 25
const SORTS = 12
export function isCarvedTamil(lines) {
  const names = lines
    .filter((line) => line.length > 1)
    .flat()
    .filter(({ options: [{ name, share }] }) => share > SURE && !STROKES.has(name))
    .map(({ options }) => options[0].name)
  return names.length >= MANY && new Set(names).size >= SORTS
}
