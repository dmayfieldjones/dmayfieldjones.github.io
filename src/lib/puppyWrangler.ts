// Puppy Wrangler rules: a snake game where the snake is a line of puppies.
// One or two wranglers share the yard.

export const COLS = 13
export const ROWS = 15
export const GATE = { x: 6, y: 0 } // the barn door: bring the line here
const STARTS = [
  [{ x: 6, y: 11 }],
  [
    { x: 3, y: 11 },
    { x: 9, y: 11 },
  ],
]

export interface Cell {
  x: number
  y: number
}
export type Pup = Cell & { coat: number }
export interface Wrangler {
  start: Cell
  line: Pup[] // [0] is the wrangler, the rest are puppies
  dir: Cell
  queue: Cell[]
  moving: boolean
  grace: boolean // about to crash: one extra beat to turn
  clock: number
  score: number
  lives: number
  home: number // puppies delivered
  trips: number
}
export interface Yard {
  wranglers: Wrangler[]
  loose: Pup[] // one waiting puppy per wrangler
  corn: Cell[]
  over: boolean
}
export type Event = '' | 'puppy' | 'home' | 'crash'

const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y
const SIDES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]
const inside = (x: number, y: number) =>
  x >= 0 && y >= 0 && x < COLS && y < ROWS

const standing = (start: Cell) => ({
  line: [{ ...start, coat: 0 }],
  dir: { x: 0, y: -1 },
  queue: [] as Cell[],
  moving: false,
  grace: false,
  clock: 0,
})

export function newYard(players = 1, random: () => number = Math.random): Yard {
  const yard: Yard = {
    wranglers: STARTS[players - 1].map(start => ({
      start,
      ...standing(start),
      score: 0,
      lives: 3,
      home: 0,
      trips: 0,
    })),
    loose: [],
    corn: [],
    over: false,
  }
  plant(yard, 4, random)
  for (let i = 0; i < players; i++) drop(yard, i, random)
  return yard
}

/** What a line would earn at the barn right now: long lines pay far more. */
export const worth = (w: Wrangler) => {
  const n = w.line.length - 1
  return 5 * n * (n + 1)
}

/** Seconds per step: quicker as the line grows and trips add up. */
export const pace = (w: Wrangler) =>
  Math.max(0.12, 0.24 - w.line.length * 0.004 - w.trips * 0.007)

export function steer(yard: Yard, i: number, dx: number, dy: number) {
  const w = yard.wranglers[i]
  if (yard.over || !w || w.lives <= 0) return
  const last = w.queue[w.queue.length - 1] ?? w.dir
  const reverse = dx === -last.x && dy === -last.y
  // a lone wrangler standing still may set off any way
  if (reverse && (w.moving || w.line.length > 1)) return
  if (!w.moving) {
    w.dir = { x: dx, y: dy }
    w.moving = true
    return
  }
  if (w.grace) {
    w.queue = []
    w.clock = pace(w) // act now
  }
  if ((dx !== last.x || dy !== last.y) && w.queue.length < 2)
    w.queue.push({ x: dx, y: dy })
}

/** Everyone still in the game. */
const playing = (yard: Yard) => yard.wranglers.filter(w => w.lives > 0)

/** Would wrangler `i` crash by walking this way? */
export function blocked(yard: Yard, i: number, dir: Cell) {
  const w = yard.wranglers[i]
  const head = w.line[0]
  const next = { x: head.x + dir.x, y: head.y + dir.y }
  if (!inside(next.x, next.y) || yard.corn.some(c => same(c, next))) return true
  return playing(yard).some(other => {
    // your own last puppy moves out of the way unless the line is growing
    const growing = yard.loose.some(p => same(p, next))
    const body = other === w && !growing ? other.line.slice(0, -1) : other.line
    return body.some(c => same(c, next))
  })
}

export function tick(
  yard: Yard,
  seconds: number,
  random: () => number = Math.random,
): { player: number; event: Event }[] {
  const events: { player: number; event: Event }[] = []
  yard.wranglers.forEach((w, i) => {
    if (!w.moving || w.lives <= 0 || yard.over) return
    w.clock += seconds
    if (w.clock < pace(w)) return
    w.clock = 0
    // forgiveness: hang back one beat before a crash, so a late turn counts
    if (!w.grace && blocked(yard, i, w.queue[0] ?? w.dir)) {
      w.grace = true
      return
    }
    w.grace = false
    const event = step(yard, i, random)
    if (event) events.push({ player: i, event })
  })
  return events
}

