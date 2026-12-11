// Dane Defender rules: a Space Invaders-style game. Critters march on the
// corn; Great Danes bark tennis balls at them from behind the hay bales.
// One or two Danes share the field and the lives.

export const W = 208
export const COLS = 8
export const ROWS = 4
export const GX = 18 // spacing between critters
export const GY = 14
export const EW = 12 // a critter's size
export const EH = 9
export const PLAYER_Y = 220
export const PLAYER_W = 16
export const FLOOR_Y = 236
export const BALE_Y = 188
export const BALE_X = [24, 90, 156]
export const BALE_COLS = 14
export const BALE_ROWS = 6
export const CELL = 2
/** Which hay-bale cells exist: a notch at the bottom to hide in. */
export const BALE_SHAPE = [
  '..XXXXXXXXXX..',
  '.XXXXXXXXXXXX.',
  'XXXXXXXXXXXXXX',
  'XXXXXXXXXXXXXX',
  'XXXXXXXXXXXXXX',
  'XXXXX....XXXXX',
]

export type Kind = 'crow' | 'raccoon' | 'squirrel' | 'rabbit'
const ROW_KIND: Kind[] = ['crow', 'raccoon', 'squirrel', 'rabbit']
export const POINTS: Record<Kind, number> = {
  crow: 30,
  raccoon: 20,
  squirrel: 15,
  rabbit: 10,
}

export interface Critter {
  col: number
  row: number
  kind: Kind
  alive: boolean
}
export interface Defender {
  x: number
  cooldown: number
  respawn: number // seconds of blinking after a hit
  score: number
}
export interface Ball {
  x: number
  y: number
  owner: number
}
export interface Acorn {
  x: number
  y: number
}
export interface Deer {
  x: number
  dir: 1 | -1
  value: number
}
export interface Field {
  players: Defender[]
  critters: Critter[]
  ox: number
  oy: number
  dir: 1 | -1
  balls: Ball[]
  acorns: Acorn[]
  bales: boolean[][][] // [bale][row][col]
  deer: Deer | null
  deerClock: number
  fireClock: number
  lives: number
  wave: number
  rest: number // pause between waves
  nextLife: number
  over: boolean
}
export type Event =
  | { type: 'fire'; player: number }
  | {
      type: 'hit'
      player: number
      x: number
      y: number
      points: number
      kind: Kind
    }
  | { type: 'deer'; player: number; x: number; points: number }
  | { type: 'hurt'; player: number }
  | { type: 'overrun' }
  | { type: 'wave'; wave: number }
  | { type: 'life' }
  | { type: 'over' }

const SPEED = 85
const FORMATION_W = (COLS - 1) * GX + EW
const START_X = (W - FORMATION_W) / 2
const startY = (wave: number) => 30 + Math.min(wave - 1, 5) * 6

