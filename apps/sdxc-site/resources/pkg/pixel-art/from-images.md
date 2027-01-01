---
title: Turn an image into pixel art
description: Make a photo small, choose its colors, redraw it as a pixel art bitmap with your own palette or its own, and answer it as a PNG with sharp pixels.
section:
    title: Pixel art
    order: 1
order: 4
lastUpdated: 2027-01-01
outcomes:
    - "How to choose the colors of a photo, or use a palette of your own"
    - "When to mix two colors in a pattern, and when not to"
    - "How to answer the result as a PNG"
---

Pixel art has few pixels and few colors. `pixelate`, from [`@sdxc/pixel-art`](/pkg/pixel-art), reduces
both in a photo, and answers a `Bitmap` you can edit like any other.

## Install the packages

```bash
npm add @sdxc/http @sdxc/image @sdxc/jpeg @sdxc/pixel-art @sdxc/png @sdxc/result @sdxc/webp remix
```

## Redraw it with its own colors

`pixelate` makes the photo small, chooses the colors that suit it best and redraws it with them:

```typescript {% title="app/services/art/portrait.ts" %}
import type { DecodedImage } from "@sdxc/image";

import { pixelate } from "@sdxc/pixel-art/pixelate";

export function portrait(photo: DecodedImage) {
	return pixelate(photo, { width: 96, colors: 16, dither: true });
}
```

A phone photo comes out the way it was taken. Each color is named by its hex, such as `"#86b43c"`, since
nobody chose names for them.

## Choose how it looks

- `width` decides the most. 32 suits an icon, 64 to 128 a portrait, and past 200 it looks like a photo
  with few colors.
- `dither: true` mixes two colors in a pattern where the photo has one between them. It suits skies and
  skin. Without it, each area is one flat color, which suits logos and drawings.

## Use a palette of your own

Pass `palettes` instead of `colors`. Give your colors names, and TypeScript knows them afterwards:

```typescript {% title="app/services/art/handheld.ts" %}
import type { DecodedImage } from "@sdxc/image";

import { pixelate } from "@sdxc/pixel-art/pixelate";

const PALETTES = {
	default: {
		darkest: "#0f380f",
		dark: "#306230",
		light: "#8bac0f",
		lightest: "#9bbc0f",
	},
	night: {
		darkest: "#0b1026",
		dark: "#2b3a67",
		light: "#6f86c9",
		lightest: "#dfe6ff",
	},
};

export function handheld(photo: DecodedImage) {
	return pixelate(photo, { width: 96, palettes: PALETTES, dither: true });
}
```

The result takes every method of a bitmap. `recolor("night")` changes its palette, `outline("darkest")`
draws an edge around it, and `set(4, 7, "light")` fixes one pixel.

Each pixel takes the nearest color, so a palette of greens is best with a photo that has contrast.

## Answer it as a PNG

`Images` reads the format from the content of the file. `scale` makes each pixel a square, so it stays
sharp wherever it is opened:

```typescript {% title="app/http/controllers/pixelate.ts" %}
import { unprocessableEntity } from "@sdxc/http/response/html";
import { Images } from "@sdxc/image";
import { jpeg } from "@sdxc/jpeg";
import { png } from "@sdxc/png";
import { isFailure } from "@sdxc/result";
import { webp } from "@sdxc/webp";
import { createAction } from "remix/router";

import { portrait } from "~/app/services/art/portrait";
import routes from "~/routes/web";

const PHOTOS = new Images([jpeg, png, webp]);
const MAX_PIXELS = 16_000_000;

export default createAction(routes.pixelate, async (ctx) => {
	let upload = ctx.formData.get("photo");
	if (!(upload instanceof File)) return unprocessableEntity("Choose a photo.");

	let art = await portrait(PHOTOS.decode(upload, { maxPixels: MAX_PIXELS }));
	if (isFailure(art)) return unprocessableEntity(art.error.message);

	return new Response(png.encode(art.data.scale(8).toImage()).stream(), {
		headers: { "Content-Type": "image/png" },
	});
});
```

A file that is no photo, or one over `maxPixels`, comes back as a failure with a message.

## Try it from the terminal

`import` turns a photo into the JSON of a bitmap, and `render` draws it, so you can compare sizes and
colors before you write any code:

```bash
sdxc pkg pixel-art import photo.jpg -o photo.json --width 64 --colors 16 --dither
sdxc pkg pixel-art render photo.json -o photo.png --scale 8
```

## Test it

A picture of black and white should come out with the two ends of the palette:

```typescript {% title="app/services/art/handheld.test.ts" %}
import { decoded } from "@sdxc/image";
import { unwrap } from "@sdxc/result";
import { expect, test } from "vitest";

import { handheld } from "~/app/services/art/handheld";

test("black and white take the ends of the palette", async () => {
	let data = new Uint8ClampedArray(192 * 96 * 4).fill(255);
	for (let at = 0; at < data.length / 2; at += 4) data.fill(0, at, at + 3);

	let art = unwrap(await handheld(decoded({ width: 192, height: 96, data })));

	expect([art.width, art.height]).toEqual([96, 48]);
	expect(art.get(3, 1)).toBe("darkest");
	expect(art.get(3, 46)).toBe("lightest");
});
```

## Where to go next

- [Draw pixel art in code](/pkg/pixel-art/guides/drawing) — change the result, or start from nothing.
- [Accept PNG avatars and draw placeholders](/docs/building-remix-apps/png-avatars) — check and store
  what people upload.
- [`@sdxc/image`](/pkg/image) — crop, sharpen or add contrast before you reduce a photo.
