// Who is playing: Karen, Dustin, or both on one keyboard.
// With both, Karen is player 0 (WASD) and Dustin is player 1 (arrow keys).

export type Who = 'karen' | 'dustin'
export type Setting = Who | 'both'
export const NAMES: Record<Who, string> = { karen: 'KAREN', dustin: 'DUSTIN' }
export const COLORS: Record<Who, string> = {
  karen: '#ff8ac6',
  dustin: '#7fe3ff',
}

const KEY = 'game-player'
let setting: Setting = 'karen'

/** Two on one board needs a keyboard, so phones only pick a character. */
const canPair = () => matchMedia('(pointer: fine)').matches

export const current = () => setting
export const roster = (): Who[] =>
  setting === 'both' ? ['karen', 'dustin'] : [setting]

/** Which player a movement key belongs to. */
export const keyPlayer = (key: string) =>
  setting === 'both' && key.startsWith('arrow') ? 1 : 0

/** Wire up the button with id "player"; `changed` restarts the game. */
export function playerButton(changed: () => void) {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'karen' || saved === 'dustin') setting = saved
    if (saved === 'both' && canPair()) setting = 'both'
  } catch {
    /* storage blocked: start as Karen */
  }
  const button = document.getElementById('player')!
  const label = () => {
    button.textContent =
      setting === 'both' ? '2 PLAYERS' : `PLAY: ${NAMES[setting]}`
  }
  label()
  button.addEventListener('click', () => {
    const order: Setting[] = canPair()
      ? ['karen', 'dustin', 'both']
      : ['karen', 'dustin']
    setting = order[(order.indexOf(setting) + 1) % order.length]
    try {
      localStorage.setItem(KEY, setting)
    } catch {
      /* see above */
    }
    label()
    button.blur()
    changed()
  })
}
