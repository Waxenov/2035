function campus(){
 const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 function shed(x,y,w,h,n){
 return `<g transform="translate(${x} ${y})"><rect x="7" y="9" width="${w}" height="${h}" rx="4" fill="#050e14"/><rect width="${w}" height="${h}" fill="url(#roof)" stroke="#648195" rx="3"/>
 ${seq(Math.floor(w/11),i=>'<path stroke="#203441" opacity=".65" d="M'+(7+i*11)+' 2v'+(h-4)+'"/>')}
 <path stroke="#93adbb" opacity=".65" d="M1 ${h/2}h${w-2}"/>
 ${seq(n,i=>`<g transform="translate(${12+i*32} 12)"><rect width="24" height="23" fill="#1d303b" stroke="#7993a2"/><circle cx="12" cy="11" r="8" stroke="#526f80" fill="#12242f"/><path d="M5 11h14m-7 -7v14" stroke="#567383"/></g>`)}
 ${seq(3,i=>`<rect x="${w-86+i*26}" y="${h-10}" width="19" height="10" fill="#12212a" stroke="#597788"/>`)}</g>`
 }
 function tank(x,y,r){return `<g transform="translate(${x} ${y})"><circle cx="5" cy="7" r="${r}" fill="#071018"/><circle r="${r}" fill="url(#steel)" stroke="#91aabb" stroke-width="2"/><circle r="${r-5}" fill="none" stroke="#1b3646" stroke-dasharray="3 2"/><path d="M0 -${r}V0H${r}" fill="none" stroke="#a2bac5" stroke-width="3"/><circle r="5" fill="#233b48"/></g>`}
 return `<defs>
 <pattern id="grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="#203441"/></pattern>
 <linearGradient id="roof" x2="0" y2="100%"><stop stop-color="#324b5a"/><stop offset=".5" stop-color="#4f6979"/><stop offset=".51" stop-color="#273d4c"/><stop offset="1" stop-color="#354e60"/></linearGradient>
 <radialGradient id="steel" cx=".28" cy=".26" r=".8"><stop stop-color="#89a5b4"/><stop offset="1" stop-color="#344b5a"/></radialGradient>
 <path id="roads" d="M80 90H720V420H80ZM80 255H720M240 90V420M560 90V420M400 90V420"/>
 </defs>
 <rect width="800" height="510" fill="#0c1922"/><rect width="800" height="510" fill="url(#grid)"/>
 <rect x="34" y="42" width="732" height="427" rx="16" stroke="#405663" fill="none" stroke-dasharray="7 5"/>
 <use href="#roads" stroke="#354753" stroke-width="39" fill="none" stroke-linejoin="round"/>
 <use href="#roads" stroke="#20313c" stroke-width="35" fill="none" stroke-linejoin="round"/>
 <use href="#roads" stroke="#52606a" stroke-dasharray="9 10" fill="none"/>
 ${shed(114,125,91,93,2)}${shed(273,125,95,93,2)}${shed(431,293,93,86,2)}${shed(593,294,94,85,2)}
 ${[460,510,610,660].map(x=>tank(x,150,22)+tank(x,205,22)).join('')}
 ${seq(4,i=>`<path d="M427 ${171+i*4}H539M585 ${171+i*4}H691" stroke="#7793a3" stroke-width="2"/>`)}
 ${seq(5,i=>`<rect x="112" y="${290+i*20}" width="91" height="15" rx="2" fill="${['#547488','#93644b','#3c5a68'][i%3]}" stroke="#162b36"/><path stroke="#11222d" stroke-width="10" opacity=".4" stroke-dasharray="2 4" d="M115 ${297+i*20}h85"/>`)}
 ${seq(4,i=>`<g transform="translate(${270+i*27} 308)"><path d="M-3 -14v94h25v-94" fill="none" stroke="#455560"/><rect width="18" height="54" rx="2" fill="#507283"/><rect y="56" width="18" height="14" rx="3" fill="#9badb4"/><rect x="2" y="63" width="14" height="4" fill="#1c2a35"/></g>`)}
 <g fill="#4aebbd"><rect x="48" y="232" width="52" height="46" rx="6" fill="#19443e" stroke="#54efc1"/><path d="M63 241l-8 15h6l-3 12 10-16h-6Z"/></g>
 <path d="M35 494v-5m0 3h100m0-3v5" stroke="#91a9b5"/><text x="143" y="497" fill="#91a9b5" font-size="13">50 м</text>
 <text x="748" y="28" fill="#91a9b5" font-size="14">↑ С</text>`
}
