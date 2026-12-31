// The town on the Day page: one place per area, a road between them, and you walking along it.
// Each place is drawn around its own base at 0,0 in five soft tones of its area's colour (w1 wall to w5 door).
// Parts that change as an area fills up (windows, stairs, steam, wheel) follow --p in styles.css.
import * as a from './areas.js';
import { esc } from './ui.js';

/* ---------- small parts ---------- */
const win = (n, x, y, w, h, arch = false) => { const r = arch ? w / 2 : 3, shape = (cls, e) => arch
  ? `<path class="${cls}" d="M${x - e} ${y + h + e}V${y + w / 2}a${r + e} ${r + e} 0 0 1 ${w + e * 2} 0V${y + h + e}z"/>` : `<rect class="${cls}" x="${x - e}" y="${y - e}" width="${w + e * 2}" height="${h + e * 2}" rx="${r + e}"/>`;
  return `${shape('w1', 2.5)}${shape('pane', 0)}${shape(`lit l${n}`, 0)}<path class="bar" d="M${x + w / 2} ${y}v${h}M${x} ${y + h * .52}h${w}"/><rect class="w4" x="${x - 4}" y="${y + h + 2}" width="${w + 8}" height="3.5" rx="1.7"/>`; };
const door = (x, w, h) => `<path class="w1" d="M${x - 3} 0V${-h + w / 2}a${w / 2 + 3} ${w / 2 + 3} 0 0 1 ${w + 6} 0V0z"/><path class="w5" d="M${x} 0V${-h + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V0z"/><path class="w4" d="M${x + 4} ${-h * .42}V${-h + w / 2}a${w / 2 - 4} ${w / 2 - 4} 0 0 1 ${w - 8} 0v${h * .58 - w / 2}z"/><circle class="w1" cx="${x + w - 5}" cy="${-h * .34}" r="1.6"/>`;
const flowers = (x, y, w) => { const n = Math.round(w / 6); return `<g>${Array.from({ length: n }, (_, i) => `<circle class="lf${1 + i % 2}" cx="${x + 3 + i * (w - 6) / (n - 1)}" cy="${y - 2 - i % 2}" r="4"/>`).join('')}${Array.from({ length: n }, (_, i) => `<circle class="w${i % 2 ? 1 : 3}" cx="${x + 3 + i * (w - 6) / (n - 1)}" cy="${y - 4 - (i % 3)}" r="2"/>`).join('')}<rect class="w4" x="${x}" y="${y}" width="${w}" height="6" rx="2"/></g>`; };
const pot = (x, s = 1) => `<g transform="translate(${x} 0) scale(${s})"><circle class="lf2" cx="-5" cy="-19" r="7"/><circle class="lf1" cx="5" cy="-20" r="7.5"/><circle class="lf1" cx="0" cy="-27" r="7.5"/><path class="w4" d="M-8-13H8L6 0H-6z"/><path class="w5" d="M-9-15H9v4H-9z"/></g>`;
const wall = d => `<path class="w2" d="${d}"/><path class="lightside" d="${d}"/>`;
const scallops = (x, y, w, n) => Array.from({ length: n }, (_, i) => { const s = w / n; return `<path class="${i % 2 ? 'w1' : 'w4'}" d="M${x + i * s} ${y}h${s}v13a${s / 2} ${s / 2} 0 0 1-${s} 0z"/>`; }).join('');

