/** Fade the last lines of a text box while there is more to read below. */
export function moreBelow(el) {
  el.classList.toggle('more', el.scrollHeight - el.clientHeight - el.scrollTop > 4)
}
