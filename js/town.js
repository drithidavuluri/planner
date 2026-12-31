// The town on the Day page: one place per area, a road between them, and you walking along it.
// Each place is drawn around its own base at 0,0 in the four tones of its area's colour (t1 to t4).
// Parts that change as an area fills up (windows, stairs, steam, wheel) follow --p in styles.css.
import * as a from './areas.js';
import { esc } from './ui.js';

const win = (n, x, y, w, h) => `<rect class="pane" x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/><rect class="lit l${n}" x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/>`;
const PLACE = {
  gym: `<path class="t2" d="M-78-82H78V0H-78z"/><path class="t3" d="M50-82H78V0H50z"/><rect class="t4" x="-84" y="-92" width="168" height="13" rx="5"/>
    ${win(1, -66, -64, 36, 40)}${win(2, -24, -64, 36, 40)}<path class="t4" d="M20-52h24V0H20z"/><path class="t1" d="M37-28h3v8h-3zM-78-10H20V0H-78z"/>
    <path class="t3" d="M-34-104h5v14h-5zM29-104h5v14h-5z"/><g class="p-lift"><path class="t4" d="M-38-112h76v7h-76z"/><rect class="t3" x="-46" y="-127" width="15" height="37" rx="6"/><rect class="t4" x="-55" y="-120" width="10" height="23" rx="4"/><rect class="t3" x="31" y="-127" width="15" height="37" rx="6"/><rect class="t4" x="45" y="-120" width="10" height="23" rx="4"/></g>`,
  steps: `<path class="s3" d="M-24 0-16-118M24 0 16-118M-22-28 20-56M22-28-20-56M-20-58 18-86M20-58-18-86"/>
    <path class="s2" d="M58 0 -26-32 30-62 -22-92 14-118"/><path class="s4 climb" pathLength="1" d="M58 0 -26-32 30-62 -22-92 14-118"/>
    <path class="t4" d="M-40-124h80v8h-80z"/><path class="t1" d="M-30-156h60v32h-60z"/><path class="t2" d="M14-156h16v32H14z"/>${win(4, -22, -149, 14, 18)}${win(4, -3, -149, 14, 18)}<path class="t3" d="M-40-154 0-182l40 28z"/><path class="t4" d="M0-182l40 28H20z"/>
    <path class="s4" d="M0-182v-30"/><g class="p-flag"><path class="t3" d="M1-212c10-5 16 4 28 0v16c-12 4-18-5-28 0z"/></g>`,
  food: `<path class="t1" d="M-66-74H66V0H-66z"/><path class="t2" d="M42-74H66V0H42z"/><path class="t3" d="M-60-100H60l12 28H-72z"/><path class="t4" d="M34-122h16v26H34z"/>
    <g class="p-steam"><path class="puff" d="M42-128c-8-8 8-12 0-21"/><path class="puff" d="M50-134c-8-8 8-12 0-21"/></g>
    ${win(1, -56, -46, 28, 26)}${win(2, -24, -46, 28, 26)}<path class="t4" d="M12-48h24V0H12z"/>
    ${[0, 1, 2, 3, 4, 5].map(i => `<path class="${i % 2 ? 't1' : 't4'}" d="M${-72 + i * 24}-72h24v14a12 9 0 0 1-24 0z"/>`).join('')}
    <circle class="t1" cx="0" cy="-88" r="13"/><path class="t4" d="M-9-90H9A9 9 0 0 1-9-90z"/>
    <path class="t4" d="M-104-26h34v5h-34zM-89-22h4V0h-4z"/><path class="t3" d="M-96-34h18a9 9 0 0 1-18 0z"/>`,
  work: `<path class="t2" d="M-46-150H46V0H-46z"/><path class="t3" d="M26-150H46V0H26z"/><rect class="t4" x="-52" y="-159" width="104" height="12" rx="5"/><path class="t3" d="M-30-178h28v20h-28z"/><path class="s4" d="M18-160v-24M10-176h16"/>
    ${[0, 1, 2].map(r => [0, 1, 2].map(i => win(r + 1, -36 + i * 20, -58 - r * 40, 15, 26)).join('')).join('')}<path class="t4" d="M-14-26H6V0h-20z"/><path class="t1" d="M-46-31H26v5H-46z"/>`,
  personal: `<path class="t4" d="M26-106h15v34H26z"/><path class="t1" d="M-52-58H52V0H-52z"/><path class="t2" d="M30-58H52V0H30z"/><path class="t3" d="M-64-54 0-110 64-54z"/><path class="t4" d="M0-110 64-54H40z"/><circle class="pane" cx="-2" cy="-76" r="9"/><circle class="lit l3" cx="-2" cy="-76" r="9"/>
    ${win(1, -42, -42, 24, 22)}<path class="t4" d="M-8-38a10 10 0 0 1 20 0V0H-8z"/>${win(2, 20, -42, 20, 22)}<path class="t3" d="M-46-20h32v5h-32z"/>
    <path class="t4" d="M76-26h4V0h-4z"/><path class="t3" d="M66-40h18a7 7 0 0 1 7 7v9H66z"/><g class="p-mail"><path class="t4" d="M86-52h3v18h-3zM89-52h10v8H89z"/></g>`,
  enjoy: `<path class="s4" d="M-34 0 0-86 34 0"/><g class="wheel"><circle class="s3" cx="0" cy="-86" r="60"/><circle class="s2" cx="0" cy="-86" r="42"/>${[0, 45, 90, 135].map(d => `<path class="s3" transform="rotate(${d} 0 -86)" d="M0-146V-26"/>`).join('')}${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<g transform="rotate(${i * 45} 0 -86)"><circle class="${i % 2 ? 't4' : 't2'}" cx="0" cy="-146" r="12"/><circle class="lit l${1 + i % 4}" cx="0" cy="-146" r="6"/></g>`).join('')}</g>
    <circle class="t4" cx="0" cy="-86" r="9"/><path class="t3" d="M-48-8h96v8h-96z"/><path class="t1" d="M46-34h28V0H46z"/><path class="t4" d="M42-34h36l-6-12H48z"/>${win(1, 52, -28, 16, 12)}`,
};
// Two layouts of the same town: wide for a laptop, tall for a phone.
const WIDE = { w: 1200, h: 450, spots: { personal: [140, 330, 1.15], food: [350, 262, 1], gym: [548, 344, 1.1], steps: [738, 248, .98], work: [918, 338, 1.12], enjoy: [1088, 270, 1.12] }, order: ['personal', 'food', 'gym', 'steps', 'work', 'enjoy'], ends: [[-40, 405], [1240, 345]],
  far: 'M0 210Q110 120 230 190T470 170T700 150T930 180T1200 130V450H0z', near: 'M0 250Q160 170 330 215T640 205T900 220T1200 185V450H0z', land: 'M0 290Q170 235 350 240T740 225T1200 250V450H0z', front: 'M0 372Q240 318 520 372T1200 350V450H0z', edge: 'M0 451V430Q300 404 620 432T1200 424V451z',
  trees: [[28, 318, 1], [252, 282, .8], [448, 262, .7], [462, 288, .9], [640, 262, .75], [826, 262, .8], [1005, 288, .85], [1178, 296, 1], [236, 402, 1.15], [672, 408, 1.2], [1010, 410, 1.1]], balloon: [610, 40, 1], cat: [58, 344, 1], pond: [820, 408, 1], bow: [560, 230, 210], lights: 'M190 212Q246 262 286 186', clouds: [[470, 40, 1], [860, 84, .8], [1080, 30, .9], [90, 90, .7]] };
const TALL = { w: 390, h: 540, spots: { steps: [104, 168, .72], enjoy: [282, 176, .84], work: [98, 336, .66], gym: [276, 336, .74], personal: [100, 468, .84], food: [288, 472, .78] }, order: ['personal', 'food', 'gym', 'work', 'steps', 'enjoy'], ends: [[-30, 520], [420, 222]],
  far: 'M0 130Q50 60 110 106T230 92T390 70V540H0z', near: 'M0 158Q70 104 150 134T300 122T390 130V540H0z', land: 'M0 176Q120 136 220 152T390 150V540H0z', front: 'M0 372Q110 330 230 362T390 346V540H0z', edge: 'M0 541V528Q110 514 210 528T390 522V541z',
  trees: [[22, 176, .6], [190, 172, .6], [368, 178, .6], [16, 316, .7], [180, 322, .65], [370, 324, .65], [18, 458, .75], [372, 462, .7], [192, 456, .7]], balloon: [196, 26, .62], cat: [36, 486, .85], pond: [190, 246, .5], bow: [196, 170, 130], lights: 'M134 384Q184 422 232 390', clouds: [[60, 24, .6], [300, 40, .6]] };

const tree = ([x, y, s], bloom) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="trunk" d="M-3-24h6V0h-6z"/><g class="leaf ${bloom ? 'bloom' : ''}"><path class="lf1" d="M0-82c17 0 25 16 23 32-2 17-10 28-23 28s-21-11-23-28c-2-16 6-32 23-32z"/><path class="lf2" d="M0-82c17 0 25 16 23 32-2 17-10 28-23 28 9-14 12-36 0-60z"/></g></g>`;
const cloud = ([x, y, s], i) => `<g class="cloud d${i % 2}"><path transform="translate(${x} ${y}) scale(${s})" d="M-46 14a14 14 0 0 1 4-27 22 22 0 0 1 40-8 18 18 0 0 1 28 14 11 11 0 0 1 2 21z"/></g>`;
const at = ([x, y, s = 1], inner, cls = '') => `<g class="${cls}" transform="translate(${x} ${y}) scale(${s})">${inner}</g>`;

