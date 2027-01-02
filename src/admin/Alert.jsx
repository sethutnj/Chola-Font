import { useEffect, useState } from 'react'
import Icon from './Icon.jsx'

// The panel can be put on a phone's home screen; iPhones give notices only to a page that stands there
function offerApp() {
  if (document.querySelector('link[rel=manifest]')) return
  for (const [rel, href] of [['manifest', 'admin.webmanifest'], ['apple-touch-icon', 'icon-192.png']]) document.head.append(Object.assign(document.createElement('link'), { rel, href }))
}

const able = () => window.isSecureContext && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
const held = async () => (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()

/** Whether this device is told when an inscription comes in. quiet: says nothing once it is, or where it cannot be */
export default function Alert({ w, call, quiet = false }) {
  const [on, setOn] = useState(undefined)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    offerApp()
    if (!able()) return
    held().then(
      async (got) => {
        setOn(Boolean(got))
        // The server may have let it go meanwhile
        if (got && Notification.permission === 'granted') await call('admin/alert', 'POST', { endpoint: got.endpoint })
      },
      () => setOn(false),
    )
  }, [])

  const turnOn = async () => {
    if ((await Notification.requestPermission()) !== 'granted') return setNote('alertRefused')
    const { ok, data } = await call('admin/alert')
    if (!ok) return setNote('failed')
    await navigator.serviceWorker.register('alert.js')
    const { pushManager } = await navigator.serviceWorker.ready
    const got = await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: data.key })
    const kept = await call('admin/alert', 'POST', { endpoint: got.endpoint })
    if (kept.ok) return setOn(true)
    await got.unsubscribe()
    setNote('failed')
  }
  const turnOff = async () => {
    const got = await held()
    if (got) {
      await call('admin/alert', 'DELETE', { endpoint: got.endpoint })
      await got.unsubscribe()
    }
    setOn(false)
  }
  const turn = async () => {
    setBusy(true)
    setNote('')
    await (on ? turnOff() : turnOn()).catch(() => setNote('failed'))
    setBusy(false)
  }

  if (!able()) return quiet ? null : <p className="ad-soft">{w.alertNot}</p>
  if (on === undefined || (quiet && on)) return null
  return (
    <div className="ad-row ad-alert">
      <Icon name="alert" />
      <span>
        <b>{on ? w.alertOn : w.alertAsk}</b>
        {note && <small role="alert">{w[note]}</small>}
      </span>
      <button type="button" className={on ? '' : 'ad-gold'} disabled={busy} onClick={turn}>
        {on ? w.turnOff : w.turnOn}
      </button>
    </div>
  )
}
