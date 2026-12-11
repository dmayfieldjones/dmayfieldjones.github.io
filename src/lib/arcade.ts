// Drawing, sound and input shared by the little games.
// The board is 208 × 272 game pixels, rendered at 3×.
import { keyPlayer, playerButton } from './players.ts'

export const W = 208
export const H = 272

export interface Game {
  /** Arrow key, WASD or swipe. `player` is 1 only for arrows with two playing */
  direction?: (dx: number, dy: number, player: number) => void
  /** The player button changed: go back to the title */
  restart: () => void
  /** Enter or space */
  action?: () => void
  /** Tap or click, in game pixels */
  tap?: (x: number, y: number) => void
  /** A finger or mouse is down at this game-pixel x; null once it lifts */
  aim?: (x: number | null) => void
  update: (dt: number) => void
  draw: () => void
  /** Is there something running that Pause should stop? */
  busy: () => boolean
}

const canvas = () => document.getElementById('game') as HTMLCanvasElement
let g: CanvasRenderingContext2D
let actx: AudioContext | undefined
let muted = false

export function rect(x: number, y: number, w: number, h: number, c: string) {
  g.fillStyle = c
  g.fillRect(Math.round(x), Math.round(y), w, h)
}

export function text(
  s: string,
  x: number,
  y: number,
  c = '#fff',
  align: CanvasTextAlign = 'center',
) {
  g.font = "8px 'Press Start 2P', monospace"
  g.textAlign = align
  g.textBaseline = 'top'
  g.fillStyle = c
  g.fillText(s, x, y)
}

export function sprite(
  rows: string[],
  x: number,
  y: number,
  colors: Record<string, string>,
  rim?: string,
) {
  const paint = (ox: number, oy: number, one?: string) =>
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const c = colors[row[i]]
        if (c) rect(x + i + ox, y + j + oy, 1, 1, one ?? c)
      }
    })
  if (rim) {
    paint(-1, 0, rim)
    paint(1, 0, rim)
    paint(0, -1, rim)
    paint(0, 1, rim)
  }
  paint(0, 0)
}

/** A boxed message; each line is [text, color?]. */
export function panel(lines: [string, string?][], middle = H / 2) {
  const h = lines.length * 13 + 12
  const y = Math.round(middle - h / 2)
  rect(4, y, W - 8, h, 'rgba(2,3,10,0.92)')
  lines.forEach(([s, c], i) => text(s, W / 2, y + 9 + i * 13, c))
}

export function beep(
  freq: number,
  at = 0,
  dur = 0.07,
  type: OscillatorType = 'square',
) {
  if (muted || !actx) return
  const o = actx.createOscillator()
  const v = actx.createGain()
  const t = actx.currentTime + at
  o.type = type
  o.frequency.value = freq
  v.gain.setValueAtTime(0.045, t)
  v.gain.exponentialRampToValueAtTime(0.001, t + dur)
  o.connect(v).connect(actx.destination)
  o.start(t)
  o.stop(t + dur)
}
export const jingle = (notes: number[]) =>
  notes.forEach((f, i) => beep(f, i * 0.09, 0.09))
export const bark = () =>
  [0, 0.14].forEach(at => beep(170, at, 0.1, 'sawtooth'))

function unlockAudio() {
  actx ??= new AudioContext()
  if (actx.state === 'suspended') void actx.resume()
}

export function highScore(key: string) {
  let best = 0
  try {
    best = Number(localStorage.getItem(key)) || 0
  } catch {
    /* storage blocked: the score just isn't kept */
  }
  return {
    get best() {
      return best
    },
    offer(score: number) {
      if (score <= best) return
      best = score
      try {
        localStorage.setItem(key, String(best))
      } catch {
        /* see above */
      }
    },
  }
}

const KEYS: Record<string, [number, number]> = {
  arrowup: [0, -1],
  w: [0, -1],
  arrowdown: [0, 1],
  s: [0, 1],
  arrowleft: [-1, 0],
  a: [-1, 0],
  arrowright: [1, 0],
  d: [1, 0],
}

/** Movement keys currently held down. */
const held = new Set<string>()

/** Which way a player is holding right now, for games that move continuously. */
export function steering(player: number) {
  let dx = 0
  let dy = 0
  for (const k of held) {
    if (keyPlayer(k) !== player) continue
    dx += KEYS[k][0]
    dy += KEYS[k][1]
  }
  return { dx: Math.sign(dx), dy: Math.sign(dy) }
}

export function run(game: Game) {
  g = canvas().getContext('2d')!
  g.scale(3, 3)
  let paused = false
  const pauseButton = document.getElementById('pause')!
  const soundButton = document.getElementById('sound')!
  const togglePause = () => {
    paused = !paused && game.busy()
    pauseButton.textContent = paused ? 'RESUME' : 'PAUSE'
  }
  playerButton(() => {
    paused = false
    pauseButton.textContent = 'PAUSE'
    game.restart()
  })
  const toggleSound = () => {
    muted = !muted
    soundButton.textContent = muted ? 'SOUND OFF' : 'SOUND ON'
  }
  pauseButton.addEventListener('click', () => {
    togglePause()
    pauseButton.blur()
  })
  soundButton.addEventListener('click', () => {
    unlockAudio()
    toggleSound()
    soundButton.blur()
  })

  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const k = e.key.toLowerCase()
    if (k === 'p') return togglePause()
    if (k === 'm') return toggleSound()
    const act = k === 'enter' || k === ' '
    if (act && (e.target as HTMLElement).closest('a, button')) return
    if (!act && !KEYS[k]) return
    e.preventDefault()
    if (KEYS[k]) held.add(k)
    if (e.repeat) return
    unlockAudio()
    if (paused) return togglePause()
    if (act) game.action?.()
    else game.direction?.(...KEYS[k], keyPlayer(k))
  })

  addEventListener('keyup', e => held.delete(e.key.toLowerCase()))
  addEventListener('blur', () => held.clear())

  let touch: { x: number; y: number; swiped: boolean } | undefined
  const c = canvas()
  const gameX = (e: PointerEvent) => {
    const box = c.getBoundingClientRect()
    return ((e.clientX - box.left) / box.width) * W
  }
  c.addEventListener('pointerdown', e => {
    touch = { x: e.clientX, y: e.clientY, swiped: false }
    game.aim?.(gameX(e))
    c.setPointerCapture(e.pointerId)
  })
  c.addEventListener('pointermove', e => {
    if (!touch || paused) return
    game.aim?.(gameX(e))
    const dx = e.clientX - touch.x
    const dy = e.clientY - touch.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return
    // keep the finger down to steer again from here
    touch = { x: e.clientX, y: e.clientY, swiped: true }
    if (Math.abs(dx) > Math.abs(dy)) game.direction?.(Math.sign(dx), 0, 0)
    else game.direction?.(0, Math.sign(dy), 0)
  })
  c.addEventListener('pointerup', e => {
    unlockAudio()
    game.aim?.(null)
    if (!touch) return
    const { swiped } = touch
    touch = undefined
    if (swiped) return
    if (paused) return togglePause()
    const box = c.getBoundingClientRect()
    game.tap?.(
      ((e.clientX - box.left) / box.width) * W,
      ((e.clientY - box.top) / box.height) * H,
    )
  })
  c.addEventListener('pointercancel', () => {
    touch = undefined
    game.aim?.(null)
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) held.clear()
    if (document.hidden && !paused) togglePause()
  })

  let last = performance.now()
  const frame = (now: number) => {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000))
    last = now
    if (!paused) game.update(dt)
    game.draw()
    if (paused) panel([['PAUSED', '#ffd34d']])
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
