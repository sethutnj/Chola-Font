// What was sent from this browser: only here is it known who sent what, so nobody needs a login to ask after it
const KEY = 'madhil-volunteer-sent'
const MANY = 30

export function readSent() {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(kept) ? kept.filter((one) => /^[\da-f-]{36}$/.test(one?.id) && typeof one.name === 'string').slice(0, MANY) : []
  } catch {
    return []
  }
}

export function addSent(id, name) {
  const all = [{ id, name, time: Date.now() }, ...readSent()].slice(0, MANY)
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    // Private windows may keep nothing
  }
  return all
}
