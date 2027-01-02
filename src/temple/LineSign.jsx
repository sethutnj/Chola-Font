// The signs of the royal families: tiger, fish, bow and bull
const SIGNS = {
  chola: (
    <>
      <path d="M12 22Q8 8 17 11L24 15H40L47 11Q56 8 52 22Q57 34 49 44Q42 54 32 54Q22 54 15 44Q7 34 12 22z" />
      <g className="in"><path d="M32 16L29 24H35zM23 17L24 25 27 24zM41 17L40 25 37 24zM11 31L20 33 11 35zM53 31L44 33 53 35zM13 39L21 39 16 43zM51 39L43 39 48 43z" /><ellipse cx="24" cy="31" rx="3" ry="2.400" /><ellipse cx="40" cy="31" rx="3" ry="2.400" /><path d="M28 39H36L32 43.500z" /><path className="st" d="M32 43v3M32 46q-4 4-8 1M32 46q4 4 8 1" /></g>
    </>
  ),
  pandya: (
    <>
      <path d="M21 8Q34 22 24 42L32 54Q21 51 20 47Q17 52 9 54L17 42Q7 24 21 8z" />
      <path d="M43 8Q57 24 47 42L55 54Q47 52 44 47Q42 51 34 54L41 42Q32 24 43 8z" />
      <g className="in"><circle cx="20" cy="19" r="1.900" /><circle cx="44" cy="19" r="1.900" /><path className="st" d="M14.500 25q6 4 12 0M15 31q5.500 4 11 0M16.500 37q4 3 8 0M38 25q6 4 12 0M38.500 31q5.500 4 11 0M40 37q4 3 8 0" /></g>
    </>
  ),
  chera: (
    <path className="ln" d="M22 7C50 12 52 30 44 34C52 38 50 52 22 57M22 7V57M8 32H56M56 32l-8-5M56 32l-8 5M8 32l5-4M8 32l5 4M13 32l5-4M13 32l5 4" />
  ),
  pallava: (
    <>
      <path d="M14 8Q10 24 22 24L26 21H38L42 24Q54 24 50 8Q60 24 48 30L57 31Q54 39 45 38L41 50Q38 57 32 57Q26 57 23 50L19 38Q10 39 7 31L16 30Q4 24 14 8z" />
      <g className="in"><circle cx="25.500" cy="34" r="2.200" /><circle cx="38.500" cy="34" r="2.200" /><ellipse cx="29" cy="50" rx="1.500" ry="2" /><ellipse cx="35" cy="50" rx="1.500" ry="2" /><path d="M32 23l3 4-3 4-3-4z" /></g>
    </>
  ),
}
/** The sign of a royal family */
export default function LineSign({ line }) {
  return (
    <svg className={`line-sign is-${line}`} viewBox="0 0 64 64" aria-hidden="true">
      {SIGNS[line]}
    </svg>
  )
}
