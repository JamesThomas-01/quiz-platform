const paths = {
  bolt: 'M14 2 3 14h7l-1 8 12-13h-8z',
  host: 'M3 4h18v12H3z M12 16v4 M8 20h8 M9.8 8l4.4 2-4.4 2z',
  game: 'M8 6h8q4 0 5 5l1 6q0 4-4 2l-3-3H9l-3 3q-4 2-4-2l1-6q1-5 5-5Z M6 11h4 M8 9v4 M15 12h.1 M18 10h.1',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3q-1 .5-1 2 M12 17h.01',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  back: 'M20 12H4m6-6-6 6 6 6',
  close: 'M6 6l12 12M18 6 6 18',
  plus: 'M5 12h14M12 5v14',
  delete: 'M3 6h18m-16 0 1 15h12l1-15M9 6V3h6v3 M10 10v7m4-7v7',
  copy: 'M9 9h12v12H9z M5 15H3V3h12v2',
  users: 'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M2 21q0-6 8-6t8 6 M17 5q6 3 0 6 M19 15q3 1 3 5',
  radio: 'M12 12h.01 M8 8q-4 4 0 8 M16 8q4 4 0 8 M5 5q-7 7 0 14 M19 5q7 7 0 14',
  book: 'M5 20V5q0-2 2-2h12v14H7q-4 1 0 4h12 M9 8h6 M9 12h4',
  trophy: 'M6 3h12v6a6 6 0 1 1-12 0z M6 5H2q0 7 5 7 M18 5h4q0 7-5 7 M12 15v5 M8 21h8',
}
export default function Icon({ name, size = 20 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>
}