/* ---------- the six places ---------- */
const PLACE = {
  gym: `${wall('M-84-66H84V0H-84z')}<path class="w4" d="M-92-64C-92-112 92-112 92-64z"/><path class="w3" d="M-74-64C-72-97 72-97 74-64z"/><path class="w1" d="M-94-68h188v7H-94z"/>
    <path class="w5" d="M-26-101h5v16h-5zM21-101h5v16h-5z"/><g class="p-lift"><rect class="w5" x="-46" y="-111" width="92" height="6" rx="3"/><rect class="w4" x="-40" y="-127" width="12" height="38" rx="6"/><rect class="w3" x="-27" y="-121" width="8" height="26" rx="4"/><rect class="w4" x="28" y="-127" width="12" height="38" rx="6"/><rect class="w3" x="19" y="-121" width="8" height="26" rx="4"/></g>
    ${win(1, -72, -50, 38, 34)}${win(2, 34, -50, 38, 34)}<path class="w1" d="M-23 0V-32a23 23 0 0 1 46 0V0z"/><path class="w5" d="M-19 0V-31a19 19 0 0 1 38 0V0z"/><path class="w3" d="M-15-4V-30a15 15 0 0 1 13.5-14V-4zM1.5-4V-44A15 15 0 0 1 15-30V-4z"/><path class="w1" d="M-5-24h2v9h-2zM3-24h2v9H3z"/>
    <path class="w3" d="M-84-6H-28V0H-84zM28-6H84V0H28z"/>${pot(-92, .95)}${pot(92, .95)}`,
  steps: `${wall('M-31 0-21-124H21L31 0z')}
    ${[[-29.5, -14, 29, -32], [-27.5, -44, 27, -60], [-25, -72, 24.5, -87], [-23, -99, 22, -113]].map(([x, y, u, v], i) => `<path class="stair" d="M${x} ${y}Q2 ${y + 6} ${u} ${v}"/><path class="stair climb up${i + 1}" pathLength="1" d="M${x} ${y}Q2 ${y + 6} ${u} ${v}"/>`).join('')}
    ${door(-9, 18, 32)}<path class="w4" d="M-32-130h64l-4 9h-56z"/><path class="rail" d="M-33-130v-13h66v13M-22-143v13M-11-143v13M0-143v13M11-143v13M22-143v13"/>
    <path class="w1" d="M-19-164h38v34h-38z"/>${win(4, -13, -159, 10, 20, true)}${win(4, 3, -159, 10, 20, true)}<path class="w4" d="M-25-163C-23-187-8-196 0-198 8-196 23-187 25-163z"/><path class="w3" d="M-25-163C-23-187-8-196 0-198-6-190-10-178-10-163z"/><path class="w1" d="M-27-166h54v5h-54z"/>
    <path class="pole" d="M0-197v-28"/><g class="p-flag"><path class="w4" d="M1-225c9-5 15 4 26 0v15c-11 4-17-5-26 0z"/></g>${pot(-42, .8)}${pot(43, .95)}`,
  food: `${wall('M-68-78H68V0H-68z')}<path class="w4" d="M-62-116H62L76-76H-76z"/><path class="w3" d="M-62-116H-34L-44-76H-76z"/><path class="w5" d="M40-136h15v24H40z"/><path class="w1" d="M37-139h21v5H37z"/>
    <g class="p-steam"><path class="puff" d="M44-143c-8-8 8-12 0-21"/><path class="puff" d="M52-147c-8-8 8-12 0-21"/></g>
    <path class="w1" d="M-24-76V-104L0-124l24 20v28z"/><path class="w5" d="M-29-101 0-127 29-101l-5 3L0-119-24-98z"/>${win(3, -9, -103, 18, 20, true)}
    ${win(1, -57, -46, 27, 28)}${win(2, -20, -46, 27, 28)}${flowers(-60, -13, 33)}${flowers(-23, -13, 33)}${door(25, 26, 46)}${scallops(-76, -76, 152, 10)}<path class="w5" d="M-77-79H77v5H-77z"/>
    <path class="pole" d="M-100-3V-70"/><path class="w4" d="M-130-52C-126-72-108-76-100-76S-74-72-70-52z"/><path class="w1" d="M-112-52C-111-68-104-76-100-76S-89-68-88-52z"/><path class="w5" d="M-118-24h36v4h-36z"/><path class="w1" d="M-108-32h11v8h-11z"/>${pot(76, .9)}`,
  work: `${wall('M-50-138H50V0H-50z')}<path class="w4" d="M-58-136-44-178H44l14 42z"/><path class="w3" d="M-58-136-44-178h22l-8 42z"/><path class="w1" d="M-60-140H60v6H-60z"/>
    <path class="w1" d="M-16-140v-20a16 16 0 0 1 32 0v20z"/>${win(3, -10, -164, 20, 22, true)}<path class="w5" d="M28-196h12v20H28z"/><g class="roofgarden"><circle class="lf2" cx="-30" cy="-181" r="7"/><circle class="lf1" cx="-20" cy="-183" r="8"/></g>
    ${win(2, -38, -125, 18, 30, true)}${win(2, -9, -125, 18, 30, true)}${win(2, 20, -125, 18, 30, true)}<path class="w3" d="M-50-88H50v4H-50z"/>${win(1, -38, -75, 18, 28, true)}${win(1, 20, -75, 18, 28, true)}${flowers(-43, -42, 28)}${flowers(15, -42, 28)}
    <path class="w1" d="M-14-46h28v-26a14 14 0 0 0-28 0z"/>${win(1, -9, -74, 18, 26, true)}${door(-13, 26, 38)}<path class="w4" d="M-22-42H22l5 9H-27z"/><path class="w3" d="M-50-5H-18V0H-50zM18-5H50V0H18z"/>${pot(-60, .95)}${pot(60, .8)}`,
  notes: `${wall('M-60-64H46V0H-60z')}<path class="w4" d="M-72-60-7-118 58-60z"/><path class="w3" d="M-72-60-7-118-24-60z"/><path class="w1" d="M-74-63H60v6H-74z"/>
    <circle class="w1" cx="-7" cy="-81" r="14"/><circle class="pane" cx="-7" cy="-81" r="11"/><circle class="lit l3" cx="-7" cy="-81" r="11"/><path class="bar" d="M-7-92v22M-18-81H4"/>
    ${win(1, -50, -46, 24, 27)}${flowers(-54, -14, 32)}${door(-18, 24, 42)}${win(2, 16, -46, 22, 27)}${flowers(12, -14, 30)}
    <path class="w3" d="M54-104h30V0H54z"/><path class="w4" d="M74-104h10V0H74z"/><path class="w2" d="M64-104h10V0H64z"/><path class="w1" d="M52-112h34v9H52z"/><path class="w1" d="M54-112 69-148l15 36z"/><path class="w5" d="M63.5-134 69-148l5.5 14z"/><path class="w5" d="M52-10h34V0H52z"/>
    <g class="p-plane"><path class="w1" d="M96-134l34-14-14 30-7-11z"/><path class="w3" d="M109-129l21-19-14 30z"/></g>
    <g><path class="w5" d="M-98-6h26v6h-26z"/><path class="w3" d="M-95-12h24v6h-24z"/><path class="w4" d="M-97-18h22v6h-22z"/></g>${pot(98, .9)}`,
  enjoy: `<path class="w4" d="M-38 0-3-92h6L38 0h-7L0-80-31 0z"/><g class="wheel"><circle class="rim" cx="0" cy="-92" r="62"/><circle class="rim2" cx="0" cy="-92" r="54"/><circle class="rim2" cx="0" cy="-92" r="26"/>${[0, 45, 90, 135].map(d => `<path class="spoke" transform="rotate(${d} 0 -92)" d="M0-154V-30"/>`).join('')}
    ${Array.from({ length: 16 }, (_, i) => `<circle class="lit l${1 + i % 4}" cx="0" cy="-154" r="2.6" transform="rotate(${i * 22.5 + 11.25} 0 -92)"/>`).join('')}${Array.from({ length: 8 }, (_, i) => `<g transform="rotate(${i * 45} 0 -92)"><circle class="w1" cx="0" cy="-154" r="13"/><circle class="${['w4', 'w3', 'w2', 'w3'][i % 4]}" cx="0" cy="-154" r="11"/><path class="pane" d="M-7.5-156a7.5 7.5 0 0 1 15 0z"/><path class="lit l${1 + i % 4}" d="M-7.5-156a7.5 7.5 0 0 1 15 0z"/></g>`).join('')}</g>
    <circle class="w5" cx="0" cy="-92" r="9"/><circle class="w1" cx="0" cy="-92" r="4"/><path class="w5" d="M-50-7H50V0H-50z"/><path class="w3" d="M-44-12H44v5H-44z"/>
    <path class="w1" d="M58-38h32V0H58z"/><path class="w2" d="M66-38h8V0h-8zM82-38h8V0h-8z"/>${win(1, 65, -30, 18, 13)}${scallops(53, -40, 42, 6)}<path class="w4" d="M53-40 74-58 95-40z"/>${pot(-58, .85)}`,
};

