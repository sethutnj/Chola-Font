import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import logo from './assets/logo.png'
import Lamp from './Lamp.jsx'
import Art from './temple/Art.jsx'
import Lens from './temple/Lens.jsx'
import LiveMap from './temple/LiveMap.jsx'
import { Badge, Peek, Scene, Thumb } from './temple/Picture.jsx'
import Reader from './temple/Reader.jsx'
import LineSign from './temple/LineSign.jsx'
import Model from './temple/Model.jsx'
import { stops, useSheet } from './temple/sheet.js'
import { useSlide } from './temple/slide.js'
import SearchPlace from './temple/SearchPlace.jsx'
import Timeline from './temple/Timeline.jsx'
import { agesOf, ofAge } from './temple/age.js'
import { TINTS } from './temple/badges.js'
import { KOVIL, PEEK, WHOLE } from './temple/campus.js'
import { loadGround } from './temple/ground.js'
import { reignsOf } from './temple/kin.js'
import Chips from './temple/Chips.jsx'
import { LINES, withNew } from './temple/kings.js'
import { ABOVE, FITS, lensSize } from './temple/lens.js'
import { firstLetter } from './temple/letters.js'
import { readCode } from './temple/number.js'
import { VAGUE, apart, distances, follow, metres } from './temple/near.js'
import { byTemple, insideOf, peekOf, thumbOf, wholeOf } from './temple/plans.js'
import { KNOWN } from './temple/known.js'
import { hasStore, readPlaces } from './temple/store.js'
import { useTypingFit } from './useTypingFit.js'
import { text } from './texts.js'

// The heart of the Chola land, where the map opens
const TEMPLE = [10.7828, 79.1318]
const CLOSE = 18

// The towns by which places are told
const CITIES = [
  ['தஞ்சாவூர்', 'இராசராசனின் தலைநகர்', [10.786, 79.1381]],
  ['கங்கைகொண்ட சோழபுரம்', 'இராசேந்திரனின் தலைநகர்', [11.2062, 79.4503]],
  ['தாராசுரம்', 'ஐராவதேஸ்வரர் கோயில்', [10.9514, 79.3569]],
  ['கும்பகோணம்', 'கோவில் நகரம்', [10.9604, 79.3821]],
  ['திருவாரூர்', 'தியாகராஜர் கோயில்', [10.7667, 79.6352]],
  ['நாகப்பட்டினம்', 'சோழர் துறைமுகம்', [10.7672, 79.8449]],
  ['சிதம்பரம்', 'நடராசர் கோயில்', [11.3995, 79.6909]],
].map(([name, about, at]) => ({ name, about, at }))

const SEE = 'வரைபடத்தில் காண்க'
// The towns whose temples can be listed alone, and how far around them, in metres
const AROUND = 15000
const TOWNS = CITIES.filter(({ name }) => ['தஞ்சாவூர்', 'கும்பகோணம்', 'திருவாரூர்', 'நாகப்பட்டினம்', 'சிதம்பரம்'].includes(name))
const BIG = { name: KOVIL, at: [10.7826, 79.1314], icon: 'temple', sub: 'தஞ்சாவூர்' }
const counted = (many) => (many === 1 ? '1 கல்வெட்டு உள்ளது' : `${many} கல்வெட்டுகள் உள்ளன`)
const KINDS = { stone: 'கல்வெட்டு', temple: 'கோவில்', king: 'மன்னர்' }
const NONE = []
// The kings of every other family
const OTHERS = { line: 'other', name: 'பிற' }
const TABS = [
  ['stone', 'கல்வெட்டுகள்'],
  ['temple', 'கோவில்கள்'],
  ['king', 'மன்னர்கள்'],
]

/** Which town a place is in, or how far from the nearest one */
const beside = (at) => {
  const [{ place, far }] = distances(CITIES, { at })
  return far < 3000 ? place.name : `${place.name} · ${metres(far)}`
}