/** The start square, or the nearest clear one if the other line is on it. */
function room(yard: Yard, w: Wrangler): Cell {
  const taken = (c: Cell) =>
    yard.corn.some(p => same(p, c)) ||
    yard.loose.some(p => same(p, c)) ||
    playing(yard).some(o => o.line.some(p => same(p, c)))
  const cells: Cell[] = []
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) cells.push({ x, y })
  const far = (c: Cell) => Math.abs(c.x - w.start.x) + Math.abs(c.y - w.start.y)
  return cells.sort((a, b) => far(a) - far(b)).find(c => !taken(c)) ?? w.start
}

export function step(
  yard: Yard,
  i: number,
  random: () => number = Math.random,
): Event {
  const w = yard.wranglers[i]
  w.dir = w.queue.shift() ?? w.dir
  const head = w.line[0]
  const next = { x: head.x + w.dir.x, y: head.y + w.dir.y }

  if (blocked(yard, i, w.dir)) {
    w.lives--
    w.line = [] // clear the old line before looking for room
    Object.assign(w, standing(room(yard, w)))
    yard.over = playing(yard).length === 0
    return 'crash'
  }

  const found = yard.loose.findIndex(p => same(p, next))
  const cells = [next, ...w.line]
  const coats = w.line.map(c => c.coat)
  if (found >= 0) coats.push(yard.loose[found].coat)
  else cells.pop()
  w.line = cells.map((c, n) => ({ x: c.x, y: c.y, coat: coats[n] }))

  if (found >= 0) {
    w.score += 10
    drop(yard, found, random)
    return 'puppy'
  }
  if (same(next, GATE) && w.line.length > 1) {
    w.score += worth(w)
    w.home += w.line.length - 1
    w.trips++
    w.line = [w.line[0]]
    plant(yard, 2, random)
    return 'home'
  }
  return ''
}

function free(yard: Yard, c: Cell) {
  return (
    !same(c, GATE) &&
    !yard.corn.some(p => same(p, c)) &&
    !yard.loose.some(p => same(p, c)) &&
    !yard.wranglers.some(w => same(w.start, c) || w.line.some(p => same(p, c)))
  )
}

const apart = (yard: Yard, c: Cell) =>
  playing(yard).every(
    w => Math.abs(c.x - w.line[0].x) + Math.abs(c.y - w.line[0].y) >= 4,
  )

/** Put a new loose puppy in slot `i`. */
function drop(yard: Yard, i: number, random: () => number) {
  const spots: Cell[] = []
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++)
      if (free(yard, { x, y }) && apart(yard, { x, y })) spots.push({ x, y })
  const spot = spots[Math.floor(random() * spots.length)] ?? GATE
  yard.loose[i] = { ...spot, coat: Math.floor(random() * 4) }
}

/** Every open square must keep two ways out, so corn never makes a trap. */
export function fair(corn: Cell[]) {
  const wall = (x: number, y: number) =>
    !inside(x, y) || corn.some(c => c.x === x && c.y === y)
  const start = STARTS[0][0]
  const seen = new Set<number>([start.y * COLS + start.x])
  const queue = [start]
  for (const c of queue)
    for (const [dx, dy] of SIDES) {
      const x = c.x + dx
      const y = c.y + dy
      if (!wall(x, y) && !seen.has(y * COLS + x)) {
        seen.add(y * COLS + x)
        queue.push({ x, y })
      }
    }
  if (seen.size !== COLS * ROWS - corn.length) return false
  return queue.every(
    c => SIDES.filter(([dx, dy]) => !wall(c.x + dx, c.y + dy)).length >= 2,
  )
}

function plant(yard: Yard, count: number, random: () => number) {
  for (let t = 0; count > 0 && t < 200 && yard.corn.length < 24; t++) {
    const c = {
      x: Math.floor(random() * COLS),
      y: Math.floor(random() * ROWS),
    }
    const nearStart = yard.wranglers.some(
      w => c.x === w.start.x && c.y >= w.start.y - 4,
    )
    const nearGate = Math.abs(c.x - GATE.x) <= 1 && c.y <= 2
    if (nearStart || nearGate || !free(yard, c) || !apart(yard, c)) continue
    if (!fair([...yard.corn, c])) continue
    yard.corn.push(c)
    count--
  }
}
