// The panel's own words in both languages. What visitors read stays in Tamil
const KEY = 'madhil-admin-lang'

export const readLang = () => {
  try {
    return localStorage.getItem(KEY) === 'en' ? 'en' : 'ta'
  } catch {
    return 'ta'
  }
}
export const keepLang = (lang) => {
  try {
    localStorage.setItem(KEY, lang)
  } catch {}
}

const BOTH = {
  admin: ['நிர்வாகம்', 'Admin'],
  language: ['மொழி', 'Language'],
  // Login
  user: ['பயனர் பெயர்', 'User name'],
  password: ['கடவுச்சொல்', 'Password'],
  enter: ['உள்நுழைக', 'Log in'],
  goOnline: ['இந்தத் தளம் இணையத் தளத்தின் தரவையே காட்டுகிறது. நிர்வாகம் அங்கே மட்டும்', 'This site shows the data of the online site. It is managed only there'],
  toOnline: ['இணையத் தளத்தில் திறக்க', 'Open on the online site'],
  out: ['வெளியேறு', 'Log out'],
  badLogin: ['பெயர் அல்லது கடவுச்சொல் தவறு', 'Wrong user name or password'],
  again: ['மீண்டும் உள்நுழைக', 'Please log in again'],
  noStore: ['இந்தத் தளத்தில் தரவுத்தளம் இன்னும் இணைக்கப்படவில்லை', 'This site has no database yet'],
  // Sections
  home: ['மேலோட்டம்', 'Overview'],
  texts: ['பக்க உரைகள்', 'Page texts'],
  textsShort: ['உரைகள்', 'Texts'],
  stones: ['கல்வெட்டுகள்', 'Inscriptions'],
  views: ['பார்வைகள்', 'Views'],
  log: ['மாற்றங்களின் பதிவு', 'Change record'],
  admins: ['நிர்வாகிகள்', 'Admins'],
  more: ['மேலும்', 'More'],
  back: ['திரும்ப', 'Back'],
  site: ['தளத்தைப் பார்க்க', 'View the site'],
  // Overview
  toApprove: ['ஒப்புதலுக்கு', 'To approve'],
  areWaiting: ['கல்வெட்டுகள் காத்திருக்கின்றன', 'inscriptions waiting'],
  downloads: ['பதிவிறக்கங்கள்', 'Downloads'],
  visitors: ['பார்வையாளர்கள்', 'visitors'],
  newest: ['புதிய கல்வெட்டுகள்', 'Newest inscriptions'],
  mostSeen: ['அதிகம் பார்த்த பக்கங்கள்', 'Most viewed pages'],
  approvedOf: ['ஏற்ற கல்வெட்டுகள்', 'Approved inscriptions'],
  findAll: ['கல்வெட்டு அல்லது பக்கம் தேடுக', 'Find an inscription or page'],
  // Inscriptions
  findStone: ['பெயர் அல்லது வாசகம் தேடுக', 'Find by name or words'],
  add: ['புதியது', 'New'],
  addTitle: ['புதிய கல்வெட்டு', 'New inscription'],
  all: ['அனைத்தும்', 'All'],
  waiting: ['காத்திருக்கிறது', 'Waiting'],
  approved: ['ஏற்றது', 'Approved'],
  hidden: ['மறைத்தது', 'Hidden'],
  waitingMany: ['காத்திருப்பவை', 'Waiting'],
  approvedMany: ['ஏற்றவை', 'Approved'],
  hiddenMany: ['மறைத்தவை', 'Hidden'],
  stone: ['கல்வெட்டு', 'Inscription'],
  state: ['நிலை', 'Status'],
  by: ['தகவல் அளித்தவர்', 'Sent by'],
  such: ['எ.கா.', 'e.g.'],
  came: ['வந்த நாள்', 'Received'],
  name: ['பெயர்', 'Name'],
  where: ['ஆயத்தொலைவுகள் (அட்சரேகை, தீர்க்கரேகை)', 'Coordinates (latitude, longitude)'],
  noPlace: ['இடம் இல்லை', 'No location'],
  words: ['கல்வெட்டு வாசகம்', 'Words of the inscription'],
  about: ['கல்வெட்டுச் செய்தி', 'What it tells'],
  approve: ['ஏற்க', 'Approve'],
  hide: ['மறைக்க', 'Hide'],
  save: ['சேமிக்க', 'Save'],
  drop: ['நீக்கு', 'Delete'],
  undo: ['விட்டுவிடு', 'Undo changes'],
  sureDrop: ['கல்வெட்டை நீக்கவா?', 'Delete this inscription?'],
  sureOut: ['சேமிக்காத மாற்றங்கள் போய்விடும். வெளியேறவா?', 'Changes that are not saved will be lost. Log out?'],
  choose: ['பட்டியலில் ஒரு கல்வெட்டைத் தேர்ந்தெடுக்க', 'Choose an inscription from the list'],
  nothing: ['இங்கே எதுவும் இல்லை', 'Nothing here'],
  badPlace: ['இரண்டு எண்களும் வேண்டும். எடுத்துக்காட்டு: 10.78322, 79.13189', 'Both numbers are needed, such as 10.78322, 79.13189'],
  needName: ['பெயரும் வாசகமும் வேண்டும்', 'The name and the words are needed'],
  photo: ['கல்வெட்டின் படம்', 'Photo of the inscription'],
  larger: ['பெரிதாகப் பார்க்க', 'See it larger'],
  keepPhoto: ['பதிவிறக்குக', 'Download'],
  dropPhoto: ['படத்தை நீக்கு', 'Delete photo'],
  sureDropPhoto: ['படத்தை நீக்கவா? இதைத் திரும்பப் பெற முடியாது', 'Delete the photo? It cannot be brought back'],
  addPhoto: ['படம் சேர்க்க', 'Add a photo'],
  newPhoto: ['வேறு படம்', 'Other photo'],
  sureNewPhoto: ['இப்போதுள்ள படத்துக்குப் பதிலாக வேறு படம் வைக்கவா?', 'Put another photo in place of this one?'],
  noPicture: ['இந்தக் கோப்பைப் படமாகத் திறக்க முடியவில்லை', 'This file could not be opened as a picture'],
  photoFull: ['படங்களுக்கு இடம் இல்லை. பழைய படங்களை நீக்குக', 'No room for more photos. Delete some older ones'],
  credit: ['படம் எடுத்தவர் (படத்தின் கீழே தோன்றும்)', 'Photo credit (shown under the photo)'],
  saveCredit: ['பெயரைச் சேமிக்க', 'Save the credit'],
  needCredit: ['தளத்தில் காட்ட, படம் எடுத்தவர் பெயர் வேண்டும்', 'To show it on the site, write whose photo it is'],
  showPhoto: ['தளத்தில் காட்டுக', 'Show on the site'],
  hidePhoto: ['படத்தை மறைக்க', 'Hide the photo'],
  photoShown: ['இந்தப் படம் தளத்தில் தோன்றுகிறது', 'Visitors see this photo'],
  photoLater: ['கல்வெட்டை ஏற்ற பின் படமும் தளத்தில் தோன்றும்', 'Visitors will see it once the inscription is approved'],
  photoHidden: ['இந்தப் படம் தளத்தில் தோன்றவில்லை', 'Visitors do not see this photo'],
  mayTrain: ['வாசிப்பைப் பயிற்றுவிக்கவும் பயன்படுத்தலாம்', 'May also be used to train the scan reader'],
  notTrain: ['வாசிப்பைப் பயிற்றுவிக்க அல்ல', 'Not for training the scan reader'],
  // Notices on this device
  alerts: ['அறிவிப்புகள்', 'Notifications'],
  alertAsk: ['புதிய கல்வெட்டு வந்தால் இந்தக் கருவியில் தெரிவிக்கவா?', 'Tell this device when a new inscription comes in?'],
  alertOn: ['புதிய கல்வெட்டு வந்தால் இந்தக் கருவியில் அறிவிப்பு வரும்', 'This device is told when a new inscription comes in'],
  alertRefused: ['உலாவியின் அமைப்பில் அறிவிப்புக்கு அனுமதி தருக', 'Allow notifications in the browser settings'],
  alertNot: ['இந்த உலாவியில் அறிவிப்பு வராது. ஐபோனில்: பகிர் பொத்தான் → “முகப்புத் திரையில் சேர்”, பிறகு அங்கிருந்து திறக்க', 'No notifications in this browser. On an iPhone: Share button → “Add to Home Screen”, then open it from there'],
  turnOn: ['இயக்கு', 'Turn on'],
  turnOff: ['நிறுத்து', 'Turn off'],
  // Texts
  findText: ['உரை தேடுக', 'Find a text'],
  textsOne: ['உரை', 'text'],
  textsMany: ['உரைகள்', 'texts'],
  preview: ['தளத்தில் தெரிவது', 'On the site'],
  open: ['பக்கத்தைத் திற', 'Open the page'],
  first: ['பழையபடி', 'Original'],
  unsaved: ['சேமிக்கவில்லை', 'Not saved'],
  saved: ['சேமிக்கப்பட்டது', 'Saved'],
  empty: ['இதை வெறுமையாக விட முடியாது', 'This cannot be left empty'],
  long: ['மிக நீளமாக உள்ளது', 'Too long'],
  lines: ['ஒரே வரியில் எழுதுக', 'Write it on one line'],
  email: ['சரியான மின்னஞ்சல் முகவரி வேண்டும்', 'Not a proper email address'],
  link: ['https:// என்று தொடங்கும் இணைப்பு வேண்டும்', 'The link must begin with https://'],
  // Views
  page: ['பக்கம்', 'Page'],
  file: ['கோப்பு', 'File'],
  times: ['முறை', 'Times'],
  total: ['மொத்தம்', 'Total'],
  countNote: ['பல பக்கங்களைப் பார்த்தவரும் மொத்தத்தில் ஒருவராகவே எண்ணப்படுவார்', 'Someone who saw several pages counts as one visitor in the total'],
  tally: ['எண்ணிக்கை', 'Totals'],
  insights: ['பார்வையாளர் விவரங்கள்', 'Visitor details'],
  latest: ['அண்மை வருகைகள்', 'Latest visits'],
  seenTimes: ['பார்வைகள், கடந்த 30 நாட்களில்', 'views in the last 30 days'],
  byDay: ['நாள் வாரியாக', 'Day by day'],
  byHour: ['எந்த நேரத்தில் (இந்திய நேரம்)', 'Time of day (Indian time)'],
  from: ['வந்த தளம்', 'From'],
  noWhere: ['ஊர் தெரியவில்லை', 'Place unknown'],
  noWhereYet: ['இணையத் தளத்தில் மட்டுமே ஊர் தெரியும்; வைஃபையில் தெரியாது', 'Known only on the online site, not on the Wi‑Fi one'],
  noneYet: ['இன்னும் இல்லை', 'None yet'],
  noVisits: ['இன்னும் வருகை இல்லை', 'No visits yet'],
  showMore: ['மேலும் காட்டுக', 'Show more'],
  codeNote: ['வலப்பக்கக் குறியீடு ஓர் உலாவியை மற்றொன்றிலிருந்து பிரித்துக் காட்டும்; அது யார் என்று சொல்லாது', 'The code at the right tells one browser from another, not who it is'],
  visitNote: ['பட்டைகள் பார்வையாளர்களின் எண்ணிக்கை. ஊர் என்பது இணைய இணைப்பை வைத்த கணிப்பு. நிர்வாகிகளின் வருகையும், பதிவு வேண்டாம் என்றவர்களும் இதில் இல்லை', 'Bars count visitors. The place is a guess from the internet connection. Admins, and people who chose not to be recorded, are not included'],
  // Admins
  adminNote: ['புதிய நிர்வாகியைச் சேர்ப்பதும் கடவுச்சொல்லை மாற்றுவதும் கணினியின் டெர்மினலில் மட்டுமே', 'Adding an admin or changing a password is done only in the terminal of the computer'],
  you: ['நீங்கள்', 'You'],
  since: ['சேர்ந்த நாள்', 'Since'],
  visitor: ['பார்வையாளர்', 'A visitor'],
  // What went wrong
  offline: ['இணைப்பு இல்லை. சற்றுப் பின் முயலுக', 'No connection. Try again shortly'],
  many: ['பல முறை முயன்றுவிட்டீர்கள். சற்று நேரம் கழித்து முயலுக', 'Too many tries. Wait a while and try again'],
  changed: ['இதை வேறொருவர் இப்போது மாற்றியுள்ளார். உங்களுடையதை வைக்க மீண்டும் சேமிக்க', 'Someone else has just changed this. Save again to keep yours'],
  gone: ['இந்தக் கல்வெட்டு இப்போது இல்லை', 'This inscription is no longer there'],
  failed: ['சேமிக்க முடியவில்லை. மீண்டும் முயலுக', 'It did not work. Try again'],
}

