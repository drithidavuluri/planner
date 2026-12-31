// The city on the Day page: one landmark per area, a road between them, and you walking along it.
// Each place is the small object from pictures.js, standing at 0,0. A soft light behind it grows as the area fills up.
import * as a from './areas.js';
import { esc } from './ui.js';
import { ART } from './pictures.js';

/* ---------- the places ---------- */
const PLACE = Object.fromEntries(Object.entries(ART).map(([k, inner]) => [k, `<g transform="translate(-70 -106)">${inner}</g>`]));
PLACE.enjoy = `<path class="leg0" d="M-24 0 0-56 24 0"/><g class="wheel"><circle class="rim" cy="-56" r="40"/>${[0, 60, 120].map(d => `<path class="spoke" transform="rotate(${d} 0 -56)" d="M0-96V-16"/>`).join('')}${[0, 60, 120, 180, 240, 300].map((d, i) => `<circle class="t${i % 2 ? 2 : 3}" cy="-96" r="9.5" transform="rotate(${d} 0 -56)"/>`).join('')}</g><circle class="t1" cy="-56" r="6"/>`;

/* ---------- two layouts of the same town: wide for a laptop, tall for a phone ---------- */
const WIDE = { w: 1200, h: 480, s: 1.04, ends: [[-40, 420], [1240, 372]],
  far: 'M0 215C80 140 150 130 235 185S390 190 470 160 640 100 740 165 900 210 990 170 1130 110 1200 145V480H0z', mid: 'M0 262C110 190 210 180 330 222S540 226 650 196 830 186 930 226 1100 226 1200 186V480H0z', near: 'M0 290C140 236 260 232 400 250S640 250 760 232 1040 238 1200 258V480H0z', land: 'M0 322C170 268 350 268 520 288S860 262 1200 290V480H0z', front: 'M0 404C200 348 420 362 640 398S1000 372 1200 388V480H0z', edge: 'M0 481V462C220 432 460 440 660 462S1040 466 1200 450V481z',
  trees: [[24, 300, .8, 1], [348, 268, .62, 0], [684, 266, .66, 1], [1020, 270, .62, 0], [350, 446, .72, 0], [852, 450, .76, 1]], lamps: [[516, 352]], bushes: [[180, 440, .8], [1130, 442, .8]],
  balloon: [600, 46, .8], cat: [30, 384, .9], pond: [610, 446, .7], bow: [560, 250, 220], lights: 'M348 224Q516 262 684 220', clouds: [[470, 54, .9], [1010, 38, .7], [70, 108, .7]] };
const TALL = { w: 390, h: 576, s: .62, ends: [[-30, 552], [420, 226]],
  far: 'M0 128C40 70 84 66 130 100S220 104 260 80 340 50 390 86V576H0z', mid: 'M0 156C50 112 100 112 160 136S280 122 390 116V576H0z', near: 'M0 172C70 138 140 144 210 154S330 144 390 152V576H0z', land: 'M0 192C90 154 200 162 270 168S360 168 390 172V576H0z', front: 'M0 420C100 382 200 390 270 404S360 398 390 394V576H0z', edge: 'M0 577V566C80 556 170 559 230 565S340 566 390 560V577z',
  trees: [[24, 192, .42, 1], [366, 188, .42, 0], [195, 300, .4, 0], [195, 508, .4, 1]], lamps: [], bushes: [],
  balloon: [194, 34, .45], cat: [26, 520, .56], pond: [195, 404, .34], bow: [196, 172, 122], lights: 'M120 236Q195 256 270 236', clouds: [[50, 30, .42], [322, 36, .4]] };
// Places share the room evenly, however many are turned on. On a phone the road snakes up from the bottom left.
function lay(L, on) {
  const n = on.length, rows = Math.ceil(n / 2);
  return Object.fromEntries(on.map((k, i) => {
    if (L === WIDE) return [k, [n < 2 ? 600 : 96 + i * 1008 / (n - 1), i % 2 ? 286 : 356]];
    const r = i >> 1, y = rows < 2 ? 400 : 500 - r * Math.min(130, 318 / (rows - 1));
    return [k, [i === n - 1 && n % 2 ? 195 : (i + r) % 2 ? 288 : 102, y]];
  }));
}

