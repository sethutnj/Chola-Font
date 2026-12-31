import { VIMANA } from './vimana.js'

// Small coloured pictures for the map: a stone with a Chola letter cut in it, the tower of Thanjavur,
// the tiger flag of the Cholas, and the arrow of one's own place
const ART = {
  stone: (
    <>
      <path d="M9.5 43V14.5C9.5 8.5 15 4.5 23 4c9-.4 15.5 4 15.5 10.5V43z" fill="#b87c46" />
      <path d="M9.5 43V14.5C9.5 8.5 15 4.5 22 4c8-.2 13.5 4.2 13.5 10.5V43z" fill="#dfae78" />
      <path d="M12.5 40V15.5c0-4.7 4-8 10-8.3 6-.2 10 3.3 10 8.3V40z" fill="none" stroke="#b87c46" strokeWidth="1.2" />
      <text x="22.9" y="32.8" fill="#f8dcb4">
        இ
      </text>
      <text x="22.5" y="32" fill="#5a2c0e">
        இ
      </text>
      <path d="M6 42.5h36V46H6z" fill="#8f5a2c" />
    </>
  ),
  temple: VIMANA.map(([colour, line]) => <path key={line} d={line} fill={colour} />),
  city: (
    <>
      <path d="M8 5h2.6v41H8z" fill="#8f5a2c" />
      <circle cx="9.3" cy="4" r="2.4" fill="#f2b705" />
      <path d="M10.6 7.5H46L40.5 20.5L46 34H10.6z" fill="#b01e23" />
      <path d="M10.6 9.7h32.2M10.6 31.8h32.2" stroke="#f2b705" strokeWidth="1.5" />
      {/* The tiger */}
      <g fill="#f5a623">
        <circle cx="19.2" cy="13.9" r="2.2" />
        <circle cx="30.8" cy="13.9" r="2.2" />
        <path d="M25 12.3c5.2 0 8.6 3.4 8.6 8 0 5-4 9-8.6 9s-8.6-4-8.6-9c0-4.6 3.4-8 8.6-8z" />
      </g>
      <path d="M25 22c2.8 0 4.7 1.5 4.7 3.5S27.6 29.3 25 29.3s-4.7-1.8-4.7-3.8S22.2 22 25 22z" fill="#fff3dc" />
      <path
        d="M25 12.5v3.7M22 13v2.3M28 13v2.3M16.6 19.3l2.6.8M16.8 23l2.5-.4M33.4 19.3l-2.6.8M33.2 23l-2.5-.4M25 24.5v1.8M25 26.3c-.8 1-1.9 1-2.6.5M25 26.3c.8 1 1.9 1 2.6.5"
        stroke="#3a1605"
        strokeWidth="1.2"
      />
      <path d="M23.3 22.7h3.4L25 24.7z" fill="#3a1605" />
      <path d="M19.6 18.7l3.7 1.5c-.6 1.2-3.2 1-3.7-1.5zM30.4 18.7l-3.7 1.5c.6 1.2 3.2 1 3.7-1.5z" fill="#3a1605" />
    </>
  ),
  here: <path d="M39 9L8.250 21.750l13.5 4.5 4.5 13.5z" fill="currentColor" />,
}

export default function Art({ name }) {
  return (
    <svg className="map-art" viewBox="0 0 48 48" aria-hidden="true">
      {ART[name]}
    </svg>
  )
}
