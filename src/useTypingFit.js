import { useEffect } from 'react'

/** While a phone's keyboard is up, the page takes just the part still seen */
export function useTypingFit(page) {
  useEffect(() => {
    const view = window.visualViewport
    if (!view) return
    const fit = () => {
      const el = page.current
      const open = view.scale < 1.05 && view.height < window.innerHeight - 120 && el.contains(document.activeElement)
      el.classList.toggle('is-typing', open)
      el.style.setProperty('--seen-top', `${view.offsetTop}px`)
      el.style.setProperty('--seen-height', `${view.height}px`)
    }
    view.addEventListener('resize', fit)
    view.addEventListener('scroll', fit)
    return () => {
      view.removeEventListener('resize', fit)
      view.removeEventListener('scroll', fit)
    }
  }, [page])
}