const hit = (
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by

export const critterX = (f: Field, c: Critter) => f.ox + c.col * GX
export const critterY = (f: Field, c: Critter) => f.oy + c.row * GY

const freshCritters = (): Critter[] =>
  Array.from({ length: COLS * ROWS }, (_, i) => ({
    col: i % COLS,
    row: Math.floor(i / COLS),
    kind: ROW_KIND[Math.floor(i / COLS)],
    alive: true,
  }))

const freshBales = () =>
  BALE_X.map(() => BALE_SHAPE.map(row => [...row].map(ch => ch === 'X')))

export function newField(players = 1): Field {
  return {
    players: Array.from({ length: players }, (_, i) => ({
      x: players > 1 ? (i ? 120 : 72) : (W - PLAYER_W) / 2,
      cooldown: 0,
      respawn: 0,
      score: 0,
    })),
    critters: freshCritters(),
    ox: START_X,
    oy: startY(1),
    dir: 1,
    balls: [],
    acorns: [],
    bales: freshBales(),
    deer: null,
    deerClock: 12,
    fireClock: 1.5,
    lives: players > 1 ? 4 : 3,
    wave: 1,
    rest: 0,
    nextLife: 2000,
    over: false,
  }
}

export const total = (f: Field) => f.players.reduce((n, p) => n + p.score, 0)
export const alive = (f: Field) => f.critters.filter(c => c.alive)

/** Walk left (-1) or right (1) for `dt` seconds. */
export function move(f: Field, i: number, dir: number, dt: number) {
  const p = f.players[i]
  if (!p || f.over) return
  p.x = Math.min(W - PLAYER_W - 2, Math.max(2, p.x + dir * SPEED * dt))
}

/** Slide toward a finger at game-pixel `x`. */
export function glide(f: Field, i: number, x: number, dt: number) {
  const p = f.players[i]
  if (!p || f.over) return
  const want = x - PLAYER_W / 2 - p.x
  const step = Math.min(Math.abs(want), 150 * dt) * Math.sign(want)
  p.x = Math.min(W - PLAYER_W - 2, Math.max(2, p.x + step))
}

/** Bark a tennis ball. */
export function fire(f: Field, i: number): Event[] {
  const p = f.players[i]
  if (!p || f.over || f.rest > 0 || p.cooldown > 0) return []
  if (f.balls.filter(b => b.owner === i).length >= 2) return []
  p.cooldown = 0.32
  f.balls.push({ x: p.x + PLAYER_W / 2 - 1, y: PLAYER_Y + 2, owner: i })
  return [{ type: 'fire', player: i }]
}

/** Chip a bale: the hit cell and a few neighbors. */
function bite(f: Field, b: number, r: number, c: number, random: () => number) {
  const cells = f.bales[b]
  cells[r][c] = false
  if (cells[r + 1]?.[c]) cells[r + 1][c] = false
  if (random() < 0.7 && cells[r][c - 1]) cells[r][c - 1] = false
  if (random() < 0.7 && cells[r][c + 1]) cells[r][c + 1] = false
}

function baleAt(f: Field, x: number, y: number) {
  for (let b = 0; b < BALE_X.length; b++) {
    const c = Math.floor((x - BALE_X[b]) / CELL)
    const r = Math.floor((y - BALE_Y) / CELL)
    if (f.bales[b][r]?.[c]) return { b, r, c }
  }
  return undefined
}

function overrun(f: Field) {
  f.lives = Math.max(0, f.lives - 1)
  f.ox = START_X
  f.oy = startY(f.wave)
  f.dir = 1
  f.acorns = []
  f.balls = []
}

export function tick(
  f: Field,
  dt: number,
  random: () => number = Math.random,
): Event[] {
  const events: Event[] = []
  if (f.over) return events
  for (const p of f.players) {
    p.cooldown = Math.max(0, p.cooldown - dt)
    p.respawn = Math.max(0, p.respawn - dt)
  }
  if (f.rest > 0) {
    f.rest -= dt
    return events
  }

  // the critters march, quicker as they thin out and as waves pass
  const live = alive(f)
  const cols = live.map(c => c.col)
  const left = f.ox + Math.min(...cols) * GX
  const right = f.ox + Math.max(...cols) * GX + EW
  const speed = Math.min(
    90,
    10 + (COLS * ROWS - live.length) * 1.5 + f.wave * 2.5,
  )
  f.ox += f.dir * speed * dt
  if (f.dir > 0 && right >= W - 3) {
    f.dir = -1
    f.oy += 8
  } else if (f.dir < 0 && left <= 3) {
    f.dir = 1
    f.oy += 8
  }

  // tennis balls
  for (const ball of [...f.balls]) {
    ball.y -= 170 * dt
    const gone = () => f.balls.splice(f.balls.indexOf(ball), 1)
    const c = live.find(
      c =>
        c.alive &&
        hit(ball.x, ball.y, 3, 4, critterX(f, c), critterY(f, c), EW, EH),
    )
    if (c) {
      c.alive = false
      const points = POINTS[c.kind]
      f.players[ball.owner].score += points
      events.push({
        type: 'hit',
        player: ball.owner,
        x: critterX(f, c) + EW / 2,
        y: critterY(f, c) + EH / 2,
        points,
        kind: c.kind,
      })
      gone()
    } else if (f.deer && hit(ball.x, ball.y, 3, 4, f.deer.x, 22, 14, 10)) {
      f.players[ball.owner].score += f.deer.value
      events.push({
        type: 'deer',
        player: ball.owner,
        x: f.deer.x + 7,
        points: f.deer.value,
      })
      f.deer = null
      gone()
    } else if (ball.y < -4) gone()
  }

  // acorns
  for (const a of [...f.acorns]) {
    a.y += (55 + f.wave * 4) * dt
    const gone = () => f.acorns.splice(f.acorns.indexOf(a), 1)
    const cell = baleAt(f, a.x + 1, a.y + 4)
    if (cell) {
      bite(f, cell.b, cell.r, cell.c, random)
      gone()
      continue
    }
    const who = f.players.findIndex(
      p =>
        p.respawn <= 0 &&
        hit(a.x, a.y, 3, 5, p.x + 3, PLAYER_Y + 4, PLAYER_W - 6, 12),
    )
    if (who >= 0) {
      gone()
      f.players[who].respawn = 1.8
      f.lives = Math.max(0, f.lives - 1)
      events.push({ type: 'hurt', player: who })
    } else if (a.y > FLOOR_Y) gone()
  }

  const now = alive(f)

  // critters nibble the bales they walk through
  for (const c of now) {
    const cy = critterY(f, c)
    if (cy + EH < BALE_Y) continue
    const cx = critterX(f, c)
    f.bales.forEach((cells, b) =>
      cells.forEach((row, r) =>
        row.forEach((on, col) => {
          if (
            on &&
            hit(
              BALE_X[b] + col * CELL,
              BALE_Y + r * CELL,
              CELL,
              CELL,
              cx,
              cy,
              EW,
              EH,
            )
          )
            row[col] = false
        }),
      ),
    )
  }

  // acorns from the bottom critter of a random column
  f.fireClock -= dt
  if (f.fireClock <= 0) {
    const gap =
      Math.max(0.35, 1.3 - f.wave * 0.1) / (f.players.length > 1 ? 1.3 : 1)
    f.fireClock = gap * (0.6 + random() * 0.8)
    if (f.acorns.length < Math.min(6, 2 + f.wave)) {
      const bottoms = [...new Set(now.map(c => c.col))].map(col =>
        now
          .filter(c => c.col === col)
          .reduce((a, b) => (b.row > a.row ? b : a)),
      )
      const c = bottoms[Math.floor(random() * bottoms.length)]
      if (c)
        f.acorns.push({
          x: critterX(f, c) + EW / 2 - 1,
          y: critterY(f, c) + EH,
        })
    }
  }

  // the deer that bounds across the top
  if (f.deer) {
    f.deer.x += f.deer.dir * 45 * dt
    if (f.deer.x < -16 || f.deer.x > W + 2) f.deer = null
  } else {
    f.deerClock -= dt
    if (f.deerClock <= 0) {
      const dir = random() < 0.5 ? 1 : -1
      f.deer = {
        x: dir > 0 ? -14 : W,
        dir,
        value: [50, 100, 150][Math.floor(random() * 3)],
      }
      f.deerClock = 15 + random() * 10
    }
  }

  // they reached the farm
  if (now.some(c => critterY(f, c) + EH >= PLAYER_Y)) {
    overrun(f)
    events.push({ type: 'overrun' })
  }

  if (f.lives <= 0) {
    f.over = true
    events.push({ type: 'over' })
    return events
  }

  if (total(f) >= f.nextLife) {
    f.nextLife += 2000
    if (f.lives < 5) {
      f.lives++
      events.push({ type: 'life' })
    }
  }

  // wave cleared
  if (!alive(f).length) {
    f.wave++
    f.critters = freshCritters()
    f.bales = freshBales()
    f.ox = START_X
    f.oy = startY(f.wave)
    f.dir = 1
    f.acorns = []
    f.balls = []
    f.rest = 2.2
    events.push({ type: 'wave', wave: f.wave })
  }
  return events
}
