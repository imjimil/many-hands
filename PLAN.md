# Many Hands: design and build plan

**A shop of clocks that work for a living.** Every clock makes the real time out of something you want to touch, and you can wreck it. It always puts itself right.

Status: approved 23 Dec 2026 and expanded to twelve clocks (section 9). Where section 9 differs from an earlier section, section 9 wins. Nothing in `mockups/` is final code.

## 1. Why this idea

| What I found | What it means for us |
|---|---|
| [clocks.dev](https://zeli.app/story/48923380.md), a gallery of web clocks, got 304 points on Hacker News in July 2026. Its description is all digital, on-screen designs. | People love unusual clocks. The open space is physical ones you can break. |
| Maarten Baas's [Real Time clocks](https://en.wikipedia.org/wiki/Real_Time_(art_series)) show people making the time by hand. | The labour is the show. Watch the minute being *made*. |
| [ClockClock 24](https://humanssince1982.com/the-clockclock-project) moves freely, then aligns into the time once a minute. | The change of minute is the main event, never a silent swap. |
| [Bruno Simon's site](https://www.awwwards.com/) is a physics toy first and won Awwwards Site of the Month, January 2026. | Touch comes before reading. No intro screen, no loading speech. |

Not verified: why those award juries chose what they chose. I found no published reasoning.

## 2. Rules that decide every argument

1. **Three-second test.** A stranger knows the time and what to touch within three seconds, with sound off.
2. **One verb per clock.** Pop it. Pull it. Bite it. If a clock needs instructions, cut the clock.
3. **The time is always right.** Whatever you break is repaired to the *current* minute.
4. **The minute is a performance.** Two to four seconds, different for every clock, worth waiting for.
5. **One material, one colour world.** Each set is a photo studio in a single colour. Nothing else competes.
6. **The interface is shop stationery.** A swing tag and small icons, no floating panels.

## 3. Look

| Set | Backdrop | Hero | Ink | Paper |
|---|---|---|---|---|
| Hot Air | pink `#ff8fb1` | foil red `#f0122d` | `#5a0016` | `#fff1f4` |
| Loose Ends | green `#0a8a55` | wool orange `#ff5a1f` | `#02200f` | `#fff0d2` |
| Toast O'Clock | blue `#5cb8ff` | enamel yellow `#ffd21f` | `#062c4f` | `#fff6d6` |

- **Type:** Bagel Fat One for names and the balloon and toast numerals, because it already looks inflated. Instrument Sans for everything you read.
- **Light:** soft studio light from upper left, large white reflections, one soft shadow on a seamless backdrop.
- **Layout:** the clock fills the screen. Phones stack hours over minutes (toast stays side by side). Tag bottom left on desktop, above the icons on phone.

## 4. The first three clocks

### Hot Air (pop it)
- **Minute change:** the old balloon loses its knot, blows a raspberry, whips round the set and out of frame. The new one unrolls flat and inflates with creaks.
- **Touch:** tap to burst. Foil shreds fly, the ribbon drops, neighbours rock from the blast. Drag to pull a balloon by its ribbon, let go and it bobs back.
- **Surprise:** pop all four quickly and the replacements arrive over-inflated, squeaking against each other.
- **Mockup lesson:** the material is right. The "pop" only shrinks, so bursting is the biggest job here.

### Loose Ends (pull it)
- **Minute change:** the needles unpick down to the digits that changed and knit them again, stitch by stitch.
- **Touch:** drag the loose thread. Rows unravel at the speed of your finger, the yarn goes wavy and the ball rolls. Let go and it knits back.
- **Surprise:** unravel it completely and the empty needles look at each other, then start again.
- **Mockup lesson:** the knit reads beautifully. It needs soft fuzz at the edges, real loops on the needle, and movement calculated on the graphics chip so phones stay smooth.

### Toast O'Clock (bite it)
- **Minute change:** the lever drops, the slots glow, smoke curls, then *ping*: a fresh minute leaps out and the old one lands on the stale pile.
- **Touch:** tap a slice to bite it, crumbs and all. Three bites and it is gone, so another is toasted. Turn the dial for paler or blacker toast.
- **Surprise:** the pile is the real last few minutes. Turn the dial to full and the time comes out as charcoal.
- **Mockup lesson:** bread and butter work. The toaster is the weakest object: it needs real chrome reflections, seams and a glowing interior. The leap must stay in frame on short screens.

## 5. Interface

- **Swing tag:** name, one line, one button. It swings when the clock changes or you tug it, then **settles**. A tag that never stops makes the button hard to hit (testing caught this).
- **Changing clocks:** swipe, arrow keys or icons. The next set slides over the last with a clean edge, like changing studio backdrops, and the interface colour changes exactly at that edge.
- **Small laptops:** the tag folds down to name and button so it never covers a digit. The 960×600 mockup fails this today.
- **Sound:** short physical sounds, only after a tap, with a clear mute button. The site must be just as good in silence.
- **Sharing:** each clock has its own link, plus a clean full-screen mode for a spare monitor.
- **Everyone:** full keyboard use; time announced to screen readers without chatter; 44px or larger targets; a button for every drag; 12 or 24-hour time from the device. With reduced motion, minutes cross-fade.

## 6. How it is built

- Vite, TypeScript and three.js 0.188, all in `many-hands/`. No server, accounts, keys or tracking. No downloaded 3D models: every object is made in code.
- **One small shared contract:** each clock provides `show(time)`, `touch(...)`, `tick(...)` and `dispose()`. A shared stage owns the camera, light, sizing and swiping.
- Only visible sets are drawn. The next is prepared while idle. Drawing stops when the tab is hidden.
- Bursting and crumbs use simple hand-written motion. A physics library is added only if that looks fake.
- **WebGL, not the newer WebGPU:** nothing here needs it, and WebGL runs on more phones.

| Target | Limit | Mockup today |
|---|---|---|
| Desktop 1440×900 | 60 fps | 61 fps in Chrome on this Mac, one clock at a time |
| Real mid-range phone | 50+ fps, never below 30 | not measured |
| First clock visible | under 2.5 s on 4G | not measured |
| Download before first clock | under 400 KB compressed | not measured |

If a device falls behind: lower resolution first, then shadow detail, then fuzz. Never the numerals.

## 7. Order of work

Each step ends with something you can open, and with phone and desktop screenshots.

1. **Stage:** shared light, camera, swiping, tag and time logic. *Done when* time tests pass across midnight, clock changes and waking from sleep, and no digit is covered from 320×568 to 1920×1080.
2. **Hot Air, completely finished.** *Done when* popping feels satisfying ten times in a row. **You review here**, before I repeat the approach.
3. **Loose Ends.** *Done when* unravelling follows a finger with no visible lag on a real phone.
4. **Toast O'Clock.** *Done when* the toaster looks as good as the bread.
5. **Sound, sharing and full screen.**
6. **Finish:** slow phone, Safari, Firefox, keyboard only, reduced motion, an hour left running with steady memory.
7. **Putting it online:** only with your explicit yes.

**Later, only if the first three are loved:** *Rush Hour* (a tiny crowd runs into position; scatter them with a finger), *Noodle Time* (stir the bowl) and a shop-window view of everything on one shelf.

## 8. Risks

- **Feel cannot be proved by screenshots.** You need to play with step 2 on your own phone.
- **I cannot judge sound by ear.** You approve every sound.
- **Knitting is the heaviest clock** (about 1,900 stitches in the desktop mockup). If phones struggle, use fewer, chunkier stitches.
- **It could become a gallery of gimmicks.** The defence is rule 2 and stopping at three until they are excellent.

## 9. Expansion: twelve clocks, one for each hour

You asked for a wide choice. Twelve clocks sit on a dial, so **the menu is itself a clock face**. Arrive at 4 and you meet the four o'clock flowers. Each hour has a reason for its clock.

| Hour | Clock | Material and world | Verb | How it makes a new minute |
|---|---|---|---|---|
| 1 | **Al Dente** | noodles in dark broth, tomato red table | Stir it | strands slither into the next digit |
| 2 | **Cat Nap** | four furry cats on lilac | Pet one | a cat gets up, re-curls into the new number |
| 3 | **Set Time** | raspberry jelly on plates, mint | Poke it | melts flat, a fresh one plops out of the mould |
| 4 | **Four O'Clocks** | a meadow at dawn, peach | Pick them | old blooms fold, new ones open |
| 5 | **Rush Hour** | hundreds of commuters on yellow | Scatter them | the crowd runs to new places |
| 6 | **Knock-On** | dominoes on teal | Push one | the run falls, then stands up as the new time |
| 7 | **Loose Ends** | wool on green | Pull it | unpicks and re-knits |
| 8 | **Toast O'Clock** | toast on blue | Bite it | pops up burnt to order |
| 9 | **Office Hours** | a wall of sticky notes on grey | Rustle them | wrong notes drop off, new ones slap on |
| 10 | **Pins & Needles** | a chrome pin toy on ultramarine | Press it | thousands of pins slide |
| 11 | **Hot Air** | foil balloons on pink | Pop one | one whizzes off, another inflates |
| 12 | **Make a Wish** | birthday cake in the dark | Blow them out | a candle sinks, a new one rises and lights |

**Kept different on purpose:** hard, soft, wet, furry, alive, paper, metal, fire. Four camera angles. Twelve backdrops with no two alike. One dark set, so the midnight clock feels like an event.

**Rejected:** neon tubes, split-flap boards, glass blobs, particle clouds and holograms. All are what a generic generator would hand you.

**Shared pieces (built once):** stage and light, digit shapes (font outline, stroke path, stitch grid), flying bits, sound, tag, dial. **Each clock is loaded only when needed**, and at most four are kept in memory.

**Swiping** changes the clock only when you start on empty backdrop. Touching the clock always plays with the clock. Arrow buttons and keys always work.

**Order:** stage, then the three approved clocks, then nine new ones, each checked by eye on phone and desktop, then dial, then full checks.
