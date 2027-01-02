/** The tags over a list, in one row that slides. Sideways the first, for all, stays in its place and the others slide beside it */
export default function Chips({ children: [all, ...others] }) {
  return (
    <div className="map-chips">
      {all}
      {/* A mouse wheel turns only up and down */}
      <div onWheel={(event) => !event.deltaX && (event.currentTarget.scrollLeft += event.deltaY)}>{others}</div>
    </div>
  )
}
