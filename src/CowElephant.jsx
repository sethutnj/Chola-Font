import { useState } from 'react'
import both from './assets/about-cow.png'
import cowLines from './assets/cow-lines.png'
import elephantLines from './assets/elephant-lines.png'

const ANIMALS = [
  { name: 'cow-side', lines: cowLines },
  { name: 'elephant-side', lines: elephantLines },
]

/**
 * The Chola drawing of a cow and an elephant that share one head.
 * Pointing at the left half brings out the cow, the right half the elephant.
 * On a touch screen a tap does the same, and a second tap clears it.
 */
export default function CowElephant() {
  const [lit, setLit] = useState(null)

  const enter = (event, name) => {
    if (event.pointerType !== 'touch') setLit(name)
  }
  const leave = (event) => {
    if (event.pointerType !== 'touch') setLit(null)
  }
  const tap = (event, name) => {
    if (event.pointerType === 'touch') setLit((now) => (now === name ? null : name))
  }

  return (
    <div className={`cow pair ${lit ? 'has-lit' : ''}`}>
      <img src={both} alt="" />
      {ANIMALS.map(({ name, lines }) => (
        <img key={name} className={`animal ${lit === name ? 'lit' : ''}`} src={lines} alt="" />
      ))}
      {ANIMALS.map(({ name }) => (
        <span
          key={name}
          className={`side ${name}`}
          onPointerEnter={(event) => enter(event, name)}
          onPointerLeave={leave}
          onPointerUp={(event) => tap(event, name)}
        />
      ))}
    </div>
  )
}
