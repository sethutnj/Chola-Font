import { useEffect, useRef, useState } from 'react'

// The browser's own speech recognition. Firefox has none.
const recognizer = () => window.SpeechRecognition ?? window.webkitSpeechRecognition

// Safari, and every browser on an iPhone or iPad, uses Apple's, which does not know Tamil:
// there the button shows how to speak with a keyboard that does.
export const needsGuide = navigator.vendor.startsWith('Apple')
export const canListen = needsGuide || Boolean(recognizer())

const NO_TAMIL = 'இந்த உலாவியில் தமிழ்க் குரல் வசதி இல்லை'

const PROBLEMS = {
  'not-allowed': 'ஒலிவாங்கிக்கு அனுமதி தேவை',
  'audio-capture': 'ஒலிவாங்கி கிடைக்கவில்லை',
  network: 'குரல் சேவை கிடைக்கவில்லை',
  'service-not-allowed': NO_TAMIL,
  'language-not-supported': NO_TAMIL,
}

// Blocked for good: the browser no longer lets the page ask, only the person can undo it
const BLOCKED = 'உலாவி அமைப்பில் ஒலிவாங்கியை அனுமதிக்கவும்'

async function permission() {
  try {
    return (await navigator.permissions.query({ name: 'microphone' })).state
  } catch {
    return 'unknown'
  }
}

// Ask for the microphone unless it is already allowed. Gives the problem, if any.
async function ask() {
  if (!navigator.mediaDevices || (await permission()) === 'granted') return ''
  try {
    const sound = await navigator.mediaDevices.getUserMedia({ audio: true })
    // Only the permission was wanted; the recognizer opens the microphone itself
    sound.getTracks().forEach((track) => track.stop())
    return ''
  } catch (error) {
    if (error.name === 'NotFoundError') return PROBLEMS['audio-capture']
    if (error.name !== 'NotAllowedError') return ''
    return (await permission()) === 'denied' ? BLOCKED : PROBLEMS['not-allowed']
  }
}

// The browser ends its listening after a short silence. It is begun again each time, but
// not for ever when it ends at once, again and again, without a word heard.
const TOO_SHORT = 700
const TRIES = 5

const joined = (...parts) => parts.filter(Boolean).join(' ')

// Spoken Tamil to text, until stopped. onWords gets everything heard since the start, again
// and again as it becomes surer; onProblem gets a short message to show.
export function useVoice({ onWords, onProblem }) {
  const current = useRef(null)
  const [listening, setListening] = useState(false)

  // Drop it at once: words still on their way are not wanted
  function cancel() {
    const old = current.current
    if (!old) return
    current.current = null
    old.abort()
    setListening(false)
  }

  // Finish politely: the last words may still arrive
  function stop() {
    current.current?.stop()
    setListening(false)
  }

  async function start() {
    cancel()
    // Holds the place while the browser asks; typing or a new tap takes it away
    const asking = { abort() {}, stop() {} }
    current.current = asking
    const problem = await ask()
    if (current.current !== asking) return
    current.current = null
    if (problem) {
      onProblem(problem)
      return
    }

    // One turn of the button, on to off. The browser may end and begin many times in it.
    let voice = null
    let said = ''
    let heard = ''
    let over = false
    let failures = 0
    let timer = 0
    const session = {
      abort() {
        clearTimeout(timer)
        voice?.abort()
      },
      stop() {
        over = true
        // Between two listenings nothing more will come
        if (voice) voice.stop()
        else finish()
      },
    }
    const mine = () => current.current === session

    function finish() {
      clearTimeout(timer)
      if (!mine()) return
      current.current = null
      setListening(false)
    }

    function listen() {
      const one = new (recognizer())()
      const began = performance.now()
      one.lang = 'ta-IN'
      one.interimResults = true
      // Android repeats words when it listens on and on, so there it hears sentence by sentence
      one.continuous = window.matchMedia('(hover: hover) and (pointer: fine)').matches
      one.onresult = (event) => {
        if (!mine() || voice !== one) return
        failures = 0
        heard = joined(...Array.from(event.results, (result) => result[0].transcript.trim()))
        onWords(joined(said, heard))
      }
      one.onerror = (event) => {
        // A silence is no problem, it only begins again
        if (!mine() || event.error === 'aborted' || event.error === 'no-speech') return
        over = true
        onProblem(PROBLEMS[event.error] ?? PROBLEMS.network)
      }
      one.onend = () => {
        if (!mine() || voice !== one) return
        voice = null
        said = joined(said, heard)
        if (!heard && performance.now() - began < TOO_SHORT) failures += 1
        heard = ''
        if (!over && failures >= TRIES) {
          over = true
          onProblem(PROBLEMS.network)
        }
        if (over) finish()
        else timer = setTimeout(listen, failures ? 300 : 0)
      }
      voice = one
      try {
        one.start()
      } catch {
        voice = null
        onProblem(PROBLEMS.network)
        finish()
      }
    }

    current.current = session
    setListening(true)
    listen()
  }

  // Never listen after the page is left or hidden
  useEffect(() => {
    const quiet = () => {
      if (!document.hidden) return
      current.current?.stop()
      setListening(false)
    }
    document.addEventListener('visibilitychange', quiet)
    return () => {
      document.removeEventListener('visibilitychange', quiet)
      const old = current.current
      current.current = null
      old?.abort()
    }
  }, [])

  return { listening, start, stop, cancel }
}
