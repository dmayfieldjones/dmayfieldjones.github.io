// Corn Maze rules: collect the ears while four Dane puppies chase you.

// # corn wall, . ear, o dog biscuit, space open ground
export const MAZE = [
  '#############',
  '#o....#....o#',
  '#.###.#.###.#',
  '#...........#',
  '#.#.#####.#.#',
  '#.#...#...#.#',
  '#.###.#.###.#',
  '.....   .....', // the ends of this row wrap around
  '#.###.#.###.#',
  '#.....#.....#',
  '#.#.#####.#.#',
  '#.#... ...#.#',
  '#.###.#.###.#',
  '#o.........o#',
  '#############',
]
export const COLS = MAZE[0].length
export const ROWS = MAZE.length
const STARTS = [
  [{ x: 6, y: 11 }],
  [
    { x: 4, y: 11 },
    { x: 8, y: 11 },
  ],
]
const DEN = { x: 6, y: 7 }
export const TREAT = 7 // seconds the puppies stay sweet after a biscuit

export interface Cell {
  x: number
  y: number
}
export interface Mover extends Cell {
  dir: Cell
  at: number // 0–1 of the way to the next square
}
export interface Pup extends Mover {
  wait: number // seconds before leaving the den
}
export interface Picker extends Mover {
  start: Cell
  want: Cell
  score: number
  lives: number
  streak: number
  safe: number // seconds after a catch when puppies can't catch again
}
export interface Field {
  players: Picker[]
  pups: Pup[]
  ears: Set<number>
  biscuits: Set<number>
  level: number
  treat: number
  clock: number
  over: boolean
}
export type Event = 'ear' | 'biscuit' | 'hug' | 'caught' | 'cleared'

const DIRS: Cell[] = [
  { x: 0, y: -1 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 1, y: 0 },
]
const NONE = { x: 0, y: 0 }
export const key = (x: number, y: number) => y * COLS + x
const wrap = (x: number) => (x + COLS) % COLS
export const open = (x: number, y: number) =>
  y >= 0 && y < ROWS && MAZE[y][wrap(x)] !== '#'

function restart(p: Picker) {
  Object.assign(p, { ...p.start, dir: NONE, at: 0, want: NONE })
}

function place(field: Field) {
  field.players.forEach(restart)
  field.treat = 0
  field.clock = 0
  field.pups = [0, 2, 4, 6].map(wait => ({
    ...DEN,
    dir: NONE,
    at: 0,
    wait: wait + 1.5,
  }))
}

function stock(field: Field) {
  field.ears = new Set()
  field.biscuits = new Set()
  MAZE.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === '.') field.ears.add(key(x, y))
      if (c === 'o') field.biscuits.add(key(x, y))
    }),
  )
}

export function newField(players = 1): Field {
  const field = {
    level: 1,
    over: false,
    players: STARTS[players - 1].map(start => ({
      start,
      score: 0,
      lives: 3,
      streak: 0,
      safe: 0,
    })),
  } as unknown as Field
  stock(field)
  place(field)
  return field
}

export function nextLevel(field: Field) {
  field.level++
  stock(field)
  place(field)
}

export function steer(field: Field, i: number, dx: number, dy: number) {
  const you = field.players[i]
  if (!you || you.lives <= 0) return
  you.want = { x: dx, y: dy }
  // turning back works at once, even between squares
  if (you.at > 0 && dx === -you.dir.x && dy === -you.dir.y) {
    you.x = wrap(you.x + you.dir.x)
    you.y += you.dir.y
    you.at = 1 - you.at
    you.dir = { x: dx, y: dy }
  }
}

/** Where a mover is right now, in squares. */
export const spot = (m: Mover) => ({
  x: m.x + m.dir.x * m.at,
  y: m.y + m.dir.y * m.at,
})

/** Steps to `goal` from each square. */
function distances(goal: Cell) {
  const d = new Map<number, number>([[key(goal.x, goal.y), 0]])
  const queue = [goal]
  for (const c of queue)
    for (const s of DIRS) {
      const x = wrap(c.x + s.x)
      const y = c.y + s.y
      if (open(x, y) && !d.has(key(x, y))) {
        d.set(key(x, y), d.get(key(c.x, c.y))! + 1)
        queue.push({ x, y })
      }
    }
  return d
}

/** Nearest open square to a point, so targets can be anywhere. */
function nearest(x: number, y: number): Cell {
  let best = DEN
  let far = Infinity
  for (let cy = 0; cy < ROWS; cy++)
    for (let cx = 0; cx < COLS; cx++) {
      const d = (cx - x) ** 2 + (cy - y) ** 2
      if (open(cx, cy) && d < far) {
        far = d
        best = { x: cx, y: cy }
      }
    }
  return best
}

