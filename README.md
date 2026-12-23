# Many Hands

**[Play it: manyhandsclock.vercel.app](https://manyhandsclock.vercel.app/)**

![All twelve clocks showing 10:48](docs/all-twelve.jpg)

Twelve clocks that work for a living. Each one tells the real time in a different material, and each one can be messed with: slurp it, pet it, pop it, blow it out.

There is one clock for each hour on the dial. A visitor arriving at four gets the flowers; at noon, the birthday cake.

| Hour | Clock | Made of | Do this |
|---|---|---|---|
| 1 | Al Dente | noodles in broth | stir |
| 2 | Cat Nap | four sleeping cats | pet |
| 3 | Set Time | raspberry jelly | poke, pull |
| 4 | Four O'Clocks | flowers in a meadow | brush the petals off |
| 5 | Rush Hour | about 500 commuters | scare them |
| 6 | Knock-On | dominoes | push one |
| 7 | Loose Ends | knitting | pull the yarn |
| 8 | Toast O'Clock | toast | bite |
| 9 | Office Hours | sticky notes | rustle |
| 10 | Pins & Needles | a pin toy | lean on it |
| 11 | Hot Air | foil balloons | pop |
| 12 | Make a Wish | candles on a cake | blow |

## Run it

    npm install
    npm run dev        # http://localhost:5211
    npm run build      # makes dist/, a plain static site
    npm test           # time and numeral logic

With the dev server running, `node scripts/check.mjs` walks the app like a visitor, `node scripts/shoot.mjs cat-nap d,m` takes screenshots, and `node scripts/thumbs.mjs` re-takes the menu photos.

Swipe, use the arrow keys, or open the dial to change clock. Sounds are synthesised in the browser and start after the first tap. Add `?at=10:48` to the address to hold a time.

## Adding a clock

Write `src/clocks/yours.ts` exporting a `Make` (see `src/lib/stage.ts`) and add it to `src/clocks/index.ts`. The first digit is a space for single-digit hours in 12-hour time.

Made by Jimil Prajapati. More at [imjimil.github.io](https://imjimil.github.io).
