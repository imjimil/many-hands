import type { Look, Make } from '../lib/stage.ts'
export interface Entry extends Look { id: string; name: string; line: string; verb: string; load: () => Promise<{ default: Make }> }
// Position in this list is the hour on the dial: 1 to 12.
export const CLOCKS: Entry[] = [
  { id: 'al-dente', name: 'Al Dente', line: 'The noodles know what time it is. Lunchtime, mostly.', verb: 'Stir it', bg: '#ea4426', ink: '#4a0b00', paper: '#fff0dc', head: '#fff0dc', load: () => import('./noodles.ts') },
  { id: 'cat-nap', name: 'Cat Nap', line: 'Four cats, asleep on the job. They move when they feel like it.', verb: 'Pet one', bg: '#c9b8ff', ink: '#2b1758', paper: '#f7f3ff', head: '#2b1758', load: () => import('./cats.ts') },
  { id: 'set-time', name: 'Set Time', line: 'A fresh raspberry jelly every minute. It never quite settles.', verb: 'Poke it', bg: '#aeeed4', ink: '#5c0730', paper: '#fff3f8', head: '#5c0730', load: () => import('./jelly.ts') },
  { id: 'four-oclocks', name: "Four O'Clocks", line: 'Real flowers, named for opening at four. These do overtime.', verb: 'Pick some', bg: '#ffb38f', ink: '#5a0f3c', paper: '#fff2e6', head: '#5a0f3c', load: () => import('./flowers.ts') },
  { id: 'rush-hour', name: 'Rush Hour', line: 'Everyone has somewhere to be. For one minute, it is here.', verb: 'Scatter', bg: '#ffc200', ink: '#33230a', paper: '#fffaea', head: '#33230a', load: () => import('./crowd.ts') },
  { id: 'knock-on', name: 'Knock-On', line: 'Somebody has to stand them all up again. Not you.', verb: 'Push one', bg: '#00a99a', ink: '#00302c', paper: '#fdf6e6', head: '#00221f', load: () => import('./dominoes.ts') },
  { id: 'loose-ends', name: 'Loose Ends', line: 'Knits the time, stitch by stitch. Please do not pull the thread.', verb: 'Pull it', bg: '#0a8a55', ink: '#02200f', paper: '#fff0d2', head: '#fff0d2', load: () => import('./knit.ts') },
  { id: 'toast', name: "Toast O'Clock", line: 'Fresh minutes, burnt to order. Stale ones go on the pile.', verb: 'Bite it', bg: '#5cb8ff', ink: '#062c4f', paper: '#fff6d6', head: '#062c4f', load: () => import('./toast.ts') },
  { id: 'office-hours', name: 'Office Hours', line: 'Nine to five, and every other time, held up by weak glue.', verb: 'Rustle them', bg: '#d3dade', ink: '#1f2a33', paper: '#fff49a', head: '#1f2a33', load: () => import('./notes.ts') },
  { id: 'pins', name: 'Pins & Needles', line: 'Steel pins with a very good memory. Lean on them.', verb: 'Press it', bg: '#2438e0', ink: '#0a1266', paper: '#eef1ff', head: '#eef1ff', load: () => import('./pins.ts') },
  { id: 'hot-air', name: 'Hot Air', line: 'One goes down every minute, and another goes up.', verb: 'Pop one', bg: '#ff8fb1', ink: '#5a0016', paper: '#fff1f4', head: '#5a0016', load: () => import('./balloons.ts') },
  { id: 'make-a-wish', name: 'Make a Wish', line: 'It is always somebody’s birthday. Trick candles, sorry.', verb: 'Blow', bg: '#2a1033', ink: '#2a1033', paper: '#ffe6c2', head: '#ffd9a0', load: () => import('./cake.ts') },
]
