# Drawing dungeon-game with `@sdxc/pixel-art`

Every drawing of `apps/dungeon-game` moved from rows of palette keys (`Grid` + `Palette`) to the `Bitmap` and `Sprite`
classes of `@sdxc/pixel-art`. The art looks the same to the last pixel, it is still drawn in the browser, and nothing is
painted on the server.

**Done on 2026-12-31, all of it.** The pixels are the same, painting a floor and starting to paint take about a third less
time, and the compressed JavaScript grows by about 52 KB (2.5%).

## What was measured

Times are from JavaScriptCore, the engine of Safari, run through Bun on a Mac. They compare engines and code, and say
nothing yet about a real iPhone or iPad.

| What                                        | Before          | After           |
| ------------------------------------------- | --------------- | --------------- |
| Loading what paints floors, once            | 355 ms          | 235 ms          |
| Painting the caves, the ruins               | 70, 120 ms      | 40, 80 ms       |
| Painting the forge, the frozen floors       | 90, 115 ms      | 49, 80 ms       |
| A wolf in one coat                          | 11.15 ms        | 11.29 ms        |
| Each other coat of the same wolf            | 11.15 ms        | 0.12 ms         |
| All 232 creatures in two coats              | 22,282 ms       | 11,292 ms       |
| A number on the status                      | 16.7 µs         | 2.0 µs          |
| Client JavaScript, compressed (all bundles) | 2,087,874 bytes | 2,139,580 bytes |

- The first coat of a creature takes between the same and 9% more time. A creature is painted in at least two, so the whole takes about half.
- The time of a frame has not been measured in a browser. The game still copies pictures painted ahead of time.
- A bitmap takes two bytes for each pixel in memory. The sprite of a wolf is about 232 KB and the largest creatures
  about 1 MB; the worker that paints them keeps eight at most.

## What had to change in the package

- **More than 255 colors.** The tiles of a floor share a palette of up to 501. Giving each tile a smaller palette cost 42
  ms for each floor, so palettes now go up to 65,535 colors.
- **One size in memory.** Mixing bitmaps of one and two bytes for each pixel made composing about four times slower in
  Safari's engine, so all of them use two. Files of up to 255 colors are written as before.

## How a drawing is written

- A drawing by hand is `Bitmap.parse(rows, { palettes, keys })`; one with frames, sides or poses is a `Sprite`.
- **Each sprite, with its bitmaps, has a file of its own, and so does each bitmap that belongs to no sprite.** What a
  single rule draws in series, such as the slabs of a floor, is one family in one file.
- The same shape in other colors is one bitmap with more palettes, picked with `recolor`.
- Setting pixels one by one is about three times slower than reading finished rows, so the builders of shapes
  (`Figure`, `Effect`, `Sketch`) keep making rows and end in a bitmap.

## What stays on the canvas

Lights and glows, the dither of the halls, text, whatever fades or dissolves, shadows, cracks, the room put together
from its tiles, the canvases that come back when Safari drops them, the packed copies of each picture, the painted paper
of Tiamat, and SVG icons that take the color of the text.

## What stays as rows

Eyes, mouths and brows inside a figure, letters and runes, strokes of two or three rows, the shades of a stair, the meander of the labyrinth and the legs of
whoever rides: they are strokes or patterns that take the colors of what they join, and end in its bitmap. The pieces set on floors, walls, statues, furniture,
dens and signs are bitmaps with a file each.

## Order of the work

The shared base came first: painting takes a bitmap or rows, so each drawing moves by itself and the game works after
every commit. Then five parts, with files of their own, at the same time:

1. Monsters: creatures, bosses, allies, mounts and effects.
2. Characters: the hero, hair, clothes, people, gods and statues.
3. Gear: weapons, shields, pieces with a name, sets and trophies.
4. Icons: menus, spells, skills, loot and frames.
5. Floors: tiles, rooms, furniture, the town and the interiors.

## How sameness is checked

`bun app/test/golden.ts` paints every drawing and prints a mark of the size and of the color and opacity of every pixel.
The marks from before the work are compared with those after each part: 232 creatures in four coats and with giant
heads, 466 effects, 124 sheets of floors, the hero with each hairstyle and outfit, 930 loose drawings and 880 pictures
of the wiki. It compares painted pixels and not a running browser, so the game is also played before it is published.