/* ---------- scenery ---------- */
const TREES = [ // round, tall and slim, small bush-like
  `<path class="trunk" d="M-3-34h6l1 34h-8z"/><circle class="lf2" cx="13" cy="-50" r="17"/><circle class="lf2" cx="-14" cy="-48" r="16"/><circle class="lf1" cx="-4" cy="-66" r="20"/><circle class="lf1" cx="10" cy="-58" r="15"/><circle class="lf3" cx="-9" cy="-72" r="9"/><g class="petal"><circle cx="-16" cy="-52" r="3"/><circle cx="4" cy="-76" r="3"/><circle cx="16" cy="-58" r="3"/><circle cx="2" cy="-54" r="3"/><circle cx="-8" cy="-62" r="2.5"/></g>`,
  `<path class="trunk" d="M-2.5-26h5l1 26h-7z"/><path class="lf1" d="M0-100C16-82 19-58 17-40 15-24 8-20 0-20S-15-24-17-40C-19-58-16-82 0-100z"/><path class="lf2" d="M0-100C16-82 19-58 17-40 15-24 8-20 0-20 8-40 9-70 0-100z"/><path class="lf3" d="M-6-78c-6 12-7 24-6 34 4-8 7-20 6-34z"/><g class="petal"><circle cx="-6" cy="-58" r="3"/><circle cx="7" cy="-70" r="3"/><circle cx="6" cy="-40" r="3"/><circle cx="-4" cy="-32" r="3"/></g>`,
  `<path class="trunk" d="M-2-20h4V0h-4z"/><circle class="lf2" cx="9" cy="-28" r="13"/><circle class="lf1" cx="-5" cy="-34" r="16"/><circle class="lf3" cx="-9" cy="-39" r="6"/><g class="petal"><circle cx="-2" cy="-30" r="3"/><circle cx="8" cy="-34" r="3"/><circle cx="-8" cy="-44" r="2.5"/></g>`,
];
const tree = ([x, y, s, k], bloom) => `<g transform="translate(${x} ${y}) scale(${s})" class="${bloom ? 'bloom' : ''}"><ellipse class="shadow" rx="20" ry="4"/>${TREES[k]}</g>`;
const bush = ([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><circle class="lf2" cx="14" cy="-7" r="10"/><circle class="lf2" cx="-14" cy="-6" r="9"/><circle class="lf1" cx="0" cy="-10" r="13"/><circle class="lf3" cx="-4" cy="-14" r="5"/></g>`;
const lamp = ([x, y], s) => `<g transform="translate(${x} ${y}) scale(${s})"><circle class="halo" cy="-50" r="26"/><path class="post" d="M0 0v-44M-5 0h10"/><path class="lampcap" d="M-7-56h14l-3-6h-8z"/><rect class="bulb" x="-5" y="-56" width="10" height="12" rx="3"/></g>`;
const cloud = ([x, y, s], i) => `<g class="cloud d${i % 2}"><g transform="translate(${x} ${y}) scale(${s})"><path d="M-58 16C-72 16-72-3-56-4-56-20-36-24-28-13-22-34 10-34 14-13 26-22 42-14 40-1 58-2 58 16 44 16z"/></g></g>`;
// Little flowers and grass scattered over the ground, always in the same spots.
const meadow = (L, n) => Array.from({ length: n }, (_, i) => { const x = (i * 137.5 + 40) % L.w, y = L.h * .8 + (i * 61) % (L.h * .15); return i % 3 ? `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><path class="stem" d="M0 0v-6"/><circle class="bud f${i % 3}" cy="-8" r="2.6"/></g>` : `<path class="stem" d="M${x.toFixed(1)} ${y.toFixed(1)}l-3-7m3 7v-9m0 9l3-7"/>`; }).join('');
const at = ([x, y, s = 1], inner, cls = '') => `<g class="${cls}" transform="translate(${x} ${y}) scale(${s})">${inner}</g>`;

// The road runs just in front of every place, in order.
const stop = (L, k) => { const [x, y] = L.at[k]; return [x, y + (L.w < 500 ? 31 : 34) + 14 * L.s]; };
function road(L) {
  const p = [L.ends[0], ...L.on.map(k => stop(L, k)), L.ends[1]]; let d = `M${p[0]}`;
  for (let i = 0; i < p.length - 1; i++) { // a smooth curve through every stop
    const a0 = p[Math.max(0, i - 1)], b = p[i], q = p[i + 1], e = p[Math.min(p.length - 1, i + 2)], f = n => +n.toFixed(1);
    d += `C${f(b[0] + (q[0] - a0[0]) / 6)} ${f(b[1] + (q[1] - a0[1]) / 6)} ${f(q[0] - (e[0] - b[0]) / 6)} ${f(q[1] - (e[1] - b[1]) / 6)} ${q}`;
  }
  return d;
}

/* ---------- you ---------- */
const leg = (cls, x) => `<g class="leg ${cls}"><path class="skinline" d="M${x}-32V-9"/><path class="sock" d="M${x}-13V-6"/><path class="shoe" d="M${x - 3.5}-6h6.5c3 .5 5 2.5 5 6h-11.5z"/></g>`;
const YOU = `<g id="me"><ellipse class="shadow" cx="0" cy="1" rx="17" ry="4"/><g class="who">
  ${leg('la', -4.5)}${leg('lb', 4.5)}<g transform="translate(0 -7)">
  <path class="hair" d="M-13-74C-21-62-16-54-19-45-21-38-16-32-9-33L9-33C15-33 18-38 15-45 13-54 17-62 13-74z"/>
  <path class="skirt" d="M-8-41H8.5L14-21C6-18-6-18-13.5-21z"/><path class="pleat" d="M-3.5-40-6-20M.5-40v21M4.5-40 7.5-20"/>
  <path class="arm back" d="M-8-51C-12-46-12-41-11-37"/><path class="knit" d="M-9-54C-5-57 5-57 9-54L11.5-37C5-34.5-5-34.5-11-37z"/><path class="cuff" d="M-11-39C-5-36.5 5-36.5 11.5-39V-36C5-33.5-5-33.5-11.3-36z"/>
  <path class="strap" d="M-7-55 9-35"/><rect class="satchel" x="5" y="-38" width="13" height="11" rx="3"/><path class="flap" d="M5-35a3 3 0 0 1 3-3h7a3 3 0 0 1 3 3c-2 4-11 4-13 0z"/>
  <g class="swing"><path class="arm" d="M7.5-51C11-47 12-43 11-38"/><circle class="skin" cx="11" cy="-36" r="2.7"/></g>
  <path class="skin" d="M-2.5-58h6v5a3 3 0 0 1-6 0z"/><path class="skin" d="M-10-70C-10-81 13-81 13.5-69 13.8-60 8-55.5 2-55.5S-10-60-10-70z"/>
  <ellipse class="blush" cx="-2" cy="-63" rx="2.6" ry="1.6"/><ellipse class="blush" cx="11" cy="-63" rx="2.2" ry="1.6"/><ellipse class="eye" cx="1.5" cy="-67" rx="1.35" ry="2"/><ellipse class="eye" cx="9" cy="-67" rx="1.35" ry="2"/><path class="lash" d="M-.8-68.5l1-.9M11.3-68.5l-1-.9M-.5-71.5c1-.8 2.3-.9 3.2-.6M8-72.1c.9-.3 2 0 2.7.5"/><path class="smile" d="M3.6-61.8c1 1.3 2.7 1.3 3.7 0"/>
  <path class="hair" d="M-13-60C-19-84-5-89 3-88 14-87 18-78 14.5-66 13.5-72 11-76 7-78 2-72-6-71-9.5-71-10-67-11-63-13-60z"/><path class="shine" d="M-8-80C-4-84 2-85 7-83"/><path class="clip" d="M-12-74l6-3.5 1.5 2.6-6 3.5z"/></g></g></g>`;

// The rest of the city, far away: soft blocks with a few different roofs. They never compete with the six places.
function skyline(L) {
  const small = L.w < 500, k = small ? .44 : 1, low = small ? 176 : 300, [top, vary] = small ? [130, 44] : [210, 70]; let x = -8, d = '', w = '';
  for (let i = 0; x < L.w; i++) {
    const b = (26 + rnd(i + 7) * 26) * k, y = top - rnd(i + 31) * vary, f = n => +n.toFixed(1), m = x + b / 2, roof = i % 5;
    d += `M${f(x)} ${low}V${f(y)}${roof === 1 ? `L${f(m)} ${f(y - 14 * k)}L${f(x + b)} ${f(y)}` : roof === 2 ? `h${f(b * .2)}v${f(-12 * k)}h${f(b * .6)}v${f(12 * k)}h${f(b * .2)}` : roof === 3 ? `a${f(b / 2)} ${f(b / 3)} 0 0 1 ${f(b)} 0` : roof === 4 ? `h${f(b / 2 - k)}v${f(-22 * k)}h${f(2 * k)}v${f(22 * k)}H${f(x + b)}` : `h${f(b)}`}V${low}z`;
    for (let r = 0; r < 7; r++) for (let q = 0; q < 3; q++) if (rnd(i * 31 + r * 7 + q) > .45) w += `M${f(x + b * (.2 + q * .24))} ${f(y + (10 + r * 12) * k)}h${f(b * .13)}v${f(5 * k)}h${f(-b * .13)}z`;
    x += b + (rnd(i + 60) > .7 ? 12 * k : 1.5 * k);
  }
  return `<g aria-hidden="true"><path class="blocks" d="${d}"/><path class="blockwin" d="${w}"/></g>`;
}

/* ---------- putting it together ---------- */
const rnd = i => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); }; // scattered, but the same every time
const stops = (id, ...cs) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${cs.map((c, i) => `<stop class="${c}" offset="${i / (cs.length - 1)}"/>`).join('')}</linearGradient>`;
export function town(state, date, { narrow, lvl, finished }) {
  const on = a.areas(state).map(a.keyOf), L0 = narrow ? TALL : WIDE, L = { ...L0, on, at: lay(L0, on) }, has = n => lvl >= n, r = road(L);
  const place = k => { const x = a.area(state, k), p = a.progress(state, k, date), [px, py] = L.at[k], s = L.s, full = p >= 1, w = Math.max(64, Math.min(160, x.name.length * 7.6 + (full ? 56 : 36)));
    return `<a class="place pl-${k} c${x.color} ${full ? 'full' : ''}" href="#day/${date}/${k}" data-k="town-${k}" data-place="${k}" aria-label="${esc(x.name)}, ${p === null ? 'nothing due' : Math.round(p * 100) + '% done'}" data-p="${(p || 0).toFixed(4)}" data-pk="w-${k}" transform="translate(${px} ${py})">
      <circle class="aura" cy="${-52 * s}" r="${88 * s}"/><ellipse class="shadow" cx="0" cy="1" rx="${50 * s}" ry="${5 * s}"/><g transform="scale(${s})"><g class="house">${PLACE[k]}</g></g>
      <g class="lab"><rect x="${-w / 2}" y="8" width="${w}" height="27" rx="13.5"/>${full ? `<path class="tk" d="M${-w / 2 + 14} 22l4 4 8-9"/>` : ''}<text x="${full ? 11 : 0}" y="26.5" text-anchor="middle">${esc(x.name.length > 16 ? x.name.slice(0, 15) + '…' : x.name)}</text></g></a>`; };
  // further away first, so nearer things overlap them
  const things = [...L.trees.map(t => [t[1], tree(t, has(4))]), ...L.lamps.map(l => [l[1], lamp(l, narrow ? .55 : 1)]), ...L.bushes.map(b => [b[1], bush(b)]), ...on.map(k => [L.at[k][1] + 1, place(k)])].sort((p, q) => p[0] - q[0]).map(t => t[1]).join('');
  return `<svg class="town" viewBox="0 0 ${L.w} ${L.h}" role="group" aria-label="Your town">
    <defs>${stops('g-far', 'far1', 'far2')}${stops('g-mid', 'mid1', 'mid2')}${stops('g-near', 'near1', 'near2')}${stops('g-land', 'land1', 'land2')}${stops('g-front', 'front1', 'front2')}<linearGradient id="g-side"><stop class="side1" offset="0"/><stop class="side2" offset=".55"/><stop class="side3" offset="1"/></linearGradient><radialGradient id="g-halo"><stop class="halo1" offset="0"/><stop class="halo2" offset="1"/></radialGradient></defs>
    <g class="stars" aria-hidden="true">${Array.from({ length: narrow ? 22 : 46 }, (_, i) => `<circle class="s${i % 3}" cx="${Math.round(rnd(i) * L.w)}" cy="${Math.round(rnd(i + 99) * (narrow ? 330 : 400) - 200)}" r="${1 + i % 3 * .5}"/>`).join('')}</g>
    ${has(7) ? `<g class="bow" aria-hidden="true">${[0, 1, 2, 3].map(i => `<circle class="b${i}" cx="${L.bow[0]}" cy="${L.bow[1]}" r="${L.bow[2] - i * (narrow ? 7 : 11)}"/>`).join('')}</g>` : ''}
    <g aria-hidden="true">${L.clouds.map(cloud).join('')}</g>
    ${finished ? `<g class="fire" aria-hidden="true">${(narrow ? [[62, 60], [196, 24], [334, 62]] : [[330, 96], [560, 70], [850, 60]]).map(([x, y], i) => `<g transform="translate(${x} ${y})"><g class="burst f${i}${narrow ? ' small' : ''}">${Array.from({ length: 16 }, (_, j) => `<path transform="rotate(${j * 22.5})" d="M0-18V-${j % 2 ? 40 : 56}"/><circle transform="rotate(${j * 22.5})" cy="-${j % 2 ? 48 : 64}" r="1.5"/>`).join('')}</g></g>`).join('')}</g>` : ''}
    <path fill="url(#g-far)" d="${L.far}"/>${skyline(L)}<path fill="url(#g-mid)" d="${L.mid}"/>
    ${has(2) ? at(L.balloon, '<g class="float"><path class="bl1" d="M0-50c28 0 41 20 41 39C41 11 16 27 9 38H-9c-7-11-32-27-32-49 0-19 13-39 41-39z"/><path class="bl2" d="M0-50c20 0 27 20 27 39C27 11 11 27 6 38H-6c-5-11-21-27-21-49 0-19 7-39 27-39z"/><path class="bl1" d="M0-50c8 0 11 20 11 39C11 11 5 27 3 38h-6c-2-11-8-27-8-49 0-19 3-39 11-39z"/><path class="rope" d="M-8 38l2 12M8 38 6 50"/><path class="bl3" d="M-9 50H9l-2 13H-7z"/></g>') : ''}
    ${has(8) ? `<g class="lan" aria-hidden="true">${[[.1, 70], [.34, 100], [.55, 90], [.7, 40], [.86, 110]].map(([x, y], i) => `<g transform="translate(${x * L.w} ${y})"><g class="float d${i % 2}"><g transform="scale(${narrow ? .62 : 1})"><circle class="halo" r="22"/><path d="M-6-12H6C13-6 13 6 7 13H-7C-13 6-13-6-6-12z"/><path class="trim" d="M-6-14H6v3H-6zM-7 12H7v3H-7zM0 15v7"/></g></g></g>`).join('')}</g>` : ''}
    <path fill="url(#g-near)" d="${L.near}"/><path fill="url(#g-land)" d="${L.land}"/><path fill="url(#g-front)" d="${L.front}"/>
    <path class="kerb" d="${r}"/><path class="road" d="${r}"/><path class="dash" id="road" d="${r}"/><g aria-hidden="true">${meadow(L, narrow ? 6 : 18)}</g>
    ${has(5) ? `<path class="wire0" d="${L.lights}"/><path class="wire" d="${L.lights}"/>` : ''}
    ${things}
    ${has(6) ? at(L.pond, '<ellipse class="bank" cx="0" cy="1" rx="72" ry="21"/><ellipse class="water" cx="0" cy="0" rx="65" ry="17"/><path class="rip" d="M-40 5h20M20-6h18M8 9h14"/><g class="duck"><path class="dk" d="M-15-8c4 3 8 2 12 0 3-1 8-2 12-1 3 9-4 14-11 14S-14 1-15-8z"/><circle class="dk" cx="9" cy="-14" r="6.5"/><path class="bk" d="M14.5-15l7 2.5-7 2z"/><circle class="eye" cx="11" cy="-15.5" r="1.1"/></g>') : ''}
    ${has(3) ? at(L.cat, '<ellipse class="shadow" cx="2" cy="1" rx="14" ry="3"/><path class="tail" d="M9-4c11 0 11-11 7-17"/><path class="kit" d="M-8 0c-1-12 2-19 8-19s10 8 10 19z"/><path class="kit" d="M-11-23l1-11 6 4h5l6-4 1 11c0 7-5 9-9.5 9s-9.5-2-9.5-9z"/><circle class="ce" cx="-5" cy="-24" r="1.3"/><circle class="ce" cx="3" cy="-24" r="1.3"/>') : ''}
    ${YOU}<path class="edge" d="${L.edge}"/></svg>`;
}
