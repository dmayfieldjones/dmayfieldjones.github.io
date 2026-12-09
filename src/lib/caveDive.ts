// Rules for the cave dive: no drawing or input here, so they can be tested alone.

export const SIZE = 21 // cave is SIZE × SIZE cells
export const FULL = 3000 // psi in each diver's tanks
export const THIRDS = 2000 // turn the dive when anyone gets here
const BREATHE = 12 // psi per second
const KICK = 5 // psi per move
const LEAD_EFFORT = 1.2 // laying and reeling line is harder work
export const ARROWS = 5 // line arrows carried
export const SILT_OUT = 8 // seconds
const STIR_LIMIT = 3 // rushed kicks, close together, that cause a silt-out

export type Who = 'karen' | 'dustin'
export interface Cell {
  x: number
  y: number
}
export const FINDS = {
  vessel: 'MAYA VESSEL',
  burner: 'INCENSE BURNER',
  jade: 'JADE BEAD',
  canoe: 'MAYA CANOE',
  tooth: 'GOMPHOTHERE TOOTH',
  claw: 'GROUND SLOTH CLAW',
} as const
export type Kind = keyof typeof FINDS
export interface Find extends Cell {
  kind: Kind
  shot: boolean // photographed (and left where it is)
}

export interface Dive {
  open: boolean[][]
  entrance: Cell
  find: Find
  leader: Who
  pos: Record<Who, Cell>
  gas: Record<Who, number>
  line: Cell[] // always a simple path from the entrance
  seen: boolean[][]
  silt: number[][] // seconds of poor visibility left in each cell
  turned: boolean
  heading: 'in' | 'out'
  arrows: { x: number; y: number; dx: number; dy: number }[] // each points to the exit
  siltOut: number // seconds left of zero visibility
  stir: number
  percolation: number // how far along the way out the ceiling silt comes down (0–1)
  turnedAt: number // line length at the first turn
  route: Cell[] // everywhere the leader swam, for the dive log
  seconds: number
  over: '' | 'safe' | 'air'
}

export const other = (w: Who): Who => (w === 'karen' ? 'dustin' : 'karen')
const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y
const grid = <T>(v: T) =>
  Array.from({ length: SIZE }, () => Array<T>(SIZE).fill(v))
const STEPS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
]

/** Steps from `from` to every reachable cell. */
export function distances(open: boolean[][], from: Cell): number[][] {
  const d = grid(-1)
  d[from.y][from.x] = 0
  const queue = [from]
  for (const c of queue) {
    for (const [dx, dy] of STEPS) {
      const x = c.x + dx
      const y = c.y + dy
      if (open[y]?.[x] && d[y][x] < 0) {
        d[y][x] = d[c.y][c.x] + 1
        queue.push({ x, y })
      }
    }
  }
  return d
}

function carve(random: () => number): boolean[][] {
  const open = grid(false)
  const pick = <T>(a: T[]) => a[Math.floor(random() * a.length)]
  // winding passages
  const stack: Cell[] = [{ x: 9, y: 1 }]
  open[1][9] = true
  while (stack.length) {
    const c = stack[stack.length - 1]
    const next = STEPS.filter(([dx, dy]) => {
      const x = c.x + dx * 2
      const y = c.y + dy * 2
      return x > 0 && y > 0 && x < SIZE - 1 && y < SIZE - 1 && !open[y][x]
    })
    if (!next.length) {
      stack.pop()
      continue
    }
    const [dx, dy] = pick(next)
    open[c.y + dy][c.x + dx] = true
    open[c.y + dy * 2][c.x + dx * 2] = true
    stack.push({ x: c.x + dx * 2, y: c.y + dy * 2 })
  }
  // extra connections, so there is more than one way round
  for (let y = 1; y < SIZE - 1; y++)
    for (let x = 1; x < SIZE - 1; x++)
      if ((x + y) % 2 && random() < 0.12) open[y][x] = true
  // a few big rooms
  for (let n = 0; n < 5; n++) {
    const cx = 2 + Math.floor(random() * (SIZE - 5))
    const cy = 3 + Math.floor(random() * (SIZE - 6))
    for (let y = cy; y < cy + 3; y++)
      for (let x = cx; x < cx + 3; x++) open[y][x] = true
  }
  return open
}