/* ---------- two layouts of the same town: wide for a laptop, tall for a phone ---------- */
const WIDE = { w: 1200, h: 480, spots: { notes: [142, 344, 1.1], food: [358, 276, 1.02], gym: [556, 366, 1.08], steps: [738, 266, .96], work: [912, 356, 1.08], enjoy: [1082, 284, 1.1] }, order: ['notes', 'food', 'gym', 'steps', 'work', 'enjoy'], ends: [[-40, 420], [1240, 362]],
  far: 'M0 215C80 140 150 130 235 185S390 190 470 160 640 100 740 165 900 210 990 170 1130 110 1200 145V480H0z', mid: 'M0 262C110 190 210 180 330 222S540 226 650 196 830 186 930 226 1100 226 1200 186V480H0z', near: 'M0 290C140 236 260 232 400 250S640 250 760 232 1040 238 1200 258V480H0z', land: 'M0 322C170 268 350 268 520 288S860 262 1200 290V480H0z', front: 'M0 404C200 348 420 362 640 398S1000 372 1200 388V480H0z', edge: 'M0 481V462C220 432 460 440 660 462S1040 466 1200 450V481z',
  trees: [[22, 326, 1.1, 1], [242, 296, .7, 2], [452, 288, .85, 1], [474, 296, .6, 2], [642, 284, .9, 0], [664, 288, .62, 2], [824, 286, .85, 1], [1000, 304, .85, 0], [244, 428, 1.15, 0], [688, 438, 1.2, 1], [1026, 432, 1.1, 0]], lamps: [[438, 352], [652, 412], [818, 372]], bushes: [[60, 432, 1], [420, 420, .9], [820, 446, 1], [1150, 420, 1]],
  balloon: [600, 46, 1], cat: [30, 366, 1], pond: [868, 440, 1], bow: [560, 250, 220], lights: 'M218 214Q256 268 286 206', clouds: [[470, 54, 1], [872, 92, .8], [1010, 38, .7], [70, 108, .75]] };
