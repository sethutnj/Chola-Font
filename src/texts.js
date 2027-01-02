// The words of the pages that an admin may change. What is written here shows until the database holds something else.
// The server reads this file too: only these keys, within these limits, are ever kept.

const TITLE = { max: 60 }
const LINE = { max: 160 }
const WORDS = { max: 1500, tall: true }
// May be left out: the page then goes without it
const free = (kind) => ({ ...kind, empty: true })

const f = (key, ta, en, value, kind = LINE) => ({ key, label: { ta, en }, value, ...kind })

export const SETS = [
  {
    page: 'home',
    fields: [
      f('home.welcome', 'வரவேற்பு', 'Welcome line', 'உங்களை அன்புடன் வரவேற்கிறோம்', { max: 80 }),
      f('home.enter', 'உள்ளே செல்லும் பொத்தான்', 'Enter button', 'உள்ளே செல்க', { max: 30 }),
    ],
  },
  {
    page: 'menu',
    fields: [
      f('menu.about', 'அறிமுகம்', 'About', 'அறிமுகம்', { max: 20 }),
      f('menu.enter', 'எழுத்துரு', 'Font', 'எழுத்துரு', { max: 20 }),
      f('menu.learn', 'கற்க', 'Learn', 'கற்க', { max: 20 }),
      f('menu.download', 'பதிவிறக்கம்', 'Download', 'பதிவிறக்கம்', { max: 20 }),
      f('menu.contact', 'தொடர்புக்கு', 'Contact', 'தொடர்புக்கு', { max: 20 }),
    ],
  },
  {
    page: 'enter',
    fields: [
      f('enter.title', 'தலைப்பு', 'Title', 'சோழர் கல்வெட்டு எழுத்து', TITLE),
      f('based', 'விளக்கம் (பதிவிறக்கம் பக்கத்திலும் வரும்)', 'Description (also on the Download page)', 'தஞ்சைப் பெரிய கோவில் கல்வெட்டுகளை அடிப்படையாகக் கொண்டு உருவாக்கப்பட்ட சோழர் கால எழுத்துரு', { max: 200, tall: true }),
      f('enter.samples', 'மாதிரிச் சொற்களின் தலைப்பு', 'Heading of the sample words', 'மாதிரிச் சொற்களை முயன்று பாருங்கள்', { max: 80 }),
      f('enter.words', 'மாதிரிச் சொற்கள் (வரிக்கு ஒன்று)', 'Sample words (one on each line)', 'வணக்கம்\nதஞ்சாவூர்\nபெரிய கோவில்\nராஜராஜ சோழன்\nகுந்தவை', { max: 400, tall: true }),
      f('enter.line', 'எழுதும் பெட்டிக்குக் கீழே', 'Below the text box', 'உங்கள் சொற்கள், சோழர் எழுத்தில்', { max: 80 }),
      f('enter.hint', 'எழுதும் பெட்டியின் குறிப்பு', 'Hint in the text box', 'இங்கே தட்டச்சு செய்க', { max: 40 }),
    ],
  },
  { page: 'learn', fields: [f('learn.title', 'தலைப்பு', 'Title', 'எழுத்துகளைக் கற்க', TITLE)] },
  {
    page: 'practice',
    fields: [
      f('practice.title', 'தலைப்பு', 'Title', 'பயிற்சி', TITLE),
      f('practice.hint', 'குறிப்பு', 'Hint', 'இணையான இன்றைய எழுத்தைத் தேர்ந்தெடுக்க', { max: 100 }),
    ],
  },
  {
    page: 'about',
    fields: [
      f('about.title', 'தலைப்பு', 'Title', 'அறிமுகம்', TITLE),
      f('about.verse1', 'பாடல் 1', 'Verse 1', '“வம்பு உலாம் சோலை மா மதிள் தஞ்சை\nமாமணிக்கோயிலே வணங்கி”', { max: 300, tall: true }),
      f('about.by1', 'பாடல் 1: யார் சொன்னது', 'Verse 1: who said it', 'என்கிறார் திருமங்கை ஆழ்வார்'),
      f('about.verse2', 'பாடல் 2', 'Verse 2', '“இஞ்சி சூழ் தஞ்சை”', { max: 300, tall: true }),
      f('about.means2', 'பாடல் 2: பொருள்', 'Verse 2: meaning', 'மதில் சூழ்ந்த தஞ்சை', free(LINE)),
      f('about.by2', 'பாடல் 2: எந்த நூல்', 'Verse 2: which book', 'என்கிறது திருவிசைப்பா', free(LINE)),
      f('about.words1', 'பத்தி 1', 'Paragraph 1', 'இப்படி அழகான மதில்கள் சூழ்ந்த தஞ்சையை அடிப்படையாகக் கொண்டு இயங்கும் தஞ்சாவூர் வானியல் மற்றும் அறிவியல் கழகத்தின் ஒரு பிரிவுதான் மதில். இந்த தளம் தமிழ், வரலாறு, வளர்ச்சி, சமூகம், தொழில்நுட்பம் போன்ற பல்வேறு சிந்தனைகளை உள்ளடக்கிய பாதையில் பயணிக்கும் ஒரு இணைய அமைப்பு.', WORDS),
      f('about.words2', 'பத்தி 2', 'Paragraph 2', 'எங்கள் முயற்சிக்கு ஊக்கமாகவும் உறுதுணையாகவும் இருக்கும் அனைவரையும் வணங்குகிறோம்', free(WORDS)),
      f('about.thanks', 'நன்றி உரை', 'Thanks', 'நன்றி', free(LINE)),
      f('about.club', 'கழகம்', 'The club', 'மதில், தஞ்சாவூர் வானியல் மற்றும் அறிவியல் கழகத்தின் ஒரு பிரிவு', free(LINE)),
    ],
  },
  {
    page: 'download',
    fields: [
      f('download.title', 'தலைப்பு', 'Title', 'இரவி பாளூர் எழுத்துரு', TITLE),
      f('download.who', 'இரவி பாளூர்: தலைப்பு', 'Ravi Balur: heading', 'யார் இந்த இரவி பாளூர்?', { max: 80 }),
      f('download.story', 'இரவி பாளூர்: பத்தி', 'Ravi Balur: paragraph', 'தஞ்சைப் பெரிய கோவிலின் கல்வெட்டுகளை வெட்டுவித்தவர் யார் என்பதை, அங்குள்ள ஒரு கல்வெட்டே சொல்கிறது. அருமொழிதேவ வளநாட்டு வேளூர்க் கூற்றத்துச் சாத்தங்குடியைச் சேர்ந்த இரவி பாளூர், இராஜராஜ சோழனின் குதிரைச் சேவகர்களில் ஒருவர். “உடையார் கோயிலில் கல்லில் எழுத்து வெட்டுவிக்கின்ற” என்று அக்கல்வெட்டு அவரைக் குறிப்பிடுகிறது. அவரது நினைவாகவே இந்த எழுத்துருவுக்கு “இரவி பாளூர்” என்று பெயரிட்டோம்.', WORDS),
      f('download.how', 'நிறுவுதல்: தலைப்பு', 'How to install: heading', 'நிறுவுவது எப்படி? (How to install)', { max: 80 }),
      f('download.windows', 'நிறுவுதல்: விண்டோஸ்', 'How to install: Windows', 'பதிவிறக்கிய கோப்பின் மேல் வலது சொடுக்கு செய்து, “Install” என்பதைத் தேர்வு செய்க', { max: 300, tall: true }),
      f('download.mac', 'நிறுவுதல்: மேக்', 'How to install: Mac', 'பதிவிறக்கிய கோப்பை இருமுறை சொடுக்கித் திறந்து, “Install” பொத்தானை அழுத்துக', { max: 300, tall: true }),
      f('download.after', 'நிறுவிய பின்', 'After installing', 'நிறுவிய பின், எழுத்துருப் பட்டியலில் “Ravi Balur” என்ற பெயரில் இருக்கும்', free({ max: 300, tall: true })),
    ],
  },
  {
    page: 'contact',
    fields: [
      f('contact.title', 'தலைப்பு', 'Title', 'தொடர்புக்கு', TITLE),
      f('contact.club', 'கழகத்தின் பெயர்', 'Name of the club', 'தஞ்சாவூர் வானியல் மற்றும் அறிவியல் கழகம்'),
      f('contact.words', 'உரை', 'Text', 'உங்கள் கருத்துகளை எங்களிடம் தெரிவியுங்கள்', free({ max: 300, tall: true })),
      f('contact.email', 'மின்னஞ்சல்', 'Email', 'thanjavurastroclub@gmail.com', { max: 100, is: 'email' }),
      f('contact.insta', 'இன்ஸ்டாகிராம்: பெயர்', 'Instagram: name', '@thanjavurastroclub', { max: 60 }),
      f('contact.instaLink', 'இன்ஸ்டாகிராம்: இணைப்பு', 'Instagram: link', 'https://www.instagram.com/thanjavurastroclub/', { max: 300, is: 'link' }),
      f('contact.face', 'ஃபேஸ்புக்: பெயர்', 'Facebook: name', 'ஃபேஸ்புக் பக்கம்', { max: 60 }),
      f('contact.faceLink', 'ஃபேஸ்புக்: இணைப்பு', 'Facebook: link', 'https://www.facebook.com/profile.php?id=100090343041201', { max: 300, is: 'link' }),
    ],
  },
  {
    page: 'scan',
    fields: [
      f('scan.title', 'தலைப்பு', 'Title', 'கல்வெட்டு வாசிப்பு', TITLE),
      f('scan.training', 'குறிப்பு', 'Note', 'இது ஒரு தொடக்க முயற்சி. இன்னும் கற்று வருகிறோம்; விரைவில் சிறப்பாகும்', free({ max: 200, tall: true })),
    ],
  },
  {
    page: 'map',
    fields: [
      f('map.near', 'பட்டியலின் தலைப்பு', 'Heading of the list', 'அருகில் ஆராய்க', { max: 40 }),
      f('map.stone', 'கல்வெட்டுகளின் தலைப்பு', 'Heading of the inscriptions', 'கல்வெட்டுகள்', { max: 40 }),
      f('map.temple', 'கோவில்களின் தலைப்பு', 'Heading of the temples', 'கோவில்கள்', { max: 40 }),
      f('map.king', 'மன்னர்களின் தலைப்பு', 'Heading of the kings', 'தமிழ் மன்னர்கள்', { max: 40 }),
    ],
  },
]

