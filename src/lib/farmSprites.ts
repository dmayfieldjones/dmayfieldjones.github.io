// Pixel art shared by the farm games: one character per pixel.
export const PALETTE: Record<string, string> = {
  r: '#c0392b', // flannel
  y: '#ffd95a', // blonde
  d: '#d9a62e', // blonde shadow
  s: '#f3c7a0', // skin
  k: '#1b1b28',
  h: '#b98a52', // sandy hair
  A: '#dfe6f2', // air tank, regulator
  G: '#8ff3ff', // mask glass
  R: '#1b1b28', // black wetsuit
  F: '#1b1b28', // black fins
  P: '#ff5fb0', // pink fins
  e: '#2f7fe0', // blue eyes
  t: '#2bb7a8', // tank top
  j: '#3d5fb5', // jeans
  b: '#7a4a2a', // boots, collar
  f: '#c98a4b', // fawn dane
  m: '#3a2a22', // muzzle
  w: '#ffffff', // smile
}
export const FRONT = [
  '......yyyy......',
  '....yyyyyyyy....',
  '...yyyyyyyyyy...',
  '...yyssssssyy...',
  '..dysessssesyd..',
  '..yyssssssssyy..',
  '..dyyswwwwsyyd..',
  '..yydtssssttdy..',
  '..dyyttttttyyd..',
  '...ydttttttdy...',
  '...s.tttttt.s...',
  '.....jjjjjj.....',
  '.....jj..jj.....',
  '.....jj..jj.....',
  '....bbb..bbb....',
  '................',
]
export const BACK = [
  '................',
  '......yyyy......',
  '.....yyydyy.....',
  '....yyyydyyy....',
  '....dyyyyyyd....',
  '....ddyyyydd....',
  '.....dyyyyd.....',
  '...ttyydyyytt...',
  '..sttydyyydtts..',
  '..s.yydyydyy.s..',
  '..s.dyyydyyd.s..',
  '.....ydjjdy.....',
  '.....jj..jj.....',
  '.....jj..jj.....',
  '....bbb..bbb....',
  '................',
]
export const DOG = [
  '................',
  '.....ffffff.....',
  '...mmffffffmm...',
  '..mmmffffffmmm..',
  '..mmfkmffmkfmm..',
  '..mmfmmffmmfmm..',
  '..mm.mmmmmm.mm..',
  '.....mmkkmm.....',
  '.....mmmmmm.....',
  '.....bbbbbb.....',
  '....ffffffff....',
  '...ffffffffff...',
  '...ff.ffff.ff...',
  '...ff.ffff.ff...',
  '..fff......fff..',
  '................',
]
// the four Danes, one per kennel: fawn and brindle
export const BRINDLE = DOG.map((row, j) =>
  [...row].map((c, i) => (c === 'f' && (i + 2 * j) % 5 < 2 ? 'z' : c)).join(''),
)
const FAWN = { rows: DOG, colors: PALETTE }
const STRIPED = {
  rows: BRINDLE,
  colors: { ...PALETTE, f: '#a9713d', z: '#3b2616' },
}
export const DANES = [FAWN, STRIPED, FAWN, STRIPED]

// Dustin: short sandy hair, red flannel
export const FRONT_DUSTIN = [
  '................',
  '.....hhhhhh.....',
  '....hhhhhhhh....',
  '....hssssssh....',
  '....skssssks....',
  '....ssssssss....',
  '.....swwwws.....',
  '...rrrssssrrr...',
  '..rrrrrrrrrrrr..',
  '..sr.rrrrrr.rs..',
  '..s..rrrrrr..s..',
  '.....jjjjjj.....',
  '.....jj..jj.....',
  '.....jj..jj.....',
  '....bbb..bbb....',
  '................',
]
export const BACK_DUSTIN = [
  '................',
  '.....hhhhhh.....',
  '....hhhhhhhh....',
  '....hhhhhhhh....',
  '....shhhhhhs....',
  '....sshhhhss....',
  '......ssss......',
  '...rrrrrrrrrr...',
  '..rrrrrrrrrrrr..',
  '..sr.rrrrrr.rs..',
  '..s..rrrrrr..s..',
  '.....jjjjjj.....',
  '.....jj..jj.....',
  '.....jj..jj.....',
  '....bbb..bbb....',
  '................',
]

/** The walking sprite for either of us. */
export const person = (who: 'karen' | 'dustin', back = false) =>
  who === 'karen' ? (back ? BACK : FRONT) : back ? BACK_DUSTIN : FRONT_DUSTIN
