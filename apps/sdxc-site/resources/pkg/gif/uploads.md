---
title: Accept animated GIFs
description: Check an uploaded GIF before decoding it, limit how many frames it can hold, store a smaller copy, and show a still image to people who turned animations off.
section:
    title: GIF
    order: 1
order: 1
lastUpdated: 2026-12-31
outcomes:
    - "How to refuse a GIF with too many pixels or frames"
    - "How to make an animation smaller without changing its speed"
    - "How to show a still image to people who avoid motion"
---

A small GIF can hold thousands of frames, and each takes the memory of a whole image once decoded.
This guide accepts one with [`@sdxc/gif`](/pkg/gif), stores a smaller copy, and keeps its first frame
as a still image.

## Install the packages

```bash
npm add @sdxc/file-storage-r2 @sdxc/gif @sdxc/http @sdxc/image @sdxc/png @sdxc/result \
    @sdxc/uuid remix
```

## Check it before decoding

`probe` reads the size from the start of the file. `maxPixels` then counts every frame together, so a
file with too many fails before it fills the memory:

```typescript {% title="app/services/stickers/read-sticker.ts" %}
import type { GIF } from "@sdxc/gif";
import type { ImageError } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { decodeAnimation } from "@sdxc/gif/decode-animation";
import { probe } from "@sdxc/gif/probe";
import { failure, isFailure } from "@sdxc/result";

const MAX_BYTES = 2 * 1024 * 1024;
const MAX_SIDE = 1024;
const MAX_PIXELS = 12_000_000;

export async function readSticker(
	file: File,
): Promise<Result<GIF.Animation, ImageError | RangeError>> {
	if (file.size > MAX_BYTES)
		return failure(new RangeError("The file is over 2 MB."));

	let bytes = new Uint8Array(await file.arrayBuffer());
	let info = probe(bytes);
	if (isFailure(info)) return info;
	if (Math.max(info.data.width, info.data.height) > MAX_SIDE)
		return failure(new RangeError(`The image is over ${MAX_SIDE} pixels.`));

	return await decodeAnimation(bytes, { maxPixels: MAX_PIXELS });
}
```

12 million pixels are 120 frames of 320×312, and take 48 MB. A Worker has 128 MB for everything.

## Make it smaller

Every decoded frame is a whole image, so `resize` works on each alone. The durations stay the same,
and so does the speed:

```typescript {% title="app/services/stickers/shrink.ts" %}
import type { GIF } from "@sdxc/gif";
import type { ImageError } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { encodeAnimation } from "@sdxc/gif/encode-animation";
import { resize } from "@sdxc/image/resize";
import { isFailure } from "@sdxc/result";

const WIDTH = 240;

export async function shrink({
	frames,
	plays,
	width,
}: GIF.Animation): Promise<Result<Uint8Array<ArrayBuffer>, ImageError>> {
	let smaller: GIF.Frame[] = [];
	for (let { duration, image } of frames) {
		if (width <= WIDTH) {
			smaller.push({ image, duration });
			continue;
		}
		let resized = await resize(image, { width: WIDTH }).image();
		if (isFailure(resized)) return resized;
		smaller.push({ image: resized.data, duration });
	}
	return await encodeAnimation({ frames: smaller, plays }, { colors: 128 }).bytes();
}
```

Fewer `colors` make a smaller file. `dither: false` does too, but shows bands in a gradient. Try both
on the kind of images your users send.

## Store it with a still image

The first frame, as a PNG, is the version that does not move:

```typescript {% title="app/http/controllers/stickers/create.ts" %}
import { redirect } from "@sdxc/http/response";
import { unprocessableEntity } from "@sdxc/http/response/html";
import { encode } from "@sdxc/png/encode";
import { isFailure } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v7";
import { createAction } from "remix/router";

import { stickers } from "~/app/models/stickers";
import { readSticker } from "~/app/services/stickers/read-sticker";
import { shrink } from "~/app/services/stickers/shrink";
import routes from "~/routes/web";

export default createAction(routes.stickers.create, async (ctx) => {
	let upload = ctx.formData.get("sticker");
	if (!(upload instanceof File))
		return unprocessableEntity("Choose a GIF to upload.");

	let animation = await readSticker(upload);
	if (isFailure(animation)) return unprocessableEntity(animation.error.message);

	let moving = await shrink(animation.data);
	if (isFailure(moving)) return unprocessableEntity(moving.error.message);
	let still = await encode(animation.data.frames[0]!.image).bytes();
	if (isFailure(still)) return unprocessableEntity(still.error.message);

	let id = generateUUID();
	await Promise.all([
		stickers().set(
			`${id}.gif`,
			new File([moving.data], "sticker.gif", { type: "image/gif" }),
		),
		stickers().set(
			`${id}.png`,
			new File([still.data], "sticker.png", { type: "image/png" }),
		),
	]);
	return redirect(routes.stickers.show.href({ id }), {
		status: redirect.Status.SeeOther,
	});
});
```

`stickers()` opens a bucket with [`@sdxc/file-storage-r2`](/pkg/file-storage-r2), as `avatars()` does in
[Accept PNG avatars and draw placeholders](/docs/building-remix-apps/png-avatars). For larger files, do
this work in a [background job](/docs/data-and-background-work/jobs-and-cron), so nobody waits for it.

## Respect reduced motion

Some people turn animations off in their system because motion makes them ill. A `<picture>` gives them
the still image, and their browser never downloads the GIF:

```tsx {% title="resources/components/sticker.tsx" %}
import type { Handle } from "remix/component";

import routes from "~/routes/web";

export function Sticker(handle: Handle<{ id: string; label: string }>) {
	return () => {
		let { id, label } = handle.props;
		return (
			<picture>
				<source
					media="(prefers-reduced-motion: reduce)"
					srcSet={routes.stickers.still.href({ id })}
				/>
				<img
					src={routes.stickers.moving.href({ id })}
					alt={label}
					width={240}
				/>
			</picture>
		);
	};
}
```

## Test it

Write the GIF in the test, so it says what it holds:

```typescript {% title="app/services/stickers/shrink.test.ts" %}
import { decodeAnimation } from "@sdxc/gif/decode-animation";
import { unwrap } from "@sdxc/result";
import { expect, test } from "vitest";

import { shrink } from "~/app/services/stickers/shrink";

function flat(red: number) {
	let data = new Uint8ClampedArray(480 * 200 * 4).fill(255);
	for (let at = 0; at < data.length; at += 4) data[at] = red;
	return { width: 480, height: 200, data };
}

test("a wide animation gets smaller and keeps its speed", async () => {
	let frames = [
		{ image: flat(0), duration: 80 },
		{ image: flat(200), duration: 300 },
	];
	let bytes = unwrap(
		await shrink({ width: 480, height: 200, frames, plays: Infinity }),
	);

	let result = unwrap(await decodeAnimation(bytes));
	expect(result).toMatchObject({ width: 240, height: 100 });
	expect(result.frames.map(({ duration }) => duration)).toEqual([80, 300]);
});
```

## Where to go next

- [Send game sprites as JSON](/pkg/pixel-art/guides/game-sprites#save-an-animation-as-a-gif) — make a
  GIF from drawings of your own.
- [Accept PNG avatars and draw placeholders](/docs/building-remix-apps/png-avatars) — the same checks
  for still images, and the route that serves them.
- [`@sdxc/gif`](/pkg/gif) — every option, and how to play an animation on a canvas.
