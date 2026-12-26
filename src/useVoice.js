import { useEffect, useRef, useState } from 'react'

// The browser's own speech recognition. Firefox has none. Safari, and every browser on an
// iPhone or iPad, uses Apple's, which does not know Tamil and refuses even with permission:
// the button still asks for the microphone there, then says so.
const recognizer = () => window.SpeechRecognition ?? window.webkitSpeechRecognition
export const canListen = Boolean(recognizer())

const NO_TAMIL = 'இந்த உலாவியில் தமிழ்க் குரல் வசதி இல்லை'

const PROBLEMS = {
  'not-allowed': 'ஒலிவாங்கிக்கு அனுமதி தேவை',
  'audio-capture': 'ஒலிவாங்கி கிடைக்கவில்லை',
  'no-speech': 'பேச்சு கேட்கவில்லை, மீண்டும் முயல்க',
  network: 'குரல் சேவை கிடைக்கவில்லை',
  'service-not-allowed': NO_TAMIL,
  'language-not-supported': NO_TAMIL,
}

// By now the microphone is allowed, so Apple's "not allowed" is about the language
function refusal(error) {
  if (error === 'not-allowed' && navigator.vendor.startsWith('Apple')) return NO_TAMIL
  return PROBLEMS[error] ?? PROBLEMS.network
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

// Spoken Tamil to text. onWords gets everything heard since the start, again and again
// as it becomes surer; onProblem gets a short message to show.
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
    const voice = new (recognizer())()
    voice.lang = 'ta-IN'
    voice.interimResults = true
    // Android repeats words when it listens on and on, so there one tap is one sentence
    voice.continuous = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const mine = () => current.current === voice
    voice.onresult = (event) => {
      if (!mine()) return
      const words = Array.from(event.results, (result) => result[0].transcript.trim())
      onWords(words.filter(Boolean).join(' '))
    }
    voice.onerror = (event) => {
      if (!mine() || event.error === 'aborted') return
      onProblem(refusal(event.error))
    }
    voice.onend = () => {
      if (!mine()) return
      current.current = null
      setListening(false)
    }
    current.current = voice
    try {
      voice.start()
      setListening(true)
    } catch {
      current.current = null
      onProblem(PROBLEMS.network)
    }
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
