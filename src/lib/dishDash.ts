// Dish Dash rules: a Tapper-style game. Great Danes trot down four kennel
// lanes toward the feed station. Slide each one the dish it wants (food or
// water), then catch the empty bowl as it slides back. One or two players
// share the lanes and the lives.

export const LANES = 4
export const LEFT = 12 // where Danes come in
export const REACH = 160 // a Dane this far along has reached the feed station
export const STAND = 184 // where the players stand
const CATCH_FROM = STAND - 14
const SPILL_AT = STAND + 8
const DANE_W = 16
const PUSH = 24 // how far a meal sets a Dane back
const BOWL_SPEED = 95
const EMPTY_SPEED = 60

export type Dish = 'food' | 'water'
export interface Dane {
  lane: number
  x: number
  want: Dish
  coat: number
  speed: number
  needs: number // dishes still wanted
  state: 'walk' | 'eat' | 'leave'
  timer: number
}
export interface Bowl {
  lane: number
  x: number
  dish: Dish | null // null once empty
  dir: -1 | 1
  owner: number
}
export interface Handler {
  lane: number
  cooldown: number
  score: number
  served: number
}
export interface Shift {
  players: Handler[]
  danes: Dane[]
  bowls: Bowl[]
  lives: number
  level: number
  toSpawn: number
  spawnClock: number
  rest: number // pause between levels
  over: boolean
}
export type Event =
  | { type: 'toss'; player: number }
  | { type: 'serve'; player: number; lane: number; x: number }
  | { type: 'refuse'; player: number; lane: number; x: number }
  | { type: 'catch'; player: number; lane: number }
  | { type: 'full'; player: number; lane: number; x: number }
  | { type: 'spill'; lane: number; x: number }
  | { type: 'raid'; lane: number }
  | { type: 'level'; level: number }
  | { type: 'over' }

export const quota = (level: number, players: number) =>
  4 + level * 2 + (players > 1 ? 3 : 0)

export function newShift(players = 1): Shift {
  return {
    players: Array.from({ length: players }, (_, i) => ({
      lane: players > 1 ? i + 1 : 1,
      cooldown: 0,
      score: 0,
      served: 0,
    })),
    danes: [],
    bowls: [],
    lives: players > 1 ? 4 : 3,
    level: 1,
    toSpawn: quota(1, players),
    spawnClock: 1,
    rest: 0,
    over: false,
  }
}

export function moveLane(shift: Shift, player: number, dy: number) {
  const p = shift.players[player]
  if (!p || shift.over) return
  p.lane = (p.lane + dy + LANES) % LANES
}

/** Slide a dish down the player's lane. */
export function toss(shift: Shift, player: number, dish: Dish): Event[] {
  const p = shift.players[player]
  if (!p || shift.over || shift.rest > 0 || p.cooldown > 0) return []
  // one bowl at a time at the station: don't stack them on one spot
  if (shift.bowls.some(b => b.lane === p.lane && b.dir < 0 && b.x > STAND - 18))
    return []
  p.cooldown = 0.2
  shift.bowls.push({ lane: p.lane, x: STAND - 8, dish, dir: -1, owner: player })
  return [{ type: 'toss', player }]
}

function spawn(shift: Shift, random: () => number) {
  const clear = Array.from({ length: LANES }, (_, i) => i).filter(
    lane => !shift.danes.some(d => d.lane === lane && d.x < LEFT + 36),
  )
  if (!clear.length) return false
  const lane = clear[Math.floor(random() * clear.length)]
  const L = shift.level
  const needs =
    1 + (random() < 0.15 * (L - 1) ? 1 : 0) + (random() < 0.1 * (L - 3) ? 1 : 0)
  shift.danes.push({
    lane,
    x: LEFT,
    want: random() < 0.5 ? 'food' : 'water',
    coat: Math.floor(random() * 4),
    speed: Math.min(36, 10 + 2.5 * L) * (0.85 + random() * 0.3),
    needs,
    state: 'walk',
    timer: 0,
  })
  shift.toSpawn--
  return true
}

