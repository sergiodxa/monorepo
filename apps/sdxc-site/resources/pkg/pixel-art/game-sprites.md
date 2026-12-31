---
title: Send game sprites as JSON
description: Draw animated sprites on the server, answer them as JSON from a route, and play and recolor them on a canvas in the browser, so new art needs no new build of the game.
section:
    title: Pixel art
    order: 1
order: 2
lastUpdated: 2026-12-31
outcomes:
    - "How to make an animated sprite from several drawings"
    - "How to answer sprites from a route that browsers revalidate"
    - "How to read, recolor and play them on a canvas, with one image for all of them"
---

Art built into a game's JavaScript changes only when players load a new build. Here the server draws
the sprites and answers them as JSON, and the game loads them when it starts. The JSON holds finished
pixels, so the browser never downloads the code that drew them.

This guide continues from [Draw pixel art in code](/pkg/pixel-art/guides/drawing) and uses its
`slime()`.

## Install the packages

```bash
npm add @sdxc/pixel-art @sdxc/http @sdxc/result
```

## Animate the drawing

A `Sprite` holds named frames and the animations made of them. `duration` is how many milliseconds
each frame shows:

```typescript {% title="app/services/art/sprites.ts" %}
import { Sprite } from "@sdxc/pixel-art";

import { slime } from "~/app/services/art/slime";

export function slimeSprite() {
	let stand = slime();
	let blink = stand.clone().set(6, 10, "body").set(9, 10, "body");

	return new Sprite({
		frames: { stand, blink },
		animations: {
			idle: { frames: ["stand", "stand", "stand", "blink"], duration: 200 },
			faint: {
				frames: ["blink", "stand", "blink"],
				duration: 120,
				loop: false,
			},
		},
	});
}

export const SPRITES = JSON.stringify({ slime: slimeSprite() });
```

`JSON.stringify` stores the pixels of each frame and the palettes once per sprite. The sprites are
drawn once, when the module loads.

> [!NOTE]
> A Worker has little time to start. With a lot of art, draw it on the first request, or write the
> JSON to a file when you build.

## Answer it from a route

`etag` and `conditional` let a browser that already has the art get an empty `304`:

```typescript {% title="app/http/controllers/sprites.ts" %}
import { conditional, etag } from "@sdxc/http/cache";
import { unwrap } from "@sdxc/result";
import { createAction } from "remix/router";

import { SPRITES } from "~/app/services/art/sprites";
import routes from "~/routes/web";

export default createAction(routes.sprites, async (ctx) => {
	let response = new Response(SPRITES, {
		headers: {
			"Content-Type": "application/json",
			"Cache-Control": "no-cache",
			ETag: unwrap(await etag(SPRITES)),
		},
	});
	return await conditional(ctx.request, response);
});
```

`no-cache` keeps the copy and asks if it is still current, so new art shows on the next visit.

## Read it in the browser

`fromCollection` checks the file and returns a `Result`. The names you ask for must be there:

```typescript {% title="resources/game/load-sprites.ts" %}
import { Sprite } from "@sdxc/pixel-art/sprite";

export async function loadSprites(url: string) {
	let response = await fetch(url);
	return Sprite.fromCollection(await response.json(), { names: ["slime"] });
}
```

## Play it on a canvas

Paint each frame once on a canvas of its own. `frameAt` returns the same object every time it shows a
frame, so a `WeakMap` finds what was painted:

```typescript {% title="resources/game/play.ts" %}
import type { Bitmap } from "@sdxc/pixel-art/bitmap";
import type { Sprite } from "@sdxc/pixel-art/sprite";

const PAINTED = new WeakMap<Bitmap, OffscreenCanvas>();

function paintedFrame(bitmap: Bitmap) {
	let canvas = PAINTED.get(bitmap);
	if (canvas === undefined) {
		canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
		let { data, height, width } = bitmap.toImage();
		canvas
			.getContext("2d")
			?.putImageData(new ImageData(data, width, height), 0, 0);
		PAINTED.set(bitmap, canvas);
	}
	return canvas;
}

export function play(canvas: HTMLCanvasElement, slime: Sprite, signal: AbortSignal) {
	let context = canvas.getContext("2d");
	let slimes = [slime, slime.recolor("red"), slime.map((frame) => frame.flipX())];

	function draw(now: number) {
		if (signal.aborted || context === null) return;
		context.clearRect(0, 0, canvas.width, canvas.height);
		for (let [index, sprite] of slimes.entries()) {
			let frame = sprite.frameAt("idle", now + index * 150);
			let x = 16 + index * 24 - frame.anchor.x;
			let y = 28 - frame.anchor.y;
			context.drawImage(paintedFrame(frame), x, y);
		}
		requestAnimationFrame(draw);
	}
	requestAnimationFrame(draw);
}
```