const CORNERS = [
  { x: 11, y: 1 },
  { x: 1, y: 1 },
  { x: 11, y: 13 },
  { x: 1, y: 13 },
]

/** Each puppy has its own habit, with breathers where they all wander off. */
function target(field: Field, i: number): Cell {
  // whoever is closest gets the attention
  const pup = field.pups[i]
  const far = (c: Cell) => Math.abs(c.x - pup.x) + Math.abs(c.y - pup.y)
  const you = field.players
    .filter(p => p.lives > 0)
    .reduce((a, b) => (far(b) < far(a) ? b : a))
  if (field.clock % 24 < 6) return CORNERS[i]
  if (i === 1) return nearest(you.x + you.dir.x * 3, you.y + you.dir.y * 3)
  if (i === 2) return nearest(COLS - 1 - you.x, you.y)
  if (i === 3) {
    const d =
      Math.abs(field.pups[i].x - you.x) + Math.abs(field.pups[i].y - you.y)
    return d > 5 ? you : CORNERS[i]
  }
  return you
}

function choose(field: Field, i: number, random: () => number): Cell {
  const pup = field.pups[i]
  let ways = DIRS.filter(s => open(pup.x + s.x, pup.y + s.y))
  // puppies don't double back unless they have to
  const forward = ways.filter(s => s.x !== -pup.dir.x || s.y !== -pup.dir.y)
  if (forward.length) ways = forward
  if (field.treat > 0 || random() < 0.07)
    return ways[Math.floor(random() * ways.length)]
  const d = distances(target(field, i))
  const cost = (s: Cell) => d.get(key(wrap(pup.x + s.x), pup.y + s.y)) ?? 999
  return ways.reduce((a, b) => (cost(b) < cost(a) ? b : a))
}

export function tick(
  field: Field,
  seconds: number,
  random: () => number = Math.random,
): { player: number; event: Event }[] {
  const events: { player: number; event: Event }[] = []
  if (field.over) return events
  field.clock += seconds
  field.treat = Math.max(0, field.treat - seconds)

  field.players.forEach((you, i) => {
    if (you.lives <= 0) return
    you.safe = Math.max(0, you.safe - seconds)
    const wall = (d: Cell) => !open(you.x + d.x, you.y + d.y)
    if (you.at === 0) {
      const want = you.want
      if ((want.x || want.y) && !wall(want)) you.dir = want
      else if (wall(you.dir)) you.dir = NONE
    }
    if (!you.dir.x && !you.dir.y) return
    you.at += seconds * 4.6
    if (you.at < 1) return
    you.x = wrap(you.x + you.dir.x)
    you.y += you.dir.y
    you.at = 0
    const here = key(you.x, you.y)
    if (field.ears.delete(here)) {
      you.score += 10
      events.push({ player: i, event: 'ear' })
    }
    if (field.biscuits.delete(here)) {
      you.score += 50
      field.treat = TREAT
      for (const p of field.players) p.streak = 0
      events.push({ player: i, event: 'biscuit' })
    }
  })

  const speed = Math.min(4.5, 3.5 + field.level * 0.2)
  field.pups.forEach((pup, i) => {
    if (pup.wait > 0) {
      pup.wait -= seconds
      return
    }
    if (pup.at === 0) pup.dir = choose(field, i, random)
    pup.at += seconds * (field.treat > 0 ? speed * 0.6 : speed)
    if (pup.at >= 1) {
      pup.x = wrap(pup.x + pup.dir.x)
      pup.y += pup.dir.y
      pup.at = 0
    }
  })

  for (const [i, you] of field.players.entries()) {
    if (you.lives <= 0) continue
    const me = spot(you)
    for (const pup of field.pups) {
      if (pup.wait > 0) continue
      const p = spot(pup)
      if (Math.hypot(me.x - p.x, me.y - p.y) > 0.6) continue
      if (field.treat > 0) {
        // a biscuit and a scratch behind the ears: off to the den
        you.score += 200 * ++you.streak
        Object.assign(pup, { ...DEN, dir: NONE, at: 0, wait: 3 })
        events.push({ player: i, event: 'hug' })
      } else if (you.safe <= 0) {
        you.lives--
        events.push({ player: i, event: 'caught' })
        field.over = field.players.every(q => q.lives <= 0)
        // playing alone, everyone resets; with two, only the one caught
        if (field.players.length === 1) place(field)
        else {
          restart(you)
          you.safe = 2.5
        }
        break
      }
    }
  }
  if (!field.over && !field.ears.size && !field.biscuits.size)
    events.push({ player: 0, event: 'cleared' })
  return events
}