export function tick(
  shift: Shift,
  dt: number,
  random: () => number = Math.random,
): Event[] {
  const events: Event[] = []
  if (shift.over) return events
  const lose = (e: Event) => {
    shift.lives = Math.max(0, shift.lives - 1)
    events.push(e)
  }
  for (const p of shift.players) p.cooldown = Math.max(0, p.cooldown - dt)

  if (shift.rest > 0) {
    shift.rest -= dt
    return events
  }

  // new arrivals
  if (shift.toSpawn > 0) {
    shift.spawnClock -= dt
    if (shift.spawnClock <= 0) {
      const gap =
        Math.max(0.8, 2.6 - 0.2 * shift.level) /
        (shift.players.length > 1 ? 1.4 : 1)
      if (spawn(shift, random)) shift.spawnClock = gap * (0.6 + random() * 0.8)
      else shift.spawnClock = 0.3
    }
  }

  // the Danes
  for (const d of [...shift.danes]) {
    if (d.state === 'walk') {
      d.x += d.speed * dt
      if (d.x >= REACH) {
        shift.danes.splice(shift.danes.indexOf(d), 1)
        lose({ type: 'raid', lane: d.lane })
      }
    } else if (d.state === 'eat') {
      d.timer -= dt
      if (d.timer <= 0) {
        d.state = d.needs > 0 ? 'walk' : 'leave'
        if (d.needs > 0) d.want = random() < 0.5 ? 'food' : 'water'
      }
    } else {
      d.x -= 55 * dt
      if (d.x <= LEFT - DANE_W) shift.danes.splice(shift.danes.indexOf(d), 1)
    }
  }

  // the bowls
  for (const b of [...shift.bowls]) {
    const gone = () => shift.bowls.splice(shift.bowls.indexOf(b), 1)
    if (b.dir < 0) {
      b.x -= BOWL_SPEED * dt
      const dane = shift.danes.find(
        d =>
          d.lane === b.lane &&
          d.state !== 'leave' &&
          b.x <= d.x + DANE_W - 2 &&
          b.x >= d.x - 6,
      )
      if (dane) {
        if (dane.state === 'walk' && dane.want === b.dish) {
          dane.needs--
          dane.state = 'eat'
          dane.timer = 0.7
          dane.x = Math.max(LEFT, dane.x - PUSH)
          shift.players[b.owner].score += 50
          shift.players[b.owner].served++
          b.dish = null
          b.dir = 1
          b.x = dane.x + DANE_W - 4
          events.push({
            type: 'serve',
            player: b.owner,
            lane: b.lane,
            x: dane.x,
          })
          if (dane.needs <= 0) {
            shift.players[b.owner].score += 100 + 25 * shift.level
            events.push({
              type: 'full',
              player: b.owner,
              lane: b.lane,
              x: dane.x,
            })
          }
        } else {
          // wrong dish, or still chewing: it bounces back
          b.dish = null
          b.dir = 1
          b.x = dane.x + DANE_W
          events.push({
            type: 'refuse',
            player: b.owner,
            lane: b.lane,
            x: dane.x,
          })
        }
      } else if (b.x <= 2) {
        gone()
        lose({ type: 'spill', lane: b.lane, x: 4 })
      }
    } else {
      b.x += EMPTY_SPEED * dt
      const catcher = shift.players.findIndex(p => p.lane === b.lane)
      if (b.x >= CATCH_FROM && catcher >= 0) {
        gone()
        shift.players[catcher].score += 10
        events.push({ type: 'catch', player: catcher, lane: b.lane })
      } else if (b.x >= SPILL_AT) {
        gone()
        lose({ type: 'spill', lane: b.lane, x: STAND })
      }
    }
  }

  if (shift.lives <= 0) {
    shift.over = true
    events.push({ type: 'over' })
    return events
  }

  // everyone fed and every bowl back: next level
  if (!shift.toSpawn && !shift.danes.length && !shift.bowls.length) {
    shift.level++
    shift.toSpawn = quota(shift.level, shift.players.length)
    shift.rest = 2.2
    shift.spawnClock = 1
    events.push({ type: 'level', level: shift.level })
  }
  return events
}
