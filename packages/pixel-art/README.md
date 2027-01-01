# @sdxc/pixel-art

Pixel art as code: bitmaps, animated sprites, map tiles, fonts and a JSON format, out to any image codec.

## Installation

```sh
npm add @sdxc/pixel-art
```

Add a codec such as [`@sdxc/png`](https://www.npmjs.com/package/@sdxc/png) to write image files, and [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result) to handle what reading JSON or an image returns.

## Usage

Draw with the names of a palette. Edges are always hard, and drawing methods chain:

```typescript
import { Bitmap } from "@sdxc/pixel-art";

let slime = new Bitmap({
	width: 16,
	height: 16,
	anchor: { x: 8, y: 15 },
	palettes: { default: { body: "#86b43c", eye: "#1c3a18", edge: "#2f5b2a" } },
})
	.ellipse(2, 5, 12, 10, "body")
	.set(5, 9, "eye")
	.set(10, 9, "eye")
	.outline("edge");
```

Encode it with any codec that takes `ImageData`-shaped pixels:

```typescript
import { encode } from "@sdxc/png/encode";

let response = new Response(encode(slime.scale(8).toImage()).stream(), {
	headers: { "Content-Type": "image/png" },
});
```

Give it more palettes and wear them by name. A palette lists only the colors it changes:

```typescript
let palettes = {
	default: { body: "#86b43c", eye: "#1c3a18" },
	red: { body: "#e8603c" },
};

let normal = new Bitmap({ width: 16, height: 16, palettes }).ellipse(2, 5, 12, 10, "body");
let red = normal.recolor("red");
let blue = normal.recolor({ body: "#64a0ec" });
```

Store it as JSON and read it back anywhere:

```typescript
import { isFailure } from "@sdxc/result";

let text = JSON.stringify(slime);

let read = Bitmap.fromJSON(JSON.parse(text), { colors: ["body", "eye"] });
if (isFailure(read)) console.error(read.error.message);
else read.data.recolor({ body: "#64a0ec" });
```

Animate several bitmaps with a `Sprite`:

```typescript
import { Sprite } from "@sdxc/pixel-art";

let sprite = new Sprite({
	frames: { stand: slime, low: slime.clone().rect(0, 0, 16, 7, null) },
	animations: { idle: { frames: ["stand", "low"], duration: 400 } },
});

let frame = sprite.frameAt("idle", 450); // the `low` bitmap
```

Put many drawings in one image with a `Sheet`, and find each one in it:

```typescript
import { Sheet } from "@sdxc/pixel-art";

let sheet = new Sheet({
	heart: Bitmap.parse(["r.r", "rrr", ".r."], { palettes: { default: { r: "#d83048" } } }),
	sprite,
});

let image = sheet.toImage();
let { x, y, width, height } = sheet.region("heart");
let shown = sheet.region(sprite.frameAt("idle", 450));
```

Join the tiles of a map with an `Autotile`, from one drawing of three by three tiles:

```typescript
import { Autotile } from "@sdxc/pixel-art";

let palettes = { default: { sand: "#e0c080", water: "#3c68b4" } };
let lake = new Bitmap({ width: 48, height: 48, palettes })
	.rect(0, 0, 48, 48, "sand")
	.rect(6, 4, 36, 40, "water")
	.rect(4, 6, 40, 36, "water");

let map = [".~~.", "~~~~", ".~~."];
let water = Autotile.from(lake);
let tile = water.tileAt(1, 0, (column, row) => map[row]?.[column] === "~");
```

Write with letters of your own with a `Font`:

```typescript
import { Font } from "@sdxc/pixel-art";

let palettes = { default: { ink: "#1c1830" } };
let font = new Font({
	H: Bitmap.parse(["#.#", "###", "#.#"], { palettes, keys: { "#": "ink" } }),
	I: Bitmap.parse(["#", "#", "#"], { palettes, keys: { "#": "ink" } }),
});

let { width, height } = font.measure("HI HI", { maxWidth: 40 });
let text = font.write("HI HI", { maxWidth: 40 }); // a Bitmap of that size
```

## API

`@sdxc/pixel-art` exports everything but `pixelate`, which only its own entry point has. Each of the others is also an entry point of its own: `@sdxc/pixel-art/bitmap`, `/sprite`, `/sheet`, `/autotile`, `/font` and `/ramp`.

### `Bitmap`

A picture of up to 65,535 named colors, two bytes for each pixel. Drawing methods change it and return it; transformations return a new one.

#### `new Bitmap({ width, height, palettes, anchor? })`

A transparent bitmap. It throws a `RangeError` for a size, an anchor, a color or a palette it cannot use.

- `palettes.default`: a CSS color for every name.
- Any other palette: the colors it changes. The rest come from `default`.
- `anchor`: the point that goes where the drawing is put, such as the one between the feet. Defaults to the upper left corner.

Colors are read once, and the `palettes` object is frozen, so a later change to it throws a `TypeError`. The same goes for `keys` and for the colors given to `recolor`.

#### `Bitmap.from(image, { palettes, dither?, anchor? }): Result<Bitmap, PixelArtError>`

Draws decoded pixels with the nearest colors of `default`. A pixel under half opacity becomes transparent. With `dither: true`, a color between two of the palette is a pattern of both. It fails when the size of the image and its bytes do not match.

#### `Bitmap.from(image, { anchor? }?): Result<Bitmap, PixelArtError>`

Without palettes it keeps every color of the image, each named by its hex, such as `"#86b43c"`. `colors` is then the list of what the image uses. It fails past 65,535 colors.

#### `Bitmap.parse(rows, { palettes, keys?, anchor? }): Bitmap`

Reads rows of text, one character for each pixel. `keys` says which color each character is; a dot or a space is transparent.

```typescript
let heart = Bitmap.parse([".r.r.", "rrrrr", ".rrr.", "..r.."], {
	palettes: { default: { blood: "#d83048" } },
	keys: { r: "blood" },
});
```

#### `Bitmap.fromJSON(json, { colors?, palettes?, maxPixels? }): Result<Bitmap, PixelArtError>`

Reads what `JSON.stringify(bitmap)` wrote. The `colors` and `palettes` asked for must be in the file, and become the types of the bitmap. `maxPixels` defaults to 16,777,216.

#### `Bitmap.fromCollection(json, { names?, maxPixels? }): Result<Record<string, Bitmap>, PixelArtError>`

Reads many bitmaps from one file, which is what `JSON.stringify({ slime, bat })` writes. The error names the one that failed.

#### `Bitmap.compose({ width, height }, pieces): Bitmap.Pixels`

Puts many bitmaps in one image, each with its own colors and by its anchor. A piece is `{ bitmap, x, y }`, and later ones go on top.

#### Properties

- `width`, `height`, `anchor`
- `colors`: the color of every name as the bitmap wears them now.
- `palettes`: the palettes it was made with.
- `pixelCount`: `width * height`.
- `isEmpty`: whether nothing is drawn.

#### Drawing

Methods that take a color take its name, or `null` to clear, except `outline`, which needs a name. What falls outside is left out.

- `set(x, y, color)` and `get(x, y)`: one pixel. `get` returns `null` where it is transparent.
- `rect(x, y, width, height, color)`: a filled rectangle.
- `ellipse(x, y, width, height, color)`: the filled ellipse inside that rectangle.
- `line(x1, y1, x2, y2, color)`: one pixel wide, both ends included.
- `polygon(corners, color)`: a filled shape between `[x, y]` corners.
- `fill(x, y, color)`: a bucket, from one pixel to those of its color joined to it by a side.
- `paint((x, y, color) => …)`: asks for every pixel. A name paints, `null` clears and `undefined` leaves it.
- `stamp(bitmap, x, y)`: draws another bitmap by its anchor, with its colors matched by name.
- `outline(color, { corners? })`: a line of one pixel around what is drawn. Call `pad(1)` first when the drawing reaches a side.

`set`, `get` and `fill` take whole pixels and throw a `RangeError` for any other. Shapes and `stamp` go to the nearest whole pixel, and throw one for `NaN`.

Drawing on a bitmap frozen with `Object.freeze` throws a `TypeError`. Its `clone()` can be drawn on.

#### Transformations

The anchor stays over the same part of the drawing in all of them.

- `clone()`: a copy to draw on.
- `recolor(palette)`: a palette by name, or the colors to change. The rest come from `default`.
- `tint(color, amount?)`: every color moved toward a CSS color, by 0.5 unless told otherwise.
- `silhouette(color)`: the whole drawing in one CSS color.
- `flipX()`, `flipY()`, `rotate(90 | 180 | 270)`
- `scale(times)`: each pixel as a square, in whole sizes.
- `crop({ x, y, width, height })`, `trim()`, `pad(pixels)`
- `stretch({ width, height, edges })`: a frame or a button at another size. Its corners stay, its sides repeat along one way and its middle along both. `edges` is how many pixels stay on every side, or on each one by name.

#### `tiles({ width, height, gap?, margin? }): Bitmap[][]`

Cuts the drawing in tiles, as `tiles[row][column]`. Each has its anchor in its own upper left corner. `gap` and `margin` are the pixels a sheet leaves between its tiles and around them, and both default to `0`.

#### `toImage(): Bitmap.Pixels`

`{ width, height, data }` with RGBA bytes, for an [`@sdxc/image`](https://www.npmjs.com/package/@sdxc/image) codec, `putImageData` or a texture.

#### `toJSON(): Bitmap.JSON`

What `JSON.stringify` calls. It holds the finished pixels and every palette. A bitmap in other colors stores those as `default`, so it reads back as it looks.

### `Sprite`

Named frames of one size, anchor and palette, with the animations made of them.

#### `new Sprite({ frames, animations? })`

- `frames`: a bitmap for each name. They are copied.
- `animations`: `{ frames, duration, loop? }` for each name. `duration` is the milliseconds of each frame, and `loop` defaults to `true`.

It throws a `RangeError` for frames that do not match and for an animation that cannot play. A flipped or turned frame matches the original when its anchor is in the middle.

#### `Sprite.fromJSON(json, { frames?, animations?, colors?, palettes?, maxPixels? }): Result<Sprite, PixelArtError>`

Reads what `JSON.stringify(sprite)` wrote, with the same checks as `Bitmap.fromJSON`.

#### `Sprite.fromCollection(json, { names?, maxPixels? }): Result<Record<string, Sprite>, PixelArtError>`

Reads many sprites from one file.

#### Members

- `frameAt(animation, elapsed)`: the bitmap an animation shows some milliseconds after it began. One that does not loop stays on its last frame.
- `frame(name)`: a frame by its name, always the same object. Frames are read-only, so draw on a `clone()`.
- `for (let [name, frame] of sprite)`: every frame with its name, in order.
- `frames`, `animations`, `width`, `height`, `anchor`, `pixelCount`
- `recolor(palette)`: every frame in other colors.
- `map((frame, name) => bitmap)`: every frame through a change. Each comes as a copy to draw on.
- `toJSON()`: the palettes once, and the pixels of each frame.

### `Sheet`

Many drawings in one image, such as the tiles of a map or everything a screen shows.

#### `new Sheet(drawings, { gap? })`

- `drawings`: a `Bitmap`, a `Sprite`, an `Autotile` or a `Font` for each name, of any size and colors. It takes them as they look now, and those that look the same share one place.
- `gap`: empty pixels between drawings. Defaults to `0`.

It throws a `RangeError` without a drawing.

#### `region(drawing): Sheet.Region`

Where a drawing is: `{ x, y, width, height, anchor }`. It takes the name of a bitmap, or the bitmap itself, which is how to find the frame of a sprite, a tile or a letter. It throws a `RangeError` for one the sheet does not have.

#### `toImage()`, `width`, `height`

The whole image, as `Bitmap` answers its own.

### `Autotile`

One tile for each way a place of a map joins the ones around it.

#### `Autotile.from(patch, { inner? }?): Autotile`

Cuts every tile from a drawing of three by three tiles, with its corners, its sides and its middle. `inner` is one more tile: what shows in each of its corners when two sides join and the corner between them does not. Without it, those corners look like the middle. The pieces meet halfway across a tile, so the sides have to match there.

#### `new Autotile(draw, { corners? })`

Asks `draw` for the tile of each shape: 16 by their sides, or 47 with `corners: true`. A shape has an `id` and a boolean for each neighbor, from `top` and `topRight` around to `topLeft`.

#### Members

- `tileAt(column, row, joins)`: the tile of a place. `joins(column, row)` says whether another place joins it, and is also asked about places outside the map. The same shape is always the same read-only bitmap.
- `tile(shape)`: the tile of a shape.
- `for (let [shape, tile] of autotile)`: every one.
- `map((tile, shape) => bitmap)`: every tile through a change, such as another palette.
- `width`, `height`, `corners`

#### `Autotile.shapeAt(column, row, joins, { corners? })`, `Autotile.shapes({ corners? })`

The shape of a place, and all of them, for tiles you keep on your own.

### `Font`

Letters as bitmaps, and the text they write.

#### `new Font(letters, { gap?, lineGap?, missing? })`

- `letters`: a bitmap for each character, of any width and all with the same palettes. The `y` of their anchors is the line they stand on, so a `g` can hang under it.
- `gap`, `lineGap`: empty pixels between letters and between lines. Both default to `1`.
- `missing`: what is drawn for a character without a letter. Without it, writing one throws a `RangeError`.

A space is three pixels wide unless there is a letter for it.

#### `write(text, { maxWidth?, maxHeight?, align? }): Bitmap`

The text as one bitmap. Lines break at spaces to fit `maxWidth`, and a word longer than a line is cut. What goes past `maxHeight` is left out, and the last line ends in `…`. `align` is `"left"`, `"center"` or `"right"`.

#### `measure(text, { maxWidth?, maxHeight? }): { width, height }`

The size `write` gives the same text.

#### `pages(text, { maxWidth?, maxHeight? }): string[]`

The text in parts that each fit, for a dialog that shows one after another.

#### Members

- `has(text)`: whether it has every letter of a text.
- `height`, `baseline`: of one line.
- `for (let [letter, bitmap] of font)`: every letter.

### `ramp(color, steps?, { shift? }?)`

The shadows and lights of a color as hex, darkest first, with the color itself in the middle. `steps` defaults to `5`. Shadows lean to blue and lights to yellow, by up to `shift` degrees of hue, `40` unless told otherwise.

```typescript
import { ramp } from "@sdxc/pixel-art";

let [outline, shadow, body, light, shine] = ramp("#3c5cc0");
```

### `pixelate(image, { width?, height?, colors?, palettes?, dither?, anchor? }?)`

Makes an image small and redraws it with few colors. It answers a promise of a `Result` with the `Bitmap`, and comes from `@sdxc/pixel-art/pixelate`. `image` is a decode from an [`@sdxc/image`](https://www.npmjs.com/package/@sdxc/image) codec, or its pixels.

- `width`, `height`: the new size. With one, the other keeps the proportion.
- `colors`: the most colors to choose from the image, up to 256. Defaults to `16`.
- `palettes`: your own colors instead, as `new Bitmap` takes them.
- `dither`: mixes two colors in a pattern where the image has one between them.

```typescript
import { decode } from "@sdxc/jpeg/decode";
import { pixelate } from "@sdxc/pixel-art/pixelate";

let portrait = await pixelate(decode(bytes), { width: 64, colors: 12, dither: true });
```

### `PixelArtError`

What reading JSON or an image fails with. Its message says what is wrong.

### `@sdxc/pixel-art/schemas/v1.json`

The stored format as a JSON Schema 2020-12 document, also published at `https://sdxc.dev/schemas/pixel-art/v1.json`. It accepts a bitmap, a sprite or a collection, and `#/$defs/Bitmap` or `#/$defs/Sprite` accepts only that kind. `v1` is the `version` of the files, and a later one gets its own document.

### Types

#### `Palette<Name>`

CSS colors by name.

#### `PaletteOf<typeof palette>`

The type of another palette over the same names, where each is optional.

#### `Bitmap.Pixels`, `Bitmap.Piece`, `Bitmap.Area`, `Bitmap.JSON`, `Sprite.Animation`, `Sprite.JSON`, `Sheet.Region`, `Autotile.Shape`, `Font.Box`

What the methods above take and return.

## Command line

```sh
sdxc pkg pixel-art render slime.ts -o slime.png --scale 8
```

`sdxc pkg pixel-art` runs through [`@sdxc/kit`](https://www.npmjs.com/package/@sdxc/kit), which brings the codecs and `@sdxc/cli`. They are optional peers, so installing the library alone leaves them out.

`render` draws a PNG, or a GIF when `--output` ends in `.gif`. It takes the JSON of a bitmap or a sprite, or a TypeScript or JavaScript file that exports a `Bitmap`, a `Sprite`, a `Sheet`, a `Font` or a function that makes one. It runs that file, so use it only on code you trust.

```sh
sdxc pkg pixel-art render slime.json -o red.png --palette red
sdxc pkg pixel-art render slime.ts -o walk.gif --animation walk --scale 4
sdxc pkg pixel-art render font.ts --text "Game over" -o title.png --watch
```

`--export` picks one export of several, `--frame` a frame of a sprite, `--max-width` breaks the lines of a text, and `--watch` draws again each time you save.

`import` stores a PNG, JPEG or WebP as JSON. It keeps every pixel, unless `--width`, `--colors` or `--dither` turn it into pixel art first.

```sh
sdxc pkg pixel-art import slime.png -o slime.json
sdxc pkg pixel-art import photo.jpg -o photo.json --width 64 --colors 16
```

Without `--output`, both write to stdout, and without a file they read stdin. They exit 2 when something cannot be read, drawn or written.

## Pattern: Keep Palettes Beside a Drawing

`PaletteOf` checks that a variant only names colors the drawing has.

```typescript
import type { PaletteOf } from "@sdxc/pixel-art";

import { Bitmap } from "@sdxc/pixel-art";

let normal = { skin: "#e0ac7c", tunic: "#3c68b4", hair: "#5a3820" };
let guard = { tunic: "#a83c3c" } satisfies PaletteOf<typeof normal>;
let elder = { hair: "#d8d8e0" } satisfies PaletteOf<typeof normal>;

let villager = new Bitmap({
	width: 16,
	height: 24,
	palettes: { default: normal, guard, elder },
})
	.rect(4, 2, 8, 7, "skin")
	.rect(4, 1, 8, 3, "hair")
	.rect(3, 9, 10, 9, "tunic");

let crowd = [villager, villager.recolor("guard"), villager.recolor("elder")];
```

## Pattern: Send Sprites From a Server

The server draws and answers the finished pixels, so new art reaches the browser without a new build of the game. The anchor in the middle keeps the bat in place when it is flipped.

```typescript
import { Bitmap, Sprite } from "@sdxc/pixel-art";
import { isFailure } from "@sdxc/result";

// On the server
let palettes = { default: { wing: "#5c4878" } };
let up = new Bitmap({ width: 16, height: 16, anchor: { x: 8, y: 8 }, palettes }).polygon(
	[
		[8, 9],
		[1, 2],
		[15, 2],
	],
	"wing",
);
let bat = new Sprite({
	frames: { up, down: up.flipY() },
	animations: { fly: { frames: ["up", "down"], duration: 120 } },
});

export function handler() {
	return Response.json({ bat });
}

// In the browser
export async function loadSprites() {
	let response = await fetch("/sprites.json");
	let sprites = Sprite.fromCollection(await response.json(), { names: ["bat"] });
	if (isFailure(sprites)) throw sprites.error;
	return sprites.data;
}
```

## Pattern: Draw on a Canvas

Paint each bitmap once on a canvas of its own and keep it. `frame` and `frameAt` always return the same object for a frame, so a `WeakMap` finds it.

```typescript
import type { Bitmap } from "@sdxc/pixel-art";

let painted = new WeakMap<Bitmap, OffscreenCanvas>();

function canvasOf(bitmap: Bitmap): OffscreenCanvas {
	let canvas = painted.get(bitmap);
	if (canvas === undefined) {
		canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
		let { data, height, width } = bitmap.toImage();
		canvas.getContext("2d")?.putImageData(new ImageData(data, width, height), 0, 0);
		painted.set(bitmap, canvas);
	}
	return canvas;
}

export function draw(context: CanvasRenderingContext2D, bitmap: Bitmap, x: number, y: number) {
	context.drawImage(canvasOf(bitmap), x - bitmap.anchor.x, y - bitmap.anchor.y);
}
```

## Pattern: Flash When Hit

Show the character in white for a moment. Make the flash once for the whole sprite, not on every frame of the game.

```typescript
import type { Sprite } from "@sdxc/pixel-art";

export function withFlash(sprite: Sprite) {
	let flash = sprite.map((frame) => frame.silhouette("#ffffff"));

	return (animation: string, elapsed: number, sinceHit: number) =>
		(sinceHit < 80 ? flash : sprite).frameAt(animation, elapsed);
}
```

## Pattern: Dress a Character

`compose` joins bitmaps of different palettes by their anchors, so gear is drawn once and fits every body.

```typescript
import { Bitmap } from "@sdxc/pixel-art";

let feet = { x: 8, y: 23 };

let body = new Bitmap({
	width: 16,
	height: 24,
	anchor: feet,
	palettes: { default: { skin: "#e0ac7c" } },
}).rect(4, 2, 8, 21, "skin");

let armor = new Bitmap({
	width: 16,
	height: 24,
	anchor: feet,
	palettes: { default: { plate: "#a4acb8" }, gold: { plate: "#e0b040" } },
}).rect(3, 9, 10, 8, "plate");

let hero = Bitmap.compose({ width: 16, height: 24 }, [
	{ bitmap: body, ...feet },
	{ bitmap: armor.recolor("gold"), ...feet },
]);
```

## Pattern: Read the Format in Another Language

Both classes store plain JSON that any language can read:

- `pixels`, and each of `frames`, is Base64 of one byte for each pixel, row by row from the top. With over 255 `colors` it is two bytes for each pixel, the low one first.
- `0` is transparent. Any other number is the place of a color in `colors`, counted from 1.
- `colors` has the names of `palettes.default` in the order the pixels use.
- Another palette replaces the colors it names, and the numbers stay those of `default`.

```typescript
import { Bitmap } from "@sdxc/pixel-art";

let palettes = { default: { body: "#86b43c", eye: "#1c3a18" }, red: { body: "#e8603c" } };
let keys = { b: "body", e: "eye" } as const;
let bitmap = Bitmap.parse(["...", "beb"], { palettes, keys });

JSON.stringify(bitmap);
// {
//   "version": 1, "width": 3, "height": 2, "anchor": { "x": 0, "y": 0 },
//   "colors": ["body", "eye"],
//   "palettes": { "default": { "body": "#86b43c", "eye": "#1c3a18" }, "red": { "body": "#e8603c" } },
//   "pixels": "AAAAAQIB"
// }
```

The full description is at `https://sdxc.dev/pkg/pixel-art/guides/json-format`.

## Pattern: Add Texture

`paint` sees every pixel, so it can speckle, shade or dither what is already there.

```typescript
import { Bitmap } from "@sdxc/pixel-art";

let tile = new Bitmap({
	width: 16,
	height: 16,
	palettes: { default: { stone: "#585e76", dark: "#3c4058", light: "#7c849c" } },
})
	.rect(0, 0, 16, 16, "stone")
	.paint((x, y, color) => {
		if (color !== "stone") return undefined;
		if (y === 0 || x === 0) return "light";
		return (x * 7 + y * 13) % 11 === 0 ? "dark" : undefined;
	});
```

## Pattern: Mix With Smooth Graphics

[`@sdxc/raster`](https://www.npmjs.com/package/@sdxc/raster) draws text and gradients. Its `nearest` sampling keeps the pixels of a bitmap sharp at any size.

```typescript
import type { Bitmap } from "@sdxc/pixel-art";

import { Canvas, color, imagePattern, linearGradient } from "@sdxc/raster";

export function card(hero: Bitmap) {
	let canvas = new Canvas(1200, 630);
	let sky = linearGradient({
		from: [0, 0],
		to: [0, 630],
		stops: [
			[0, color("#1c1830")],
			[1, color("#52527a")],
		],
	});
	canvas.fillRect(0, 0, 1200, 630, sky);

	let size = 20;
	let image = hero.toImage();
	let transform: [number, number, number, number, number, number] = [size, 0, 0, size, 80, 75];
	canvas.fillRect(
		80,
		75,
		image.width * size,
		image.height * size,
		imagePattern({ image, transform, sampling: "nearest" }),
	);
	return canvas.render();
}
```

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/pixel-art": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