const TALL = { w: 390, h: 536, spots: { steps: [100, 178, .58], enjoy: [284, 184, .64], work: [100, 322, .54], gym: [280, 320, .56], notes: [98, 462, .58], food: [288, 464, .58] }, order: ['notes', 'food', 'gym', 'work', 'steps', 'enjoy'], ends: [[-30, 514], [420, 222]],
  far: 'M0 128C40 70 84 66 130 100S220 104 260 80 340 50 390 86V536H0z', mid: 'M0 156C50 112 100 112 160 136S280 122 390 116V536H0z', near: 'M0 172C70 138 140 144 210 154S330 144 390 152V536H0z', land: 'M0 192C90 154 200 162 270 168S360 168 390 172V536H0z', front: 'M0 388C100 350 200 358 270 372S360 366 390 362V536H0z', edge: 'M0 537V528C80 518 170 521 230 527S340 528 390 522V537z',
  trees: [[20, 186, .54, 1], [192, 172, .5, 0], [374, 190, .5, 1], [18, 324, .54, 0], [192, 330, .5, 1], [376, 326, .48, 0], [16, 452, .54, 1], [378, 460, .46, 0], [194, 454, .48, 0]], lamps: [[48, 250], [206, 384], [346, 392]], bushes: [[372, 392, .5]],
  balloon: [194, 34, .5], cat: [30, 474, .64], pond: [192, 252, .4], bow: [196, 172, 122], lights: 'M136 404Q186 430 240 402', clouds: [[50, 30, .45], [322, 36, .42]] };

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
const stop = (L, k) => { const [x, y, s] = L.spots[k]; return [x, y + (L === TALL ? 31 : 34) + 14 * s]; };
function road(L) {
  const p = [L.ends[0], ...L.order.map(k => stop(L, k)), L.ends[1]]; let d = `M${p[0]}`;
  for (let i = 0; i < p.length - 1; i++) { // a smooth curve through every stop
    const a0 = p[Math.max(0, i - 1)], b = p[i], q = p[i + 1], e = p[Math.min(p.length - 1, i + 2)], f = n => +n.toFixed(1);
    d += `C${f(b[0] + (q[0] - a0[0]) / 6)} ${f(b[1] + (q[1] - a0[1]) / 6)} ${f(q[0] - (e[0] - b[0]) / 6)} ${f(q[1] - (e[1] - b[1]) / 6)} ${q}`;
  }
  return d;
}