const PAGE_NAMES = {
  home: ['முகப்பு', 'Home'], menu: ['பட்டி', 'Menu'], enter: ['எழுத்துரு', 'Font'], learn: ['கற்க', 'Learn'], practice: ['பயிற்சி', 'Practice'],
  about: ['அறிமுகம்', 'About'], download: ['பதிவிறக்கம்', 'Download'], contact: ['தொடர்புக்கு', 'Contact'], scan: ['கல்வெட்டு வாசிப்பு', 'Scan'],
  map: ['கல்வெட்டு வரைபடம்', 'Map'], mark: ['எழுத்துத் திருத்தம்', 'Letter marking'], temple: ['கல்வெட்டு இடங்கள்', 'Send an inscription'],
  volunteer: ['கல்வெட்டு சேர்க்க', 'Volunteers'], privacy: ['தனியுரிமைக் கொள்கை', 'Privacy policy'],
}
const PART_NAMES = {
  city: ['ஊர்', 'Town'], country: ['நாடு', 'Country'], source: ['எங்கிருந்து வந்தார்கள்', 'Where they came from'], device: ['கருவி', 'Device'],
  browser: ['உலாவி', 'Browser'], system: ['இயங்குதளம்', 'System'], language: ['உலாவியின் மொழி', 'Browser language'], screen: ['திரை அளவு', 'Screen size'],
}
const DEVICES = { phone: ['கைபேசி', 'Phone'], tablet: ['டேப்லெட்', 'Tablet'], computer: ['கணினி', 'Computer'] }
const FILE_NAMES = {
  image: ['எழுத்துப் படம்', 'Letter picture'], manual: ['எழுத்துரு கையேடு', 'Font manual'], cards: ['எழுத்து அட்டைகள்', 'Letter cards'],
  asked: ['எழுத்துரு கேட்டவர்கள்', 'Asked for the font'],
}
const DEEDS = {
  begun: ['தரவுத்தளம் தொடங்கியது', 'Database begun'], login: ['உள்நுழைந்தார்', 'Logged in'], sent: ['கல்வெட்டு அனுப்பினார்', 'Sent an inscription'],
  added: ['கல்வெட்டு சேர்த்தார்', 'Added an inscription'], edited: ['திருத்தினார்', 'Edited'], approved: ['ஏற்றார்', 'Approved'],
  hidden: ['மறைத்தார்', 'Hid'], deleted: ['நீக்கினார்', 'Deleted'], photo: ['படத்தை நீக்கினார்', 'Deleted the photo of'],
  photoNew: ['படம் சேர்த்தார்', 'Added a photo to'], photoShow: ['படத்தைத் தளத்தில் காட்டினார்', 'Showed the photo of'], photoHide: ['படத்தை மறைத்தார்', 'Hid the photo of'], texts: ['பக்க உரையை மாற்றினார்', 'Changed the texts of'],
}

const pick = (all, i) => Object.fromEntries(Object.entries(all).map(([key, both]) => [key, both[i]]))
const both = [0, 1].map((i) => ({ ...pick(BOTH, i), pages: pick(PAGE_NAMES, i), files: pick(FILE_NAMES, i), deeds: pick(DEEDS, i), parts: pick(PART_NAMES, i), devices: pick(DEVICES, i) }))
export const WORDS = { ta: both[0], en: both[1] }

export const wentWrong = (w, { status }) => ({ 0: w.offline, 429: w.many, 409: w.changed, 404: w.gone, 413: w.long })[status] ?? w.failed