Make recolored and mirrored sprites once, before the loop, as `slimes` does. Each call to `recolor` or
`map` makes new frames.

The frames of a sprite are read-only, so what you painted stays right. To draw on one, call `clone()`
first, or use `map`, which gives you a copy of each.

## Put every drawing in one image

A canvas for each frame is enough for a few sprites. With many, put them all in a `Sheet`, which makes
one image and says where each frame is:

```typescript {% title="resources/game/sheet.ts" %}
import type { Bitmap } from "@sdxc/pixel-art/bitmap";
import type { Sprite } from "@sdxc/pixel-art/sprite";

import { Sheet } from "@sdxc/pixel-art/sheet";

export function createPainter(sprites: Record<string, Sprite>) {
	let sheet = new Sheet(sprites);
	let { data, height, width } = sheet.toImage();
	let canvas = new OffscreenCanvas(width, height);
	canvas.getContext("2d")?.putImageData(new ImageData(data, width, height), 0, 0);

	return (
		context: CanvasRenderingContext2D,
		frame: Bitmap,
		x: number,
		y: number,
	) => {
		let { anchor, height, width, ...from } = sheet.region(frame);
		let left = x - anchor.x;
		let top = y - anchor.y;
		context.drawImage(
			canvas,
			from.x,
			from.y,
			width,
			height,
			left,
			top,
			width,
			height,
		);
	};
}
```

Call the painter with `sprite.frameAt("idle", now)`. A recolored sprite has frames of its own, so give
it to the sheet too.

## Put it on the page

A client entry loads the sprites and stops the loop when it leaves the page:

```tsx {% title="resources/components/slimes.tsx" %}
import type { Handle } from "remix/component";

import { isFailure } from "@sdxc/result";
import { clientEntry, css, ref } from "remix/component";

import { loadSprites } from "~/resources/game/load-sprites";
import { play } from "~/resources/game/play";

export const Slimes = clientEntry(
	"/resources/components/slimes.tsx#Slimes",
	function Slimes(handle: Handle<{ src: string }>) {
		async function start(canvas: HTMLCanvasElement, signal: AbortSignal) {
			let sprites = await loadSprites(handle.props.src);
			if (isFailure(sprites)) canvas.textContent = "The slimes are asleep.";
			else play(canvas, sprites.data.slime, signal);
		}

		return () => (
			<canvas
				width={80}
				height={32}
				role="img"
				aria-label="Three slimes"
				mix={[
					css({ width: "480px", imageRendering: "pixelated" }),
					ref((node: HTMLCanvasElement, signal) => {
						void start(node, signal);
					}),
				]}
			/>
		);
	},
);
```

Render it with `<Slimes src={routes.sprites.href()} />`. The canvas has the size of the art, and CSS
enlarges it with sharp edges.

## Save an animation as a GIF

[`@sdxc/gif`](/pkg/gif) writes the frames of an animation in one file, to share the slime outside the
game:

```bash
npm add @sdxc/gif
```

```typescript {% title="app/http/controllers/slime-gif.ts" %}
import { encodeAnimation } from "@sdxc/gif/encode-animation";
import { createAction } from "remix/router";

import { slimeSprite } from "~/app/services/art/sprites";
import routes from "~/routes/web";

export default createAction(routes.slimeGIF, () => {
	let slime = slimeSprite();
	let { duration, frames } = slime.animations.idle;
	let file = encodeAnimation({
		frames: frames.map((name) => ({
			image: slime.frame(name).scale(8).toImage(),
			duration,
		})),
	});
	return new Response(file.stream(), { headers: { "Content-Type": "image/gif" } });
});
```

## Where to go next

- [Accept animated GIFs](/pkg/gif/guides/uploads) — read the GIFs of other people.
- [Draw pixel art in code](/pkg/pixel-art/guides/drawing) — shapes, palettes and icons as text.
- [The pixel art JSON format](/pkg/pixel-art/guides/json-format) — every field, with a JSON
  Schema, to read or write it in another language.
- [`@sdxc/pixel-art`](/pkg/pixel-art) — tints, outlines and images made of many bitmaps.
