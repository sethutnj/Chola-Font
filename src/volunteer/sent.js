// What was sent from this browser: only here is it known who sent what, so nobody needs a login to ask after it
const KEY = 'madhil-volunteer-sent'
const MANY = 30

export function readSent() {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(kept) ? kept.filter((one) => /^[\da-f-]{36}$/.test(one?.id) && typeof one.name === 'string' && /^\d{6,8}$/.test(one.no ?? '000000')).slice(0, MANY) : []
  } catch {
    return []
  }
}

export function addSent({ id, no }, name) {
  const all = [{ id, no, name, time: Date.now() }, ...readSent()].slice(0, MANY)
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    // Private windows may keep nothing
  }
  return all
}