/* ---------- you ---------- */
const leg = (cls, x) => `<g class="leg ${cls}"><path class="skinline" d="M${x}-32V-9"/><path class="sock" d="M${x}-13V-6"/><path class="shoe" d="M${x - 3.5}-6h6.5c3 .5 5 2.5 5 6h-11.500z"/></g>`;
const YOU = `<g id="me"><ellipse class="shadow" cx="0" cy="1" rx="17" ry="4"/><g class="who">
  ${leg('la', -4.5)}${leg('lb', 4.5)}<g transform="translate(0 -7)">
  <path class="hair" d="M-13-74C-21-62-16-54-19-45-21-38-16-32-9-33L9-33C15-33 18-38 15-45 13-54 17-62 13-74z"/>
  <path class="skirt" d="M-8-41H8.5L14-21C6-18-6-18-13.5-21z"/><path class="pleat" d="M-3.5-40-6-20M.5-40v21M4.5-40 7.5-20"/>
  <path class="arm back" d="M-8-51C-12-46-12-41-11-37"/><path class="knit" d="M-9-54C-5-57 5-57 9-54L11.5-37C5-34.5-5-34.5-11-37z"/><path class="cuff" d="M-11-39C-5-36.5 5-36.5 11.5-39V-36C5-33.5-5-33.5-11.3-36z"/>
  <path class="strap" d="M-7-55 9-35"/><rect class="satchel" x="5" y="-38" width="13" height="11" rx="3"/><path class="flap" d="M5-35a3 3 0 0 1 3-3h7a3 3 0 0 1 3 3c-2 4-11 4-13 0z"/>
  <g class="swing"><path class="arm" d="M7.5-51C11-47 12-43 11-38"/><circle class="skin" cx="11" cy="-36" r="2.7"/></g>
  <path class="skin" d="M-2.5-58h6v5a3 3 0 0 1-6 0z"/><path class="skin" d="M-10-70C-10-81 13-81 13.5-69 13.8-60 8-55.5 2-55.5S-10-60-10-70z"/>
  <ellipse class="blush" cx="-2" cy="-63" rx="2.6" ry="1.6"/><ellipse class="blush" cx="11" cy="-63" rx="2.2" ry="1.6"/><ellipse class="eye" cx="1.5" cy="-67" rx="1.350" ry="2"/><ellipse class="eye" cx="9" cy="-67" rx="1.350" ry="2"/><path class="lash" d="M-.8-68.5l1-.9M11.3-68.5l-1-.9M-.5-71.5c1-.8 2.3-.9 3.2-.6M8-72.1c.9-.3 2 0 2.7.5"/><path class="smile" d="M3.6-61.8c1 1.3 2.7 1.3 3.7 0"/>
  <path class="hair" d="M-13-60C-19-84-5-89 3-88 14-87 18-78 14.5-66 13.5-72 11-76 7-78 2-72-6-71-9.5-71-10-67-11-63-13-60z"/><path class="shine" d="M-8-80C-4-84 2-85 7-83"/><path class="clip" d="M-12-74l6-3.5 1.5 2.6-6 3.5z"/></g></g></g>`;

