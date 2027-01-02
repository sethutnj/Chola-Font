// What is known of an inscription beyond its words: where it is, whose time it is from, how and where it was read.
// Filled in by the admins; what is empty is not shown. Read by the site and by the server.
export const GROUPS = [
  {
    name: 'time',
    label: ['அரசும் காலமும்', 'King and time'],
    fields: [
      ['dynasty', 'அரசு', 'Dynasty', 'சோழர்'],
      ['king', 'மன்னர்', 'King', 'முதலாம் இராசராசன்'],
      ['reign', 'ஆட்சி ஆண்டு', 'Year of rule', '29'],
      ['year', 'காலம்', 'Period (CE)', 'சுமார் பொ.ஆ. 1014'],
    ],
  },
  {
    name: 'place',
    label: ['இடம்', 'Place'],
    fields: [
      ['district', 'மாவட்டம்', 'District', 'தஞ்சாவூர்'],
      ['taluk', 'வட்டம்', 'Taluk', 'பாபநாசம்'],
      ['town', 'ஊர்', 'Town', ''],
      ['temple', 'கோயில்', 'Temple', ''],
      ['spot', 'எங்கே உள்ளது', 'Where on the building', 'அர்த்த மண்டப வடக்குச் சுவர்'],
      ['kind', 'வகை', 'Type', 'கோயில் கல்வெட்டு'],
    ],
  },
  {
    name: 'writing',
    label: ['மொழியும் எழுத்தும்', 'Language and script'],
    fields: [
      ['language', 'மொழி', 'Language', 'தமிழ்'],
      ['script', 'எழுத்து', 'Script', 'தமிழ், கிரந்தம்'],
    ],
  },
  {
    name: 'book',
    label: ['நூல் மேற்கோள்', 'Book reference'],
    fields: [
      ['book', 'நூல்', 'Book', ''],
      ['author', 'ஆசிரியர்', 'Author', ''],
      ['number', 'எண்', 'Number', ''],
    ],
  },
]
export const TAGS = ['tags', 'சிறப்புச் சொற்கள் (காற்புள்ளியால் பிரிக்க)', 'Keywords (with commas between)', 'பொன், விளக்கு, கொடை']
export const KEYS = [...GROUPS.flatMap(({ fields }) => fields.map(([key]) => key)), TAGS[0]]
export const LONGEST = 200

export const wrongDetails = (more) =>
  !more || typeof more !== 'object' || Array.isArray(more) || KEYS.some((key) => more[key] !== undefined && (typeof more[key] !== 'string' || more[key].length > LONGEST))

/** Only the known ones, and only those with words in them */
export const onlyDetails = (more) => Object.fromEntries(KEYS.map((key) => [key, more?.[key]?.trim()]).filter(([, value]) => value))

export const tagsOf = (more) => (more?.tags ?? '').split(',').map((tag) => tag.trim()).filter(Boolean)

/** Whether our letters, drawn after Chola stones, may stand for those on this one: not under another dynasty. Where none is told, they may */
export const inCholaLetters = ({ dynasty = '' } = {}) => !dynasty.trim() || /சோழ|ch?ola/i.test(dynasty)

// The Cholas from Vijayalaya to the third Rajendra
export const CHOLAS = [850, 1279]
/** The year as a number. Null where it is told in some other way, or counted otherwise: before the common era, or in Saka years */
export function bigYear({ year = '' } = {}) {
  const [, before, number, after] = year.match(/^(\D*)(\d{3,4})(\D*)$/) ?? []
  return number && !/மு|சக/.test(before + after) ? Number(number) : null
}
/** Whether to mark it on the line of the Cholas */
export const isChola = ({ dynasty = '' }, year) => dynasty.includes('சோழ') && year >= CHOLAS[0] && year <= CHOLAS[1]
