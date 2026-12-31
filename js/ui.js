// Small helpers shared by the screens.
import * as c from './core.js';

export const esc = v => String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]);
export const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const I = {
  day: icon('M4 5h16v15H4zM4 10h16M8 3v4M16 3v4'), week: icon('M4 5h4v14H4zM10 5h4v14h-4zM16 5h4v14h-4z'),
  month: icon('M4 4h16v16H4zM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16'), tasks: icon('M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M12 6h8M12 12h8M12 18h8'),
  progress: icon('M4 20h16M6 16v-4M12 16V5M18 16V9'), close: icon('M6 6l12 12M18 6L6 18'), settings: icon('M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4'),
  pen: icon('M4 20l1-4L16 5l3 3L8 19zM14 7l3 3'), prev: icon('M15 5l-7 7 7 7'), next: icon('M9 5l7 7-7 7'), minus: icon('M5 12h14'), plus: icon('M12 5v14M5 12h14'), check: icon('M5 12.5l4.5 4.5L19 7.5'), repeat: icon('M4 11V9a3 3 0 0 1 3-3h12l-3-3M20 13v2a3 3 0 0 1-3 3H5l3 3'),
};
export const fmt = (s, o) => c.toDate(s).toLocaleDateString(undefined, o);
export const time = t => new Date(2000, 0, 1, ...t.split(':').map(Number)).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