export function newDive(
  leader: Who,
  random: () => number = Math.random,
  last?: Kind,
): Dive {
  const open = carve(random)
  const entrance = { x: 9, y: 1 }
  const d = distances(open, entrance)
  const cells: (Cell & { d: number })[] = []
  d.forEach((row, y) =>
    row.forEach((v, x) => v > 0 && cells.push({ x, y, d: v })),
  )
  cells.sort((a, b) => a.d - b.d)
  // hide one thing a good swim away, different from last time
  const kinds = (Object.keys(FINDS) as Kind[]).filter(k => k !== last)
  const kind = kinds[Math.floor(random() * kinds.length)]
  const far = cells.filter(c => c.d >= 24 && c.d <= 36)
  const pool = far.length ? far : cells.slice(-1)
  const { x, y } = pool[Math.floor(random() * pool.length)]
  const dive: Dive = {
    open,
    entrance,
    find: { x, y, kind, shot: false },
    leader,
    pos: { karen: { ...entrance }, dustin: { ...entrance } },
    gas: { karen: FULL, dustin: FULL },
    line: [{ ...entrance }],
    seen: grid(false),
    silt: grid(0),
    turned: false,
    heading: 'in',
    arrows: [],
    siltOut: 0,
    stir: 0,
    percolation: 0.3 + random() * 0.4,
    turnedAt: 0,
    route: [{ ...entrance }],
    seconds: 0,
    over: '',
  }
  look(dive)
  return dive
}

/** The lights reveal open water and the walls around it. */
function look(dive: Dive) {
  const { x, y } = dive.pos[dive.leader]
  for (let dy = -3; dy <= 3; dy++)
    for (let dx = -3; dx <= 3; dx++)
      if (dx * dx + dy * dy <= 10 && dive.seen[y + dy]?.[x + dx] !== undefined)
        dive.seen[y + dy][x + dx] = true
}

/** Swim one cell. `rushed` kicks up silt. Returns false if rock is in the way. */
export function swim(
  dive: Dive,
  dx: number,
  dy: number,
  rushed = false,
): boolean {
  if (dive.over) return false
  const lead = dive.leader
  const buddy = other(lead)
  const from = dive.pos[lead]
  const to = { x: from.x + dx, y: from.y + dy }
  if (!dive.open[to.y]?.[to.x]) return false

  if (rushed) {
    dive.silt[from.y][from.x] = 7
    dive.silt[to.y][to.x] = 7
    if (++dive.stir >= STIR_LIMIT) siltOut(dive)
  }
  dive.route.push(to)
  dive.pos[buddy] = from
  dive.pos[lead] = to
  // Heading in, we lay line, and backing up reels it in. Heading out, the line
  // stays put and we swim along it.
  if (dive.heading === 'in') {
    const at = dive.line.findIndex(c => same(c, to))
    if (at >= 0) dive.line.length = at + 1
    else dive.line.push(to)
  } else if (dive.percolation > 0) {
    // once on the way out, our bubbles bring silt down from the ceiling
    const at = lineIndex(dive, to)
    if (at > 0 && at <= dive.turnedAt * (1 - dive.percolation)) {
      dive.percolation = 0
      siltOut(dive)
    }
  }

  dive.gas[lead] -= KICK * LEAD_EFFORT
  dive.gas[buddy] -= KICK
  look(dive)

  const { find } = dive
  if (Math.abs(to.x - find.x) + Math.abs(to.y - find.y) <= 1) find.shot = true
  // swimming back past the entrance early on doesn't end the dive
  if (same(to, dive.entrance) && (dive.find.shot || dive.turned))
    dive.over = 'safe'
  checkGas(dive)
  return true
}

/** Turn around: whoever was following is now in front. */
export function turn(dive: Dive) {
  if (dive.over || same(dive.pos.karen, dive.pos.dustin)) return
  dive.leader = other(dive.leader)
  dive.heading = dive.heading === 'in' ? 'out' : 'in'
  // cut the line back to the new leader before laying more
  const at = lineIndex(dive, dive.pos[dive.leader])
  if (dive.heading === 'in' && at >= 0) dive.line.length = at + 1
  if (!dive.turned) dive.turnedAt = dive.line.length
  dive.turned = true
  look(dive)
}

export const lineIndex = (dive: Dive, c: Cell) =>
  dive.line.findIndex(p => same(p, c))

function siltOut(dive: Dive) {
  dive.siltOut = SILT_OUT
  dive.stir = 0
}

/** Clip an arrow to the line here, pointing back toward the exit. */
export function placeArrow(dive: Dive): boolean {
  const here = dive.pos[dive.leader]
  const at = lineIndex(dive, here)
  if (dive.over || at <= 0 || dive.arrows.length >= ARROWS) return false
  if (dive.arrows.some(a => same(a, here))) return false
  const back = dive.line[at - 1]
  dive.arrows.push({ ...here, dx: back.x - here.x, dy: back.y - here.y })
  return true
}

export function breathe(dive: Dive, seconds: number) {
  if (dive.over) return
  dive.seconds += seconds
  dive.siltOut = Math.max(0, dive.siltOut - seconds)
  dive.stir = Math.max(0, dive.stir - seconds) // calm kicking settles things
  dive.gas[dive.leader] -= BREATHE * LEAD_EFFORT * seconds
  dive.gas[other(dive.leader)] -= BREATHE * seconds
  for (const row of dive.silt)
    for (let x = 0; x < SIZE; x++) if (row[x] > 0) row[x] -= seconds
  checkGas(dive)
}

function checkGas(dive: Dive) {
  if (!dive.over && Math.min(dive.gas.karen, dive.gas.dustin) <= 0)
    dive.over = 'air'
}
