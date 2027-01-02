import { useState } from 'react'
import { day } from './Stones.jsx'

const SHOWN = ['city', 'country', 'source', 'device', 'browser', 'system', 'language', 'screen']
const number = (n) => n.toLocaleString('en-IN')

const namer = (lang, type) => {
  const names = new Intl.DisplayNames([lang], { type })
  return (code) => {
    try {
      return names.of(code) ?? code
    } catch {
      return code
    }
  }
}

/** A column for each day or hour; its number shows when pointed at, and is read out in the list beneath */
function Columns({ title, rows, ends }) {
  const most = Math.max(1, ...rows.map(({ times }) => times))
  return (
    <section className="ad-card ad-columns">
      <h2>{title}</h2>
      <svg viewBox={`0 0 ${rows.length * 10} 60`} preserveAspectRatio="none" role="img" aria-label={`${title}: ${rows.filter((r) => r.times).map((r) => `${r.label} ${r.times}`).join(', ')}`}>
        {rows.map(({ label, times }, i) => (
          <g key={label}>
            <title>{`${label}: ${number(times)}`}</title>
            <rect className="ad-empty" x={i * 10} width="10" height="60" />
            <rect x={i * 10 + 1.5} width="7" y={60 - Math.max(times ? 2 : 0.6, (times / most) * 58)} height="60" />
          </g>
        ))}
      </svg>
      <p>
        <span>{ends[0]}</span>
        <span>{ends[1]}</span>
      </p>
    </section>
  )
}

/** What visitors came with in the last 30 days, and the latest visits one by one. Only admins reach it */
export default function Visits({ w, lang, data, latest }) {
  const [most, setMost] = useState(25)
  if (!data) return null
  const country = namer(lang, 'region')
  const language = namer(lang, 'language')
  const label = { country, language, device: (name) => w.devices[name] ?? name }
  if (latest)
    return (
      <>
        <ul className="ad-plain ad-visits">
          {data.latest.slice(0, most).map((v, i) => (
            <li key={i} className="ad-row">
              <span>
                <b>{w.pages[v.page] ?? v.page}</b>
                <small>{[v.browser, v.system, w.devices[v.device], v.screen.replace('x', ' × '), v.language && language(v.language)].filter(Boolean).join(' · ')}</small>
                <small>
                  {[[v.city, v.region !== v.city && v.region, v.country && country(v.country)].filter(Boolean).join(', ') || w.noWhere, v.source && `${w.from}: ${v.source}`].filter(Boolean).join(' · ')}
                </small>
              </span>
              <span className="ad-when">
                <small>{day(v.time, lang, { dateStyle: 'medium', timeStyle: 'short' })}</small>
                <small title={w.codeNote}>{v.visitor}</small>
              </span>
            </li>
          ))}
        </ul>
        {data.latest.length === 0 && <p className="ad-soft">{w.noVisits}</p>}
        {data.latest.length > most && (
          <button type="button" className="ad-gold" onClick={() => setMost(most + 25)}>
            {w.showMore}
          </button>
        )}
        <p className="ad-soft">{w.codeNote}</p>
      </>
    )

  // Every one of the 30 days, as they are in India, also those on which nobody came
  const dates = Array.from({ length: 30 }, (_, i) => new Date(Date.now() + 330 * 60e3 - (29 - i) * 86400e3).toISOString().slice(0, 10))
  const named = (date) => new Date(`${date}T12:00:00Z`).toLocaleDateString(lang, { day: 'numeric', month: 'short' })
  const days = dates.map((date) => ({ label: named(date), times: data.days.find((d) => d.day === date)?.times ?? 0 }))
  const hours = Array.from({ length: 24 }, (_, hour) => ({ label: `${hour}:00`, times: data.hours.find((h) => h.hour === hour)?.times ?? 0 }))
  return (
    <div className="ad-insights">
      <p className="ad-sum">
        <b>{number(data.total.visitors)}</b> {w.visitors} · <b>{number(data.total.times)}</b> {w.seenTimes}
      </p>
      <Columns title={w.byDay} rows={days} ends={[days[0].label, days.at(-1).label]} />
      <Columns title={w.byHour} rows={hours} ends={['0:00', '23:00']} />
      {SHOWN.map((part) => {
        const rows = data.by[part]
        const top = Math.max(1, ...rows.map(({ visitors }) => visitors))
        return (
          <section key={part} className="ad-card">
            <h2>{w.parts[part]}</h2>
            {rows.length === 0 && <p className="ad-soft">{['city', 'country'].includes(part) ? w.noWhereYet : w.noneYet}</p>}
            {rows.map(({ name, visitors }) => (
              <div key={name} className="ad-bar">
                <span>{label[part]?.(name) ?? name}</span>
                <span>{number(visitors)}</span>
                <progress max={top} value={visitors} aria-hidden="true" />
              </div>
            ))}
          </section>
        )
      })}
      <p className="ad-soft">{w.visitNote}</p>
    </div>
  )
}
