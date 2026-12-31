// Enjoyment: the decks of ideas on the wheel, and the little picture each idea gets.
export const DECKS = {
  any: ['Anything', []], mine: ['My ideas', []],
  quick: ['Ten minutes', ['Dance to one song', 'Stretch with a playlist on', 'Make a fancy drink', 'Step outside and look at the sky', 'Text someone a good memory', 'Doodle on paper', 'Light a candle and do nothing', 'Water the plants and say hello']],
  cosy: ['Cosy night in', ['Film night with snacks', 'A long bath', 'Face mask and a playlist', 'Read in bed early', 'Bake something sweet', 'Re-watch a comfort show', 'Do a puzzle', 'Phone away for an hour']],
  out: ['Go out', ['Try a new cafe', 'Walk to watch the sunset', 'Browse a bookshop', 'Picnic in the park', 'Visit a museum', 'Go to a market', 'Get ice cream', 'Take a different way home']],
  people: ['With someone', ['Call a friend', 'Cook dinner together', 'Board game night', 'Plan a small trip together', 'Coffee with a friend', 'Send a voice note', 'Karaoke at home', 'Swap playlists']],
  make: ['Make something', ['Take ten photos on a walk', 'Paint something small', 'Make a playlist for this month', 'Try a new recipe', 'Make a collage', 'Write one page about today', 'Rearrange a corner of your room', 'Learn a song']],
};
const KINDS = [
  ['film', /film|movie|show|episode|watch(?! the sunset)|cinema|series/], ['music', /music|album|song|playlist|danc|sing|concert|karaoke/], ['game', /game|puzzle|\bplay\b/],
  ['art', /draw|paint|doodle|photo|craft|collage|knit|make a|rearrange/], ['people', /call|friend|family|text|voice|date night|together|mum|mom|dad/],
  ['food', /cook|coffee|cafe|café|bake|baking|eat|tea\b|drink|restaurant|dinner|lunch|brunch|ice cream|dessert|recipe|snack|market/], ['book', /read|novel|book|poem|journal|write/],
  ['walk', /walk|park|hike|sun|sky|outside|beach|bike|museum|trip|garden|plant|picnic|way home|swim/], ['rest', /nothing|bath|nap|rest|stretch|candle|sleep|mask|phone away|spa/],
];
export const kindOf = text => KINDS.find(([, re]) => re.test(text.toLowerCase()))?.[0] || 'star';
// Eight ideas for the wheel, shuffled.
export function ride(deck, mine) {
  const all = Object.values(DECKS).flatMap(d => d[1]), pool = deck === 'mine' && mine.length ? mine : DECKS[deck]?.[1].length ? DECKS[deck][1] : [...mine, ...all];
  const mix = [...new Set(pool)]; for (let i = mix.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [mix[i], mix[j]] = [mix[j], mix[i]]; }
  return Array.from({ length: 8 }, (_, i) => mix[i % mix.length]);
}
// Drawn around 0,0, about 50 across, in the area's own tones.
const ART = {
  film: '<circle class="t1" cx="-10" cy="-12" r="8"/><circle class="t1" cx="2" cy="-17" r="9"/><circle class="t1" cx="12" cy="-10" r="8"/><path class="t4" d="M-18-7H18L13 24H-13z"/><path class="t1" d="M-9-7h6l1 31h-5zM5-7h6L8 24H3z"/>',
  music: '<circle class="t4" r="24"/><circle class="t3" r="17"/><circle class="t4" r="14"/><circle class="t1" r="8"/><circle class="t4" r="2.5"/>',
  game: '<rect class="t4" x="-21" y="-21" width="42" height="42" rx="10"/><g class="t1"><circle cx="-10" cy="-10" r="4"/><circle cx="10" cy="-10" r="4"/><circle r="4"/><circle cx="-10" cy="10" r="4"/><circle cx="10" cy="10" r="4"/></g>',
  art: '<path class="t4" d="M0-22C16-22 25-11 25 0 25 9 17 9 12 9 5 9 6 14 7 18 8 22 4 23 0 23-15 23-25 13-25 0S-14-22 0-22z"/><g class="t1"><circle cx="-13" cy="-3" r="4.500"/><circle cx="-4" cy="-13" r="4.500"/><circle cx="9" cy="-11" r="4.500"/></g><circle class="t3" cx="-9" cy="9" r="4.500"/>',
  people: '<path class="t3" d="M-22-20H8a5 5 0 0 1 5 5V-3a5 5 0 0 1-5 5H-10l-8 8V2h-4a5 5 0 0 1-5-5v-12a5 5 0 0 1 5-5z"/><path class="t4" d="M-4-6H22a5 5 0 0 1 5 5V11a5 5 0 0 1-5 5h-2v8l-8-8H-4a5 5 0 0 1-5-5V-1a5 5 0 0 1 5-5z"/><g class="t1"><circle cx="1" cy="5" r="2.500"/><circle cx="9" cy="5" r="2.500"/><circle cx="17" cy="5" r="2.500"/></g>',
  food: '<path class="t3" d="M-8-24c-5 5 5 7 0 12h4c5-5-5-7 0-12zM4-24c-5 5 5 7 0 12h4c5-5-5-7 0-12z"/><path class="t4" d="M14-3h6a8 8 0 0 1 0 16h-7V8h6a3 3 0 0 0 0-6h-5z"/><path class="t4" d="M-20-7H15V8a12 12 0 0 1-12 12H-8A12 12 0 0 1-20 8z"/><path class="t1" d="M-20-7H15v5H-20z"/>',
  book: '<path class="t4" d="M-26-15C-16-19-6-17 0-11 6-17 16-19 26-15V17C16 13 6 15 0 21-6 15-16 13-26 17z"/><path class="t1" d="M-22-12C-14-14-7-13-2-8V14C-8 10-15 10-22 12zM22-12C14-14 7-13 2-8V14C8 10 15 10 22 12z"/>',
  walk: '<circle class="t1" cx="12" cy="-13" r="8"/><path class="t3" d="M-27 19-10-10 8 19z"/><path class="t4" d="M-10 19 9-4 27 19z"/><path class="t1" d="M-10-10l5 9-5-2-5 2z"/>',
  rest: '<path class="t4" d="M6-23A23 23 0 1 0 22 9 19 19 0 0 1 6-23z"/><path class="t1" d="M15-17l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
  star: '<path class="t4" d="M0-25l7 16 17 2-13 11 4 17L0 12-15 21l4-17L-24-7l17-2z"/><circle class="t1" cx="-4" cy="-4" r="4"/>',
};
export const art = kind => ART[kind].replace(/(\d\.\d)00/g, '$1');
