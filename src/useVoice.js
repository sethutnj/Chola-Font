import { useEffect, useRef, useState } from 'react'

// The browser's own speech recognition. Chrome, Edge and Safari have it; Firefox does not.
const recognizer = () => window.SpeechRecognition ?? window.webkitSpeechRecognition
export const canListen = Boolean(recognizer())

const PROBLEMS = {
  'not-allowed': 'ஒலிவாங்கிக்கு அனுமதி தேவை',
  'audio-capture': 'ஒலிவாங்கி கிடைக்கவில்லை',
  'no-speech': 'பேச்சு கேட்கவில்லை, மீண்டும் முயல்க',
  network: 'குரல் சேவை கிடைக்கவில்லை',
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

  function start() {
    cancel()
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
      onProblem(PROBLEMS[event.error] ?? (event.error === 'service-not-allowed' ? PROBLEMS['not-allowed'] : PROBLEMS.network))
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
