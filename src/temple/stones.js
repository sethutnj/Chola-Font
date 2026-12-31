// Granite blocks with a sign cut into them, in 64 by 64 points. Drawn by Stone.jsx in the buttons and lists, and by
// ground.js on the map itself

/** The chipped outlines, no two alike */
export const BLOCKS = {
  stone: 'M8 9L15 4L49 3L58 8L61 17L59 47L55 56L46 60L14 59L6 53L4 42L6 20z',
  temple: 'M5 14L11 5L30 4L52 3L60 11L59 30L61 50L53 59L31 60L12 60L4 51L6 33z',
  here: 'M10 5L36 3L54 6L60 14L60 41L57 54L48 61L20 59L8 57L4 46L5 26L4 12z',
  city: 'M6 11L14 3L40 5L56 4L61 13L59 36L60 52L52 60L28 59L10 61L4 52L5 30z',
}

const VIMANAM =
  'M30.800 7h2.400v5h-2.400zM24.500 20.500C22 16 26 12.500 32 12.500S42 16 39.500 20.500zM24.500 22.500h15l1.200 4.200H23.300zM22.600 28.700h18.800l1.300 4.500H21.300zM20.600 35.200h22.800l1.300 4.500H19.300zM14.500 42h35v11.500H37V49.500a5 5 0 0 0-10 0v4H14.500z'
// A ring about a point, with a mark on each side
const TARGET =
  'M32 27a5 5 0 1 0 0 10a5 5 0 0 0 0-10zM32 17a15 15 0 1 0 0 30a15 15 0 0 0 0-30zM32 20.500a11.500 11.500 0 1 1 0 23a11.500 11.500 0 0 1 0-23zM30.300 9h3.400v9h-3.400zM30.300 46h3.400v9h-3.400zM9 30.300h9v3.400H9zM46 30.300h9v3.400h-9z'
const FLAG = 'M14 10h3.400v45H14zM19.500 13H53l-6.500 10L53 33H19.500z'

/** What is cut: { fill } or { letter }, which is in the measure of the font */
export const SIGNS = {
  stone: { letter: true },
  temple: { fill: VIMANAM },
  here: { fill: TARGET },
  city: { fill: FLAG },
}