// The road runs just in front of every place, in order.
const stop = (L, k) => { const [x, y, s] = L.spots[k]; return [x, y + 34 + 14 * s]; };
function road(L) {
  const p = [L.ends[0], ...L.order.map(k => stop(L, k)), L.ends[1]]; let d = `M${p[0]}`;
  for (let i = 0; i < p.length - 1; i++) { // a smooth curve through every stop
    const a0 = p[Math.max(0, i - 1)], b = p[i], q = p[i + 1], e = p[Math.min(p.length - 1, i + 2)], f = n => +n.toFixed(1);
    d += `C${f(b[0] + (q[0] - a0[0]) / 6)} ${f(b[1] + (q[1] - a0[1]) / 6)} ${f(q[0] - (e[0] - b[0]) / 6)} ${f(q[1] - (e[1] - b[1]) / 6)} ${q}`;
  }
  return d;
}
export const layout = narrow => narrow ? TALL : WIDE;

const YOU = `<g id="me"><ellipse class="shadow" cx="0" cy="1" rx="13" ry="3.5"/><g class="who"><path class="leg la" d="M-4-17V-1"/><path class="leg lb" d="M4-17V-1"/><path class="hair" d="M-11-50c-3 10-3 18 0 25h8z"/><path class="top" d="M-9-36C-9-41 9-41 9-36L11-15H-11z"/><path class="arm" d="M5-34l5 13"/><path class="bag" d="M-13-35h7v14h-7a4 4 0 0 1-3-4v-7a3 3 0 0 1 3-3z"/>
  <circle class="skin" cx="1" cy="-48" r="9.5"/><path class="hair" d="M-10-46C-12-62 10-64 11-51 4-51 0-54-3-55c0 5-3 8-7 9z"/><circle class="hair" cx="-6" cy="-61" r="5"/><circle class="eye" cx="6" cy="-47" r="1.2"/></g></g>`;

