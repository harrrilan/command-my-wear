import './weather.css'

export function Sky({rain=false,night=false}:{rain?:boolean,night?:boolean}){
  return <svg className="sky" viewBox="0 0 1000 300" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="air" x2="0" y2="1">
        <stop stopColor={night?'#576e87':rain?'#a0b2b4':'#bed2cf'}/><stop offset="1" stopColor="#f8ecd1"/>
      </linearGradient>
      <linearGradient id="fade"><stop stopColor="#e6e7dc"/><stop offset=".36" stopColor="#e6e7dc" stopOpacity=".88"/><stop offset=".72" stopColor="#e6e7dc" stopOpacity="0"/></linearGradient>
      <filter id="paper"><feTurbulence baseFrequency=".52" numOctaves="3" stitchTiles="stitch"/></filter>
    </defs>
    <path fill="url(#air)" d="M0 0h1000v300H0z"/>
    <circle cx="767" cy="106" r={night?35:55} fill={night?'#fff9e6':rain?'#dedfd7':'#f9d182'}/>
    <g fill="#fffaf0" opacity=".8">
      <path d="M541 89q44-8 73-6 16-17 48-11 25-16 45 2 18-2 23 8l49 7Z"/>
      <path d="M795 133q35-8 64-8 26-20 56-12 38-32 77-7l25-7v34Z"/>
    </g>
    <path fill="#a7b8a4" d="M0 222L512 166 579 147 594 154 630 139 721 183 761 169 814 149 864 166 946 122 1000 144V300H0Z"/>
    <path fill="#7e998b" d="M0 252Q386 168 500 178T665 202Q765 212 821 180T928 163L1000 185V300H0Z"/>
    <path fill="#557569" d="M0 290Q429 200 534 216T744 224Q800 220 900 183L1000 154V300H0Z"/>
    <path fill="#dbe0cb" d="M570 233Q815 216 1000 203V300H530Z"/>
    <path fill="#f7e7c7" d="M752 219h54l-21 5h60l-92 4 40 5-107 3 80-6-48-5Z"/>
    <path fill="#3b574b" d="M335 300Q432 188 566 230L746 260 628 270 798 300Z"/>
    <path fill="#2d483f" d="M739 300Q845 230 1000 203V300Z"/>
    <g fill="#2d483f">{[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14].map(i=><path key={i} d="M0 0l-5 23 3-2-7 21 4-3-8 24h26L5 39l4 3-7-21 3 2Z" transform={'translate('+(840+11*i)+' '+(251-i*3)+') scale('+(0.3+(i*7%10)*.115)+') translate(0 -55)'}/>)}</g>
    <path fill="url(#fade)" d="M0 0h1000v300H0z"/>
    <path filter="url(#paper)" opacity=".13" d="M0 0h1000v300H0z"/>
  </svg>
}
