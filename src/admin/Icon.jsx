const PATHS = {
  home: <path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6" />,
  texts: <path d="M6 3h9l4 4v14H6zM9 11h7M9 15h7" />,
  stones: <path d="M5 21V9a7 7 0 0 1 14 0v12zM9 11h6M9 15h6" />,
  views: <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" />,
  log: <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 7v5l3 2" />,
  admins: <path d="M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM4 21c1-5 4-7 8-7s7 2 8 7" />,
  more: <path d="M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM4 21c1-5 4-7 8-7s7 2 8 7" />,
  out: <path d="M10 4H5v16h5M9 12h12M17 8l4 4-4 4" />,
  alert: <path d="M6 17V11a6 6 0 0 1 12 0v6l1.500 2h-15zM10 21h4M12 3v2" />,
  go: <path d="M9 5l7 7-7 7" />,
  back: <path d="M15 5l-7 7 7 7" />,
  find: <path d="M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM16.500 16.500L21 21" />,
  site: <path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" />,
}
export default function Icon({ name }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {PATHS[name]}
    </svg>
  )
}