export function town(state, date, { narrow, lvl, finished }) {
  const L = layout(narrow), on = L.order.filter(k => a.area(state, k)?.on), has = n => lvl >= n, r = road(L);
  const place = k => { const x = a.area(state, k), p = a.progress(state, k, date), [px, py, s] = L.spots[k], full = p >= 1, w = Math.max(64, Math.min(150, x.name.length * 9.2 + (full ? 46 : 28)));
    return `<a class="place pl-${k} c${x.color} ${full ? 'full' : ''}" href="#day/${date}/${k}" data-k="town-${k}" data-place="${k}" aria-label="${esc(x.name)}, ${p === null ? 'nothing due' : Math.round(p * 100) + '% done'}" data-p="${(p || 0).toFixed(4)}" data-pk="w-${k}" transform="translate(${px} ${py})">
      <ellipse class="shadow" cx="0" cy="0" rx="${84 * s}" ry="${8 * s}"/><g transform="scale(${s})"><g class="house">${PLACE[k]}</g></g>
      <g class="lab"><rect x="${-w / 2}" y="7" width="${w}" height="27" rx="13.5"/>${full ? `<path class="tk" d="M${-w / 2 + 14} 21l4 4 8-9"/>` : ''}<text x="${full ? 9 : 0}" y="25.5" text-anchor="middle">${esc(x.name.length > 14 ? x.name.slice(0, 13) + '…' : x.name)}</text></g></a>`; };
  // further away first, so nearer things overlap them
  const things = [...L.trees.map(t => [t[1], tree(t, has(4))]), ...on.map(k => [L.spots[k][1] + 1, place(k)])].sort((p, q) => p[0] - q[0]).map(t => t[1]).join('');
  return `<svg class="town" viewBox="0 0 ${L.w} ${L.h}" role="group" aria-label="Your town">
    <g class="stars" aria-hidden="true">${Array.from({ length: narrow ? 18 : 40 }, (_, i) => `<circle class="s${i % 3}" cx="${(i * 97 + 31) % L.w}" cy="${(i * 53) % (narrow ? 190 : 270) - (narrow ? 130 : 150)}" r="${1 + i % 3 * .5}"/>`).join('')}</g>
    ${has(7) ? `<g class="bow" aria-hidden="true">${[0, 1, 2, 3].map(i => `<circle class="b${i}" cx="${L.bow[0]}" cy="${L.bow[1]}" r="${L.bow[2] - i * (narrow ? 7 : 11)}"/>`).join('')}</g>` : ''}
    <g aria-hidden="true">${L.clouds.map(cloud).join('')}</g>
    ${finished ? `<g class="fire" aria-hidden="true">${(narrow ? [[62, 60], [196, 24], [334, 62]] : [[330, 96], [560, 70], [850, 60]]).map(([x, y], i) => `<g transform="translate(${x} ${y})"><g class="burst f${i}">${Array.from({ length: 12 }, (_, j) => `<path transform="rotate(${j * 30})" d="M0-16V-${j % 2 ? 40 : 54}"/>`).join('')}</g></g>`).join('')}</g>` : ''}
    <path class="far" d="${L.far}"/><path class="near" d="${L.near}"/>
    ${has(2) ? at(L.balloon, '<g class="float"><path class="bl1" d="M0-46c26 0 38 18 38 36C38 10 14 26 8 36H-8c-6-10-30-26-30-46 0-18 12-36 38-36z"/><path class="bl2" d="M0-46c12 0 16 18 16 36C16 10 8 26 4 36h-8c-4-10-12-26-12-46 0-18 4-36 16-36z"/><path class="rope" d="M-7 36l2 12M7 36 5 48"/><rect class="bl3" x="-8" y="48" width="16" height="12" rx="3"/></g>') : ''}
    ${has(8) ? `<g class="lan" aria-hidden="true">${[[.1, 70], [.34, 100], [.55, 90], [.7, 40], [.86, 110]].map(([x, y], i) => `<g transform="translate(${x * L.w} ${y})"><g class="float d${i % 2}"><rect x="-7" y="-10" width="14" height="19" rx="5"/><path class="rope" d="M-4 9v5M4 9v5"/></g></g>`).join('')}</g>` : ''}
    <path class="land" d="${L.land}"/><path class="front" d="${L.front}"/>
    <path class="road" d="${r}"/><path class="dash" id="road" d="${r}"/>
    ${has(5) ? `<path class="wire" d="${L.lights}"/>` : ''}
    ${things}
    ${has(6) ? at(L.pond, '<ellipse class="water" cx="0" cy="0" rx="64" ry="17"/><path class="rip" d="M-38 4h22M18-5h20"/><g class="duck"><path class="dk" d="M-14-6h22c2 8-4 12-11 12S-13 2-14-6z"/><circle class="dk" cx="8" cy="-13" r="6"/><path class="bk" d="M13-13l8 2-8 2z"/><circle class="eye" cx="10" cy="-14" r="1"/></g>', 'pond') : ''}
    ${has(3) ? at(L.cat, '<path class="tail" d="M9-4c10 0 10-10 7-15"/><path class="kit" d="M-8 0c-1-12 2-18 8-18s10 8 10 18z"/><path class="kit" d="M-10-22l2-10 5 4h5l5-4 1 10c0 7-4 9-9 9s-9-2-9-9z"/><circle class="ce" cx="-5" cy="-23" r="1.2"/><circle class="ce" cx="3" cy="-23" r="1.2"/>', 'cat') : ''}
    ${YOU}<path class="edge" d="${L.edge}"/></svg>`;
}