/* ---------- putting it together ---------- */
const rnd = i => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); }; // scattered, but the same every time
const stops = (id, ...cs) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${cs.map((c, i) => `<stop class="${c}" offset="${i / (cs.length - 1)}"/>`).join('')}</linearGradient>`;
export function town(state, date, { narrow, lvl, finished }) {
  const L = narrow ? TALL : WIDE, on = L.order.filter(k => a.area(state, k)?.on), has = n => lvl >= n, r = road(L);
  const place = k => { const x = a.area(state, k), p = a.progress(state, k, date), [px, py, s] = L.spots[k], full = p >= 1, w = Math.max(64, Math.min(160, x.name.length * 7.6 + (full ? 56 : 36)));
    return `<a class="place pl-${k} c${x.color} ${full ? 'full' : ''}" href="#day/${date}/${k}" data-k="town-${k}" data-place="${k}" aria-label="${esc(x.name)}, ${p === null ? 'nothing due' : Math.round(p * 100) + '% done'}" data-p="${(p || 0).toFixed(4)}" data-pk="w-${k}" transform="translate(${px} ${py})">
      <ellipse class="shadow" cx="0" cy="1" rx="${96 * s}" ry="${8 * s}"/><g transform="scale(${s})"><g class="house">${PLACE[k]}</g></g>
      <g class="lab"><rect x="${-w / 2}" y="8" width="${w}" height="27" rx="13.5"/>${full ? `<path class="tk" d="M${-w / 2 + 14} 22l4 4 8-9"/>` : ''}<text x="${full ? 11 : 0}" y="26.5" text-anchor="middle">${esc(x.name.length > 16 ? x.name.slice(0, 15) + '…' : x.name)}</text></g></a>`; };
  // further away first, so nearer things overlap them
  const things = [...L.trees.map(t => [t[1], tree(t, has(4))]), ...L.lamps.map(l => [l[1], lamp(l, narrow ? .55 : 1)]), ...L.bushes.map(b => [b[1], bush(b)]), ...on.map(k => [L.spots[k][1] + 1, place(k)])].sort((p, q) => p[0] - q[0]).map(t => t[1]).join('');
  return `<svg class="town" viewBox="0 0 ${L.w} ${L.h}" role="group" aria-label="Your town">
    <defs>${stops('g-far', 'far1', 'far2')}${stops('g-mid', 'mid1', 'mid2')}${stops('g-near', 'near1', 'near2')}${stops('g-land', 'land1', 'land2')}${stops('g-front', 'front1', 'front2')}<linearGradient id="g-side"><stop class="side1" offset="0"/><stop class="side2" offset=".55"/><stop class="side3" offset="1"/></linearGradient><radialGradient id="g-halo"><stop class="halo1" offset="0"/><stop class="halo2" offset="1"/></radialGradient></defs>
    <g class="stars" aria-hidden="true">${Array.from({ length: narrow ? 22 : 46 }, (_, i) => `<circle class="s${i % 3}" cx="${Math.round(rnd(i) * L.w)}" cy="${Math.round(rnd(i + 99) * (narrow ? 330 : 400) - 200)}" r="${1 + i % 3 * .5}"/>`).join('')}</g>
    ${has(7) ? `<g class="bow" aria-hidden="true">${[0, 1, 2, 3].map(i => `<circle class="b${i}" cx="${L.bow[0]}" cy="${L.bow[1]}" r="${L.bow[2] - i * (narrow ? 7 : 11)}"/>`).join('')}</g>` : ''}
    <g aria-hidden="true">${L.clouds.map(cloud).join('')}</g>
    ${finished ? `<g class="fire" aria-hidden="true">${(narrow ? [[62, 60], [196, 24], [334, 62]] : [[330, 96], [560, 70], [850, 60]]).map(([x, y], i) => `<g transform="translate(${x} ${y})"><g class="burst f${i}${narrow ? ' small' : ''}">${Array.from({ length: 16 }, (_, j) => `<path transform="rotate(${j * 22.5})" d="M0-18V-${j % 2 ? 40 : 56}"/><circle transform="rotate(${j * 22.5})" cy="-${j % 2 ? 48 : 64}" r="1.5"/>`).join('')}</g></g>`).join('')}</g>` : ''}
    <path fill="url(#g-far)" d="${L.far}"/><path fill="url(#g-mid)" d="${L.mid}"/>
    ${has(2) ? at(L.balloon, '<g class="float"><path class="bl1" d="M0-50c28 0 41 20 41 39C41 11 16 27 9 38H-9c-7-11-32-27-32-49 0-19 13-39 41-39z"/><path class="bl2" d="M0-50c20 0 27 20 27 39C27 11 11 27 6 38H-6c-5-11-21-27-21-49 0-19 7-39 27-39z"/><path class="bl1" d="M0-50c8 0 11 20 11 39C11 11 5 27 3 38h-6c-2-11-8-27-8-49 0-19 3-39 11-39z"/><path class="rope" d="M-8 38l2 12M8 38 6 50"/><path class="bl3" d="M-9 50H9l-2 13H-7z"/></g>') : ''}
    ${has(8) ? `<g class="lan" aria-hidden="true">${[[.1, 70], [.34, 100], [.55, 90], [.7, 40], [.86, 110]].map(([x, y], i) => `<g transform="translate(${x * L.w} ${y})"><g class="float d${i % 2}"><g transform="scale(${narrow ? .62 : 1})"><circle class="halo" r="22"/><path d="M-6-12H6C13-6 13 6 7 13H-7C-13 6-13-6-6-12z"/><path class="trim" d="M-6-14H6v3H-6zM-7 12H7v3H-7zM0 15v7"/></g></g></g>`).join('')}</g>` : ''}
    <path fill="url(#g-near)" d="${L.near}"/><path fill="url(#g-land)" d="${L.land}"/><path fill="url(#g-front)" d="${L.front}"/>
    <path class="kerb" d="${r}"/><path class="road" d="${r}"/><path class="dash" id="road" d="${r}"/><g aria-hidden="true">${meadow(L, narrow ? 9 : 44)}</g>
    ${has(5) ? `<path class="wire0" d="${L.lights}"/><path class="wire" d="${L.lights}"/>` : ''}
    ${things}
    ${has(6) ? at(L.pond, '<ellipse class="bank" cx="0" cy="1" rx="72" ry="21"/><ellipse class="water" cx="0" cy="0" rx="65" ry="17"/><path class="rip" d="M-40 5h20M20-6h18M8 9h14"/><g class="duck"><path class="dk" d="M-15-8c4 3 8 2 12 0 3-1 8-2 12-1 3 9-4 14-11 14S-14 1-15-8z"/><circle class="dk" cx="9" cy="-14" r="6.5"/><path class="bk" d="M14.5-15l7 2.5-7 2z"/><circle class="eye" cx="11" cy="-15.5" r="1.1"/></g>') : ''}
    ${has(3) ? at(L.cat, '<ellipse class="shadow" cx="2" cy="1" rx="14" ry="3"/><path class="tail" d="M9-4c11 0 11-11 7-17"/><path class="kit" d="M-8 0c-1-12 2-19 8-19s10 8 10 19z"/><path class="kit" d="M-11-23l1-11 6 4h5l6-4 1 11c0 7-5 9-9.5 9s-9.5-2-9.5-9z"/><circle class="ce" cx="-5" cy="-24" r="1.3"/><circle class="ce" cx="3" cy="-24" r="1.3"/>') : ''}
    ${YOU}<path class="edge" d="${L.edge}"/></svg>`;
}
