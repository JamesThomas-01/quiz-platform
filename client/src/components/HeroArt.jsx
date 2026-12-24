// Layered vector artwork for the two home actions.
export default function HeroArt({ host }) {
  const id = host ? 'screen' : 'pad'
  const colors = host ? ['#e6d7ff','#aa82ff','#6e40ed','#382190'] : ['#e0fffa','#68f5db','#18bea9','#076a79']
  return <svg className="hero-art" viewBox="0 0 220 170" aria-hidden="true">
    <defs>
      <linearGradient id={id} x2=".45" y2="1">
        {colors.map((color,i) => <stop key={color} offset={[0,.25,.72,1][i]} stopColor={color}/>)}
      </linearGradient>
      <linearGradient id={id+'face'} x2=".7" y2="1">
        <stop stopColor={colors[0]}/><stop offset=".45" stopColor={colors[1]}/><stop offset="1" stopColor={colors[2]}/>
      </linearGradient>
      <linearGradient id={id+'dark'} x2=".8" y2="1"><stop stopColor="#504776"/><stop offset="1" stopColor="#161432"/></linearGradient>
    </defs>
    <g fill="none" stroke={colors[1]} opacity=".17" transform="rotate(-24 110 86)">
      {[84,101,119].map(r => <ellipse key={r} cx="110" cy="86" rx={r} ry={r*.52}/>)}
    </g>
    <g fill={colors[1]}>
      <path d="M30 46q1 10 10 11-9 1-10 11-1-10-10-11 9-1 10-11M186 21q1 9 9 10-8 1-9 10-1-9-9-10 8-1 9-10"/>
      <circle cx="51" cy="137" r="3"/><circle cx="203" cy="104" r="2"/>
    </g>
    {host ? <g transform="rotate(-10 112 85) skewY(2)">
      <path fill="#492897" d="M96 104h30v24l17 6v6q-25 5-65-1v-6l18-5Z"/>
      <path fill="url(#screen)" d="M96 104h30v21l17 9q-25 5-65-1l18-8Z"/>
      <rect x="46" y="32" width="130" height="86" rx="13" fill="#492897"/>
      <rect x="48" y="27" width="130" height="86" rx="13" fill="url(#screenface)" stroke="#dacaff" strokeWidth="1.6"/>
      <rect x="55" y="34" width="116" height="71" rx="8" fill="#423087"/>
      <rect x="56" y="37" width="114" height="68" rx="7" fill="url(#screendark)"/>
      <path fill="#ac87ff" opacity=".16" d="M63 37h57l-54 68h-5q-5 0-5-6V45q0-8 7-8"/>
      <circle cx="113" cy="71" r="23" fill="#6947da"/>
      <circle cx="114" cy="69" r="22" fill="url(#screenface)"/>
      <path fill="white" d="M108 60q0-2 3-1l14 9q2 1 0 3l-14 8q-3 2-3-1Z"/>
    </g> : <g transform="rotate(12 110 85)">
      <path d="M85 48h50" stroke="#146876" strokeWidth="13" strokeLinecap="round"/>
      <path id="shape" d="M84 43q-28-6-37 25l-11 44q-6 40 25 28l25-24h48l25 24q31 12 25-28l-11-44q-9-31-37-25Z" fill="url(#pad)"/>
      <path d="M84 40q-26-5-35 24l-11 45q-4 33 22 21l22-23h56l22 23q26 12 22-21l-11-45q-9-29-35-24Z" fill="url(#padface)" stroke="#99ffef" strokeWidth="1.6"/>
      <path d="M69 59h10v11h11v10H79v11H69V80H58V70h11Z" stroke="#136979" strokeWidth="4" strokeLinejoin="round" fill="#24334a"/>
      <path d="M69 56h10v11h11v10H79v11H69V77H58V67h11Z" stroke="#323855" strokeWidth="3" strokeLinejoin="round" fill="url(#paddark)"/>
      {[[145,58,'#ffce66'],[131,72,'#7a69ff'],[159,72,'#ff7599'],[145,86,'#2a4966']].map(([x,y,c]) =>
        <g key={c}><circle cx={x} cy={y+2} r="7" fill="#165366"/><circle cx={x} cy={y} r="6.4" fill={c}/><circle cx={x-2} cy={y-2} r="1.7" fill="white" opacity=".55"/></g>)}
      <rect x="101" y="77" width="18" height="5" rx="3" fill="#168c89"/>
      <path d="M58 53q6-8 22-8M143 45q12 1 17 9" stroke="white" strokeWidth="3" strokeLinecap="round" fill="none" opacity=".7"/>
    </g>}
  </svg>
}