/** The inscription a shared link leads to: #/map/<its number>, or in older links its id */
const linked = () => window.location.hash.match(/^#\/map\/([\w-]{1,64})$/)?.[1]

/** Every kept inscription as a point on a map over the whole page, with the temples and towns around it */
export default function MapPage({ onBack }) {
  const [places, setPlaces] = useState([])
  const [show, setShow] = useState({ places: CITIES.slice(0, 5).map((c) => c.at), close: 12, key: 0 })
  const bring = (list, close = CLOSE) => setShow((s) => ({ places: list, close, key: s.key + 1 }))
  const touched = useRef(false)
  const [holy, setHoly] = useState([])
  useEffect(() => {
    let open = true
    readPlaces().then((all) => {
      if (!open) return
      setPlaces(all)
      if (follows(all)) return
      const marked = all.filter((p) => p.at)
      if (marked.length && !touched.current) bring(marked.map((p) => p.at), 11)
    })
    loadGround().then(
      (ground) => open && setHoly(ground.holy),
      () => {},
    )
    return () => {
      open = false
    }
  }, [])

  // The phone's place, asked for only by the button. It stays on the phone
  const phone = useRef(null)
  const [here, setHere] = useState(null)
  const [state, setState] = useState('') // '', seeking, found, refused, closed
  const [asked, setAsked] = useState(false)
  useEffect(() => () => phone.current?.stop(), [])
  // The town searched for, until the phone's own place is asked for again
  const [found, setFound] = useState(null)
  const [fresh, setFresh] = useState(0) // empties the search field
  const seek = () => {
    touched.current = true
    setWithin(false)
    carded.current = low.current = false
    if (opened) close()
    setFound(null)
    setChosen(null)
    setRuler(null)
    setTown(null)
    setFresh((n) => n + 1)
    // Browsers tell the place only to a safe address
    if (!window.isSecureContext) return setState('closed')
    setAsked(true)
    if (here) return
    phone.current?.stop()
    setState('seeking')
    const mine = follow(() => {
      const now = mine.here()
      if (now) setHere(now)
      setState(now ? 'found' : mine.refused() ? 'refused' : 'seeking')
    })
    phone.current = mine
  }
  const from = found ?? here
  const [tab, setTab] = useState('stone')
  // Among the inscriptions only those of some years, in the list and on the map. The handles move ahead, the map follows
  const ages = useMemo(() => agesOf(places), [places])
  const [span, setSpan] = useState(null)
  const late = useDeferredValue(span)
  const aged = useMemo(() => (late && tab === 'stone' ? ofAge(places, late) : places), [places, late, tab])
  // From afar a temple is one mark for all its inscriptions; near by each stands on its own place
  const homes = useMemo(() => byTemple(aged, holy, BIG), [aged, holy])
  const counts = useMemo(() => Object.fromEntries(homes.map(({ temple, stones }) => [temple.name, stones.length])), [homes])
  const stones = useMemo(() => homes.flatMap((home) => home.stones), [homes])
  // The temples of one town only, or of the whole land
  const [town, setTown] = useState(null)
  const towns = useMemo(
    () => TOWNS.map((c) => ({ ...c, holy: distances(holy, c).filter(({ far }) => far < AROUND) })).filter((c) => c.holy.length),
    [holy],
  )
  // The kings of one family only, or all
  const [line, setLine] = useState(null)
  // The inscriptions of each king, and the king whose own are open in the list and alone on the map
  const { all: reigns, more } = useMemo(() => reignsOf(places), [places])
  // A king who is not among ours comes by himself with his first inscription
  const allKings = useMemo(() => withNew(more), [more])
  const ofLine = (name) => allKings.filter((king) => !name || king.line === name)
  const kings = useMemo(() => ofLine(line), [allKings, line])
  const [ruler, setRuler] = useState(null)
  // The nearest first, and last those whose place is not marked
  const all = useMemo(() => {
    const every = aged.map((p) => stones.find(({ id }) => id === p.id) ?? p)
    const near = from ? distances(every, from) : every.filter((p) => p.at).map((place) => ({ place }))
    return [...near, ...every.filter((p) => !p.at).map((place) => ({ place }))]
  }, [aged, stones, from])
  const rows = useMemo(() => {
    if (tab === 'king') return kings.map((king) => ({ ...king, close: 12 }))
    if (tab === 'temple') {
      const all = towns.find((c) => c.name === town)?.holy ?? distances(holy, from ?? { at: TEMPLE }).slice(0, 25)
      return all
        .map(({ place, far }) => ({ ...place, icon: 'temple', close: 13.4, sub: town ? `${town} · ${metres(far)}` : from ? metres(far) : beside(place.at) }))
    }
    return all.map(({ place, far }) => ({
      ...place,
      icon: 'stone',
      close: CLOSE,
      sub: !place.at
        ? 'இடம் இன்னும் குறிக்கவில்லை'
        : place.rough
          ? `${place.where} · தோராயமான இடம்`
          : far === undefined
            ? (place.where ?? SEE)
            : metres(far),
    }))
  }, [tab, holy, from, town, towns, all, kings])

  // What a row and its point show: a temple in the list from above; else the first letter of the name,
  // each with a colour of its own. A temple with one inscription bears the letter of that one, with more its own
  const pictures = useMemo(() => {
    // Three on each time, so that the rows and points beside one another differ
    const tints = new Map(places.map(({ id }, i) => [id, (i * 3) % TINTS]))
    const letter = ({ id, name, tint }) => ({ letter: firstLetter(name), tint: tint ?? tints.get(id) ?? 0 })
    return (row) => {
      if (row.coin) return { tint: row.tint }
      if (row.many) {
        const { stones } = homes.find(({ temple }) => temple.name === row.name)
        return letter(stones.length === 1 ? stones[0] : row)
      }
      return (row.icon === 'temple' && thumbOf(row)) || letter(row)
    }
  }, [homes, places])

  // Once per press: the phone with the nearest inscriptions; one far away would show the whole country
  useEffect(() => {
    if (!asked || !here || found) return
    setAsked(false)
    const by = distances(places, here)
      .slice(0, 3)
      .filter(({ far }, i) => far < 3000 || (i === 0 && far < 100000))
    bring([here.at, ...by.map(({ place }) => place.at)])
  }, [asked, here, found])

  const side = useRef(null)
  const panel = useRef(null)
  const { level, setLevel, hold } = useSheet(panel)
  const tall = level === 2
  // The open list goes down again, a folded one stays so
  const fold = () => setLevel((n) => Math.min(n, 1))

  // { id for an inscription, name, at, sub }: it has a card on the map
  const [chosen, setChosen] = useState(null)
  const [opened, setOpened] = useState(null)
  const full = places.find((p) => p.id === opened)
  // The same map goes up to the temple, where its layout and its inscriptions show
  const [within, setWithin] = useState(false)
  const enter = (temple, many) => {
    setChosen(null)
    setWithin(true)
    if (many) setTab('stone')
    carded.current = false
    low.current = true
    bring(temple.name === KOVIL ? WHOLE : temple.plan ? wholeOf(temple) : (homes.find((home) => home.temple.name === temple.name)?.stones.map((p) => p.at) ?? [temple.at]), temple.plan || many || temple.name === KOVIL ? 20 : 17)
  }
  // The phone's own back button closes the inscription, not the map
  const isFull = Boolean(full)
  useEffect(() => {
    if (isFull && !history.state?.full) history.pushState({ full: true }, '')
  }, [isFull])
  useEffect(() => {
    const back = () => {
      if (history.state?.full) return
      setOpened(null)
      fold()
      setChosen((c) => (c?.id ? null : c))
    }
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [])
  const close = () => {
    setOpened(null)
    fold()
    if (history.state?.full) history.back()
  }

  // Opens the one of the link, once the inscriptions are there, or when another link is followed on the open map
  const follows = (all) => {
    const place = all.find(({ id, no }) => linked() && (id === linked() || no === readCode(linked())))
    if (!place) return false
    touched.current = true
    setSpan(null)
    setChosen({ ...place, icon: 'stone', sub: KINDS.stone })
    setOpened(place.id)
    if (place.at) bring([place.at])
    return true
  }
  useEffect(() => {
    const go = () => follows(places)
    window.addEventListener('hashchange', go)
    return () => window.removeEventListener('hashchange', go)
  }, [places])

  const marked = useMemo(() => aged.filter((p) => p.at), [aged])
  const marks = useMemo(() => {
    // Among the kings only one that is being read
    const others = marked.filter((p) => !stones.some(({ id }) => id === p.id) && (tab !== 'king' || p.id === opened))
    const near = homes.flatMap(({ temple: { plan }, stones }) => stones.map((p) => ({ ...p, seen: 'near', from: insideOf(plan) })))
    // Among the temples it is drawn already, and among the kings it would hide their coins
    const far = tab === 'stone' ? homes.map((home) => ({ ...home.temple, id: home.temple.name, many: home.stones.length, seen: 'far', from: insideOf(home.temple.plan) })) : []
    const own = (ruler && reigns.get(ruler)?.filter((p) => p.at)) ?? []
    // Of one king: each of his inscriptions, from afar too, in place of the capitals
    if (own.length) return own
    const coins = tab === 'king' ? kings.filter(({ name, at }) => at && (!ruler || name === ruler)).map((king) => ({ ...king, id: king.name })) : []
    return [...others, ...near, ...far, ...coins]
  }, [marked, homes, stones, tab, kings, ruler, reigns, opened])
  const ofTemple = (name) => {
    const temple = homes.find((home) => home.temple.name === name)?.temple
    return temple && { ...temple, icon: 'temple', sub: temple.sub ?? beside(temple.at) }
  }
  const carded = useRef(false)
  // Whether that card is the lens over several inscriptions
  const lensed = useRef(false)
  // On short screens the list folds down to its buttons for a card, and for a temple seen from above
  const low = useRef(false)
  // Which others the one being read leads on to: of its king, of its temple, or all
  const [by, setBy] = useState('all')
  const choose = (row, near, others) => {
    // One of another time, from the search or from another inscription: all are shown again
    if (row.id && !aged.some(({ id }) => id === row.id)) setSpan(null)
    // As it was come upon
    if (row.id) setBy(others ?? (ruler ? 'king' : within || tab === 'temple' || chosen?.group ? 'temple' : 'all'))
    carded.current = low.current = !row.id
    lensed.current = Boolean(row.group)
    setWithin(false)
    touched.current = true
    fold()
    // Only his own inscriptions leave the king open
    if (!row.id && !row.group) setRuler(null)
    setChosen(row)
    // An inscription is read at once, beside its point; the others get a card
    if (row.id) setOpened(row.id)
    else if (opened) close()
    if (row.at) bring([row.at], near)
  }
  // A king with inscriptions shows them, below his name and on the map; pressed again, or without any, it is the capitals
  const reign = (king, found) => {
    const own = reigns.get(king.name)
    if (!own.length) return choose(king, king.close)
    const shut = ruler === king.name && !found
    touched.current = true
    if (opened) close()
    setChosen(null)
    setWithin(false)
    carded.current = low.current = false
    setRuler(shut ? null : king.name)
    setLevel(1)
    const at = own.filter((p) => p.at).map((p) => p.at)
    if (shut) bring(kings.map((one) => one.at).filter(Boolean), 12)
    else if (at.length) bring(at)
    else if (king.at) bring([king.at], 12)
  }
  // Several inscriptions beside one another: a lens over them, or closer when they are too many or far apart
  const open = ({ key, ids, at }) => {
    const all = ids.map((id) => marks.find((p) => p.id === id)).filter(Boolean)
    setWithin(false)
    // In different towns: closer, till they part
    if (all.some((p) => apart(p.at, at) > 400)) {
      setChosen(null)
      return bring(all.map((p) => p.at))
    }
    if (all.length <= FITS || all.every((p) => apart(p.at, at) < 6)) return choose({ name: key, group: all, at }, 'same')
    setChosen(null)
    bring(all.map((p) => p.at), 21)
  }
  // Another kind: the open card goes, and the kings come into view together
  const turn = (name) => {
    setLevel((n) => Math.max(n, 1))
    setTab(name)
    setRuler(null)
    setChosen(null)
    setWithin(false)
    carded.current = low.current = false
    if (name !== 'king') return
    touched.current = true
    bring(ofLine(line).map(({ at }) => at).filter(Boolean), 12)
  }
  // Sideways a finger on the list turns to the next kind
  useSlide(panel, { what: '.map-list', at: TABS.findIndex(([name]) => name === tab), count: TABS.length, onTurn: (i) => turn(TABS[i][0]) })
  // The years are chosen: those come into view together
  const settled = useRef(null)
  const gather = () => {
    settled.current = true
    setChosen(null)
    setWithin(false)
    carded.current = low.current = false
  }
  useEffect(() => {
    if (!settled.current || late !== span) return
    settled.current = false
    touched.current = true
    const at = marked.map((p) => p.at)
    if (at.length) bring(at, 12)
  })
  const page = useRef(null)
  useTypingFit(page)
  useEffect(() => {
    panel.current?.querySelector('.is-chosen')?.scrollIntoView({ block: 'nearest' })
  }, [chosen, ruler])

  // How much of the map the panels cover: its left side, or on upright screens its foot. Their own sizes are
  // asked for, since they may still be sliding in
  const resting = useRef(level)
  resting.current = level
  const pads = () => {
    const left = side.current
    const all = left.parentElement
    const high = all.clientHeight
    // A card with its picture stands above its place: the picture, the words and the mark
    const need = carded.current ? (lensed.current ? lensSize(high) + ABOVE + 10 : (high < 700 ? 84 : 116) + 92 + 70) + 10 : 0
    // The reading covers the map; its point waits in the middle for the way back
    if (left.offsetWidth < all.clientWidth * 0.6) {
      return { left: left.offsetLeft + left.offsetWidth, right: carded.current && high < 700 ? 122 : 60, top: Math.max(high * 0.2, 2 * need - high), bottom: 0 }
    }
    const field = left.querySelector('.map-search')
    const under = left.offsetTop + field.offsetTop + field.offsetHeight
    const folded = low.current && parseFloat(getComputedStyle(panel.current).getPropertyValue('--low'))
    // Where it will come to rest, not how far it has slid
    const foot = parseFloat(getComputedStyle(panel.current).paddingBottom) || 0
    const bottom = folded ? folded + foot : stops(high, foot)[Math.min(resting.current, 1)]
    const middle = Math.min(under + need, high - bottom - 16)
    return { left: 0, right: 46, top: Math.max(under + 60, 2 * middle - (high - bottom)), bottom }
  }

  // The others of the one being read, each with the temple or the town it is in
  const onward = useMemo(() => {
    if (!full) return null
    const has = (list) => list.some(({ id }) => id === full.id)
    const told = (p) => ({ ...p, where: homes.find(({ stones }) => stones.some(({ id }) => id === p.id))?.temple.name ?? (p.at ? beside(p.at) : '') })
    return {
      king: ([...reigns.values()].find(has) ?? NONE).map(told),
      temple: (homes.find(({ stones }) => has(stones))?.stones ?? NONE).map(told),
      all: all.map(({ place }) => told(place)),
    }
  }, [full, homes, reigns, all])

  let says = ''
  if (state === 'closed') says = 'உங்கள் இருப்பிடம் https முகவரியில் மட்டுமே தெரியும்'
  else if (state === 'refused') says = 'இருப்பிடத்துக்கு அனுமதி இல்லை. உலாவியின் அமைப்பில் அனுமதி தந்து மீண்டும் முயலுக'
  else if (state === 'seeking') says = 'இருப்பிடம் தேடுகிறது…'
  else if (here?.off > VAGUE) says = `இருப்பிடம் தெளிவாக இல்லை (±${metres(here.off)}). திறந்த வெளியில் சற்று நிற்க`
  const near = town && tab === 'temple' ? `${town} கோவில்கள்` : found ? `${found.name} அருகில்` : here ? 'உங்கள் அருகில்' : ''

  const inside = homes.find(({ temple }) => temple.name === chosen?.name)?.stones ?? NONE
  const { plan: layout, spot } = (chosen?.icon === 'temple' && holy.find(({ name }) => name === chosen.name)) || {}
  const card = useMemo(
    () =>
      chosen &&
      !chosen.id &&
      (chosen.group
        ? {
            at: chosen.at,
            lens: true,
            content: (
              <Lens
                stones={chosen.group}
                size={lensSize(page.current.clientHeight)}
                pictures={pictures}
                onChoose={(stone) => choose({ ...stone, icon: 'stone', sub: KINDS.stone }, 'same')}
                onClose={() => setChosen(null)}
              />
            ),
          }
        : {
            at: chosen.at,
            above: marks.some(({ id }) => id === chosen.name),
            content: (
              <>
                {chosen.name === KOVIL ? (
                  <Peek {...PEEK} marks={inside} />
                ) : layout ? (
                  <Peek {...peekOf({ plan: layout })} marks={inside} />
                ) : spot ? (
                  <Peek {...peekOf({ plan: spot })} marks={NONE} spot={spot} />
                ) : (
                  <Scene kind={chosen.icon} coin={chosen.coin} />
                )}
                <p>
                  {chosen.name}
                  {chosen.sub && <small>{chosen.sub}</small>}
                  {/* The whole card leads into the temple on the map */}
                  {inside.length || layout || spot || chosen.name === KOVIL ? (
                    <button type="button" className="map-enter" onClick={() => enter({ ...chosen, plan: layout }, inside.length)}>
                      {inside.length ? counted(inside.length) : spot ? 'இடத்தைக் காண்க' : 'கோவிலைக் காண்க'}
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  ) : (
                    <i>{KINDS[chosen.icon]}</i>
                  )}
                </p>
                <button type="button" className="map-shut" aria-label="மூடுக" onClick={() => setChosen(null)}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M7 7l10 10M17 7L7 17" />
                  </svg>
                </button>
              </>
            ),
          }),
    [chosen, inside, layout, spot, pictures],
  )

  return (
    <>
      <section className="map-page" ref={page}>
        <h1>கல்வெட்டு வரைபடம்</h1>
        <LiveMap
          marks={marks}
          pictures={pictures}
          counts={counts}
          here={here}
          found={found}
          chosen={chosen?.id ?? chosen?.name}
          show={show}
          card={card}
          holy={tab === 'temple'}
          pads={pads}
          onChoose={(id) => {
            const king = rows.find((r) => r.icon === 'king' && r.name === id)
            if (king && reigns.get(id).length && ruler !== id) return reign(king)
            choose(ofTemple(id) ?? king ?? { ...marks.find((p) => p.id === id), icon: 'stone', sub: 'கல்வெட்டு' }, 'same')
          }}
          onGroup={open}
          onTemple={(temple) => (temple ? choose({ ...temple, icon: 'temple', sub: beside(temple.at) }, 'same') : setChosen(null))}
        >
          {(zoom) => (
            <div className={`map-side${[' is-low', '', ' is-tall'][level]}${full ? ' is-reading' : ''}${within || (chosen && !chosen.id) ? ' has-card' : ''}`} ref={side}>
              <button type="button" className={`map-place${here ? ' is-chosen' : ''}`} onClick={seek}>
                <Model name="here" />
                <span>
                  <small>{found && !here ? 'தேடிய இடம்' : 'உங்கள் இருப்பிடம்'}</small>
                  {found?.name ?? (here ? 'கண்டறியப்பட்டது' : 'என் அருகில் காண்க')}
                </span>
              </button>
              <SearchPlace
                key={fresh}
                places={places}
                kings={allKings}
                reigns={reigns}
                pictures={pictures}
                onFind={(town) => {
                  touched.current = true
                  if (town.icon === 'king') {
                    setTab('king')
                    setLine(null)
                    return reign(town, true)
                  }
                  setRuler(null)
                  fold()
                  if (town.id) return choose({ ...town, icon: 'stone', sub: 'கல்வெட்டு' }, CLOSE)
                  if (town.name === KOVIL) return choose(BIG, 13.4)
                  // A temple shows its card at once
                  const temple = holy.find(({ name, at }) => name === town.name && Math.abs(at[0] - town.at[0]) < 0.02)
                  if (temple) {
                    setTab('temple')
                    setTown(null)
                    return choose({ ...temple, icon: 'temple', sub: beside(temple.at) }, 13.4)
                  }
                  if (opened) close()
                  setChosen(null)
                  setWithin(false)
                  carded.current = low.current = false
                  setFound(town)
                  setTown(null)
                  bring([town.at], town.close)
                }}
                onClear={() => setFound(null)}
              />
              <div className="map-tools">
                <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
                  © OpenStreetMap
                </a>
                <button type="button" className="map-locate" aria-label="என் இருப்பிடம்" onClick={seek}>
                  <Art name="here" />
                </button>
                <div className="map-zoom">
                  <button type="button" aria-label="பெரிதாக்க" onClick={() => zoom(1)}>
                    +
                  </button>
                  <button type="button" aria-label="சிறிதாக்க" onClick={() => zoom(-1)}>
                    −
                  </button>
                </div>
              </div>
              <div className="map-panel" ref={panel}>
                <button
                  type="button"
                  className="map-handle"
                  aria-label={tall ? 'பட்டியலைச் சுருக்குக' : 'பட்டியலை விரிக்க'}
                  aria-expanded={tall}
                  {...hold}
                />
                <h2 className="map-first">{text('map.near')}</h2>
                <div className="map-tabs">
                  <button type="button" className={`map-near${here ? ' is-chosen' : ''}`} onClick={seek}>
                    <Model name="here" />
                    என் அருகில்
                  </button>
                  {TABS.map(([name, label]) => (
                    <button key={name} type="button" aria-pressed={tab === name} onClick={() => turn(name)}>
                      <Model name={name} />
                      {label}
                    </button>
                  ))}
                </div>
                {tab === 'temple' && towns.length > 0 && (
                  <Chips>
                    {[{ name: null, holy }, ...towns].map(({ name, at, holy: { length } }) => (
                      <button
                        key={name ?? ''}
                        type="button"
                        aria-pressed={town === name}
                        onClick={(event) => {
                          event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
                          setTown(name)
                          setChosen(null)
                          touched.current = true
                          if (at) bring([at], 12)
                        }}
                      >
                        {name ?? 'அனைத்தும்'} <small>{length}</small>
                      </button>
                    ))}
                  </Chips>
                )}
                {tab === 'king' && (
                  <Chips>
                    {[{ line: null, name: 'அனைத்தும்' }, ...LINES, ...(allKings.some((king) => king.line === 'other') ? [OTHERS] : [])].map((l) => (
                      <button
                        key={l.name}
                        type="button"
                        aria-pressed={line === l.line}
                        onClick={(event) => {
                          event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
                          setLine(l.line)
                          setRuler(null)
                          setChosen(null)
                          touched.current = true
                          const all = ofLine(l.line).map(({ at }) => at).filter(Boolean)
                          if (all.length) bring(all, 12)
                        }}
                      >
                        {l.line && l !== OTHERS && <LineSign line={l.line} />}
                        {l.name}
                      </button>
                    ))}
                  </Chips>
                )}
                {says && (
                  <p className="map-says" role="status">
                    {says}
                  </p>
                )}
                {!says && <h2 className={near ? 'is-near' : undefined}>{tab === 'king' && line ? `${[...LINES, OTHERS].find((l) => l.line === line).name} மன்னர்கள்` : (tab !== 'king' && near) || text(`map.${tab}`)}</h2>}
                {tab === 'stone' && ages && <Timeline ages={ages} span={span} many={span ? ofAge(places, span).length : places.length} onSpan={setSpan} onDone={gather} />}
                {tab === 'stone' && span && !rows.length && <p className="map-says">இந்தக் காலத்தில் கல்வெட்டு இல்லை</p>}
                <ul key={tab} className={`map-list${tab === 'temple' ? ' is-temples' : tab === 'king' ? ' is-kings' : ''}`} tabIndex={0} aria-label={text(`map.${tab}`)}>
                  {rows.map((row) => (
                    <li
                      key={row.id ?? `${row.name}${row.at}`}
                      className={(!row.text && chosen?.name === row.name) || (row.icon === 'king' && ruler === row.name) ? 'is-chosen' : undefined}
                    >
                      <button
                        type="button"
                        className={row.line && `is-${row.line}`}
                        aria-expanded={row.icon === 'king' && reigns.get(row.name).length ? ruler === row.name : undefined}
                        onClick={() => (row.icon === 'king' ? reign(row) : choose(row.sub === SEE ? { ...row, sub: KINDS[row.icon] } : row, row.close))}
                      >
                        {row.coin ? <img className="king-coin" src={row.coin} alt="" /> : pictures(row).letter ? <Badge {...pictures(row)} /> : <Thumb {...pictures(row)} />}
                        <span>
                          {row.name}
                          <small>{row.sub}</small>
                          {row.icon === 'king' && reigns.get(row.name).length > 0 && <em>{reigns.get(row.name).length === 1 ? '1 கல்வெட்டு' : `${reigns.get(row.name).length} கல்வெட்டுகள்`}</em>}
                        </span>
                        {tab === 'stone' && (
                          <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M9 5l7 7-7 7" />
                          </svg>
                        )}
                      </button>
                      {row.icon === 'king' && ruler === row.name && (
                        <ul className="map-reign" aria-label={`${row.name}: கல்வெட்டுகள்`}>
                          {reigns.get(ruler).map((p) => (
                            <li key={p.id}>
                              <button type="button" onClick={() => choose({ ...p, icon: 'stone', sub: KINDS.stone }, CLOSE)}>
                                <Badge {...pictures(p)} />
                                <span>
                                  {p.name}
                                  <small>{p.at ? (homes.find((home) => home.stones.some(({ id }) => id === p.id))?.temple.name ?? beside(p.at)) : 'இடம் இன்னும் குறிக்கவில்லை'}</small>
                                </span>
                                <svg viewBox="0 0 24 24" aria-hidden="true">
                                  <path d="M9 5l7 7-7 7" />
                                </svg>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
              {full && (
                <Reader
                  place={stones.find(({ id }) => id === full.id) ?? full}
                  sub={rows.find(({ id }) => id === full.id && full.at)?.sub.replace(SEE, KINDS.stone) ?? KINDS.stone}
                  temple={homes.find((home) => home.stones.some(({ id }) => id === full.id))?.temple.name ?? ''}
                  shared={hasStore() || KNOWN.some(({ id }) => id === full.id)}
                  onward={{
                    lists: onward,
                    by,
                    onBy: setBy,
                    pictures,
                    onGo: (other, among) => {
                      // Beyond the open king the map shows the others too
                      if (ruler && !reigns.get(ruler).some(({ id }) => id === other.id)) setRuler(null)
                      choose({ ...places.find(({ id }) => id === other.id), icon: 'stone', sub: KINDS.stone }, CLOSE, among)
                    },
                  }}
                  onClose={() => {
                    setChosen(null)
                    close()
                  }}
                />
              )}
            </div>
          )}
        </LiveMap>
        <header className="map-top">
          <a href="#/">
            <img src={logo} alt="மதில்" />
          </a>
          <button type="button" className="map-back" aria-label="பின் செல்க" onClick={() => (opened ? history.back() : onBack())}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <Lamp />
        </header>
      </section>
    </>
  )
}
