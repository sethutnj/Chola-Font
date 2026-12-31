import { text } from './texts.js'

/** Where the letters come from, written in the letters themselves. */
export default function BasedOn() {
  return <p className="based-on">{text('based')}</p>
}
