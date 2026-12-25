import { useEffect } from 'react'

/**
 * Tells the styles when a phone keyboard covers part of the screen.
 * While `field` is being typed in, <html> gets data-keyboard and the size and
 * position of the part still seen (--seen-height, --seen-top).
 */
export function useKeyboard(field) {
  useEffect(() => {
    const view = window.visualViewport
    if (!view || !window.matchMedia('(pointer: coarse)').matches) return
    const root = document.documentElement
    let width = 0
    let tallest = 0

    const update = () => {
      // Turning the phone starts the measuring again
      if (window.innerWidth !== width) {
        width = window.innerWidth
        tallest = 0
      }
      tallest = Math.max(tallest, window.innerHeight, view.height)
      const zoomed = view.scale > 1.05
      const open = !zoomed && document.activeElement === field.current && view.height < tallest - 120
      const was = 'keyboard' in root.dataset
      if (open) {
        root.dataset.keyboard = ''
        root.style.setProperty('--seen-height', `${view.height}px`)
        root.style.setProperty('--seen-top', `${view.offsetTop}px`)
      } else {
        clear()
      }
      // The letters are fitted again to the new room
      if (open || was) requestAnimationFrame(() => window.dispatchEvent(new Event('madhil:room')))
    }

    const clear = () => {
      delete root.dataset.keyboard
      root.style.removeProperty('--seen-height')
      root.style.removeProperty('--seen-top')
    }

    const el = field.current
    update()
    view.addEventListener('resize', update)
    view.addEventListener('scroll', update)
    el.addEventListener('focus', update)
    el.addEventListener('blur', update)
    return () => {
      view.removeEventListener('resize', update)
      view.removeEventListener('scroll', update)
      el.removeEventListener('focus', update)
      el.removeEventListener('blur', update)
      clear()
    }
  }, [field])
}
