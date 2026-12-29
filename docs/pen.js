// ペン先を原点にし、外側の nib を app.js から移動する。
const pen = `<g id="nib" pointer-events="none"><g transform="rotate(38)"><defs>
<linearGradient id="barrel"><stop stop-color="#36111b"/><stop offset=".32" stop-color="#94384b"/><stop offset=".48" stop-color="#bf6471"/><stop offset=".6" stop-color="#812235"/><stop offset="1" stop-color="#34121b"/></linearGradient>
<linearGradient id="gold"><stop stop-color="#af7430"/><stop offset=".48" stop-color="#ffe5a2"/><stop offset="1" stop-color="#a46726"/></linearGradient></defs>
<path fill="url(#gold)" stroke="#865425" stroke-width=".6" d="M0 0L-7-15 -5-23H5L7-15Z"/><path stroke="#47241a" d="M0 0V-12"/><circle cy="-12" r="1.5" fill="#4e3425"/>
<rect x="-7" y="-84" width="14" height="62" rx="5" fill="url(#barrel)"/><rect x="-8" y="-80" width="16" height="44" rx="3" fill="url(#barrel)"/>
<path stroke="url(#gold)" stroke-width="3" d="M-8-37H8 M-7-23H7 M-8-76H8"/><rect x="2" y="-77" width="2.6" height="26" rx="1" fill="url(#gold)"/></g></g>`;