export const FIELDS = new Map(SETS.flatMap(({ fields }) => fields).map((field) => [field.key, field]))

/** What is wrong with a text for this field, or null */
export function wrongText(key, value) {
  const field = FIELDS.get(key)
  if (!field) return 'key'
  if (typeof value !== 'string') return 'shape'
  const words = value.trim()
  if (!words && !field.empty) return 'empty'
  if (words.length > field.max) return 'long'
  if (!field.tall && /[\r\n]/.test(words)) return 'lines'
  if (field.is === 'email' && !/^[^\s@<>"?&]+@[^\s@<>"?&]+\.[^\s@<>"?&]+$/.test(words)) return 'email'
  if (field.is === 'link') {
    // Never a link that could run something
    try {
      const url = new URL(words)
      if (url.protocol !== 'https:' || url.username) return 'link'
    } catch {
      return 'link'
    }
  }
  return null
}

// What the database holds: its server writes it into the page
let kept = {}
try {
  kept = JSON.parse(globalThis.document?.documentElement.dataset.texts ?? '{}')
} catch {}

export const setKept = (texts) => (kept = texts)
export const isChanged = (key) => key in kept
export const text = (key) => kept[key] ?? FIELDS.get(key).value
/** Its lines, without the empty ones */
export const linesOf = (key) => text(key).split('\n').map((line) => line.trim()).filter(Boolean)
