/* Numbers in Tamil numerals. The old way has signs for ten, hundred and thousand, and no
   zero: 1010 is ௲௰, a thousand and ten, and 2025 is ௨௲௨௰௫. */
const SIGN = '௦௧௨௩௪௫௬௭௮௯'
const PLACES = [[1000, '௲'], [100, '௱'], [10, '௰']]

function oldWay(n) {
  let out = ''
  for (const [size, sign] of PLACES) {
    const many = Math.floor(n / size)
    if (many) out += (many > 1 ? oldWay(many) : '') + sign
    n %= size
  }
  return out + (n ? SIGN[n] : '')
}

/** Digits to numerals. Telephone numbers and others that long, or beginning with 0, go digit by digit. */
export function toNumerals(digits) {
  if (digits.length > 6 || digits[0] === '0') return digits.replace(/\d/g, (d) => SIGN[d])
  return oldWay(Number(digits))
}

/** The digits that give these numerals; those not written in either way stay as they are. */
function toDigits(numerals) {
  if (!/[௰-௲]/.test(numerals)) return numerals.replace(/[௦-௯]/g, (sign) => SIGN.indexOf(sign))
  let total = 0
  let part = 0
  let one = 0
  for (const sign of numerals) {
    const size = PLACES.find(([, s]) => s === sign)?.[0]
    if (!size) one = SIGN.indexOf(sign)
    else if (size === 1000) {
      total += (part + one || 1) * 1000
      part = one = 0
    } else {
      part += (one || 1) * size
      one = 0
    }
  }
  const digits = String(total + part + one)
  return toNumerals(digits) === numerals ? digits : numerals
}

/** Every number with a digit of today in it, in Tamil numerals. */
export const allToNumerals = (text) =>
  text.replace(/[0-9௦-௲]*[0-9][0-9௦-௲]*/g, (number) => {
    const digits = number.replace(/[௦-௲]+/g, toDigits)
    return /^\d+$/.test(digits) ? toNumerals(digits) : number.replace(/\d/g, (d) => SIGN[d])
  })

/** Every Tamil number in today's digits. */
export const allToDigits = (text) => text.replace(/[௦-௲]+/g, toDigits)
