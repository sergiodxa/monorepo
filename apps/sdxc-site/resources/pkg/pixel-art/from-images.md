---
title: Turn an image into pixel art
description: Make a photo small, choose its colors, redraw it as a pixel art bitmap with your own palette or its own, and answer it as a PNG with sharp pixels.
section:
    title: Pixel art
    order: 1
order: 4
lastUpdated: 2026-12-31
outcomes:
    - "How to choose the colors of a photo, or use a palette of your own"
    - "When to mix two colors in a pattern, and when not to"
    - "How to answer the result as a PNG"
---

Pixel art has few pixels and few colors. To turn a photo into it, you reduce both.
[`@sdxc/image`](/pkg/image) makes the photo small and picks its colors, and
[`@sdxc/pixel-art`](/pkg/pixel-art) redraws it as a `Bitmap` you can edit like any other.

## Install the packages

```bash
npm add @sdxc/http @sdxc/image @sdxc/jpeg @sdxc/pixel-art @sdxc/png @sdxc/result @sdxc/webp remix
```

## Redraw it with its own colors

`quantize` leaves the sixteen colors that suit the photo best. `Bitmap.from` without palettes keeps
them all, and its `colors` is the list of them. The second call redraws the photo with that list:

```typescript {% title="app/services/art/pixelate.ts" %}
import type { DecodedImage, ImageError } from "@sdxc/image";
import type { PixelArtError } from "@sdxc/pixel-art";
import type { Result } from "@sdxc/result";

import { resize } from "@sdxc/image/resize";
import { orient, quantize } from "@sdxc/image/transform";
import { Bitmap } from "@sdxc/pixel-art";
import { isFailure } from "@sdxc/result";

export async function pixelate(
	photo: DecodedImage,
	{ colors = 16, width = 96 } = {},
): Promise<Result<Bitmap, ImageError | PixelArtError>> {
	let small = await resize(orient(photo), { width }).image();
	if (isFailure(small)) return small;

	let reduced = await quantize(small.data, { colors, dither: false }).image();
	if (isFailure(reduced)) return reduced;
	let palette = Bitmap.from(reduced.data);
	if (isFailure(palette)) return palette;

	return Bitmap.from(small.data, {
		palettes: { default: palette.data.colors },
		dither: true,
	});
}
```

`orient` turns a phone photo the way it was taken. Each color is named by its hex, such as `"#86b43c"`,
since nobody chose names for them.

## Choose how it looks

- `width` decides the most. 32 suits an icon, 64 to 128 a portrait, and past 200 it looks like a photo
  with few colors.
- `dither: true` mixes two colors in a pattern where the photo has one between them. It suits skies and
  skin. Without it, each area is one flat color, which suits logos and drawings.

## Use a palette of your own

With your own colors, skip `quantize`. Give them names, and TypeScript knows them afterwards:

```typescript {% title="app/services/art/handheld.ts" %}
import type { Image } from "@sdxc/image";

import { Bitmap } from "@sdxc/pixel-art";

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

export function handheld(small: Image) {
	return Bitmap.from(small, { palettes: PALETTES, dither: true });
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

import { pixelate } from "~/app/services/art/pixelate";
import routes from "~/routes/web";

const PHOTOS = new Images([jpeg, png, webp]);
const MAX_PIXELS = 16_000_000;

export default createAction(routes.pixelate, async (ctx) => {
	let upload = ctx.formData.get("photo");
	if (!(upload instanceof File)) return unprocessableEntity("Choose a photo.");

	let art = await pixelate(PHOTOS.decode(upload, { maxPixels: MAX_PIXELS }));
	if (isFailure(art)) return unprocessableEntity(art.error.message);

	return new Response(png.encode(art.data.scale(8).toImage()).stream(), {
		headers: { "Content-Type": "image/png" },
	});
});
```

A file that is no photo, or one over `maxPixels`, comes back as a failure with a message.

## Test it

A picture of two flat colors should come out with exactly those:

```typescript {% title="app/services/art/pixelate.test.ts" %}
import { decoded } from "@sdxc/image";
import { unwrap } from "@sdxc/result";
import { expect, test } from "vitest";

import { pixelate } from "~/app/services/art/pixelate";

test("a flag keeps its two colors", async () => {
	let data = new Uint8ClampedArray(200 * 100 * 4);
	for (let at = 0; at < data.length; at += 4)
		data.set(
			at < data.length / 2 ? [200, 30, 40, 255] : [250, 250, 250, 255],
			at,
		);

	let art = unwrap(
		await pixelate(decoded({ width: 200, height: 100, data }), { width: 20 }),
	);

	expect([art.width, art.height]).toEqual([20, 10]);
	expect(art.get(3, 1)).toBe("#c81e28");
	expect(art.get(3, 8)).toBe("#fafafa");
});
```

## Where to go next

- [Draw pixel art in code](/pkg/pixel-art/guides/drawing) — change the result, or start from nothing.
- [Accept PNG avatars and draw placeholders](/docs/building-remix-apps/png-avatars) — check and store
  what people upload.
- [`@sdxc/image`](/pkg/image) — crop, sharpen or add contrast before you reduce a photo.
