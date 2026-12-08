---
title: Read text, codes and faces in images
description: Find text, barcodes, faces and labels in an image with the Vision framework, run several detections in one pass, and cut the main subject out as a transparent PNG.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Media and intelligence
    order: 6
order: 4
lastUpdated: 2026-12-07
outcomes:
    - "How to read the text and the barcodes in an image, with boxes to draw over it"
    - "How to run several detections on one read of a large photo"
    - "How to cut the subject of a photo out as a transparent PNG"
---

`@sdxc/desktop/macos/vision` finds what is in a picture with the Vision framework, on the Mac: text,
barcodes and QR codes, faces, labels, and the main subject cut out. An image goes in as its bytes or
a file path, so a dropped file and a pasted image work alike. This guide builds a notes app that
turns a photo of a whiteboard into a note and reads the QR codes on a printed page.

```bash
npm add @sdxc/desktop @sdxc/result
```

The module needs nothing declared in `defineApp`. Every call takes a `signal` that stops Vision.

## Images and boxes

An `ImageSource` is a `Uint8Array` of any format macOS reads, or a file path (a leading `~` is the
home folder). An image over 8192 pixels on its long side is analyzed scaled to fit. Every detection
answers the original image's upright `width` and `height` in pixels, and every `box` as fractions of
the image with the origin at the top left, ready for CSS percentages:

```tsx {% title="resources/components/text-boxes.tsx" %}
import type { Handle } from "remix/component";
import type { TextLine } from "@sdxc/desktop/macos/vision";

import { css } from "remix/component";

export function TextBoxes(handle: Handle<{ src: string; lines: TextLine[] }>) {
	return () => (
		<div mix={css({ position: "relative" })}>
			<img src={handle.props.src} alt="" mix={css({ width: "100%" })} />
			{handle.props.lines.map((line) => (
				<span
					title={line.text}
					mix={css({
						position: "absolute",
						left: `${line.box.x * 100}%`,
						top: `${line.box.y * 100}%`,
						width: `${line.box.width * 100}%`,
						height: `${line.box.height * 100}%`,
						outline: "2px solid Highlight",
					})}
				/>
			))}
		</div>
	);
}
```

## Read text

`detectText(image, options)` answers every line of text in reading order, each with its `text`,
`confidence` and `box`. `languages` sets the BCP 47 tags to read in order of preference,
`accuracy: "fast"` trades accuracy for speed, `customWords` helps it with names and jargon, and
`languageCorrection: false` keeps codes and serial numbers as written:

```typescript {% title="app/http/controllers/notes/from-image.ts" %}
import * as vision from "@sdxc/desktop/macos/vision";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.notes.fromImage, async (ctx) => {
	let form = await ctx.request.formData();
	let file = form.get("image");
	if (!(file instanceof File))
		return new Response("Attach an image.", { status: 400 });
	let found = await vision.detectText(new Uint8Array(await file.arrayBuffer()), {
		languages: ["en-US", "es-ES"],
		customWords: ["Remix", "Vite"],
		signal: ctx.request.signal,
	});
	if (isFailure(found)) return new Response(found.error.code, { status: 422 });
	let body = found.data.lines.map((line) => line.text).join("\n");
	return Response.json({ body, lines: found.data.lines });
});
```

## Read barcodes and QR codes

`detectBarcodes(image, options)` answers every barcode with its decoded `value` (`null` for a code
that carries binary data only), its `format` such as `"qr"` or `"ean13"`, its `box`, and its four
`corners` for a tilted code:

```typescript {% title="app/services/links-in-image.ts" %}
import * as vision from "@sdxc/desktop/macos/vision";
import { isFailure } from "@sdxc/result";

export async function linksInImage(
	path: string,
	signal: AbortSignal,
): Promise<string[]> {
	let found = await vision.detectBarcodes(path, { signal });
	if (isFailure(found)) return [];
	return found.data.barcodes
		.filter((code) => code.format === "qr" && code.value?.startsWith("https://"))
		.map((code) => code.value ?? "");
}
```

## Find faces and labels

`detectFaces(image, options)` answers each face's `box` and its `roll`, `yaw` and `pitch` in radians
(`null` without an estimate); it finds faces and recognizes no one. `classify(image, options)` answers
labels such as `"dog"` or `"document"`, most confident first, at most `limit` (10) above
`minimumConfidence` (0.1):

```typescript {% title="app/services/photo-tags.ts" %}
import * as vision from "@sdxc/desktop/macos/vision";
import { isSuccess } from "@sdxc/result";

export async function photoTags(path: string, signal: AbortSignal) {
	let [labels, faces] = await Promise.all([
		vision.classify(path, { limit: 5, minimumConfidence: 0.3, signal }),
		vision.detectFaces(path, { signal }),
	]);
	return {
		tags: isSuccess(labels) ? labels.data.map((label) => label.label) : [],
		people: isSuccess(faces) ? faces.data.faces.length : 0,
	};
}
```

## Run several detections at once

`analyze(image, options)` runs several detections on one read of the image, so a large photo
decodes once. `true` turns a detection on with its defaults, and an object sets its options. The
answer has the image's size and one list for each detection you turned on, typed from the options:

```typescript {% title="app/services/scan-page.ts" %}
import * as vision from "@sdxc/desktop/macos/vision";
import { isFailure } from "@sdxc/result";

export async function scanPage(path: string, signal: AbortSignal) {
	let found = await vision.analyze(path, {
		text: { accuracy: "fast" },
		barcodes: true,
		signal,
	});
	if (isFailure(found)) return null;
	return {
		text: found.data.text.map((line) => line.text).join("\n"),
		codes: found.data.barcodes.map((code) => code.value),
	};
}
```

Turning on no detection fails with `invalid`.

## Cut out the subject

`liftSubject(image, options)` cuts out the image's main subjects the way "Copy Subject" does, and
answers `{ png, box }`, or `null` when the image has none. The PNG is cropped to the subject, and
`box` says where it sat in the original; `crop: false` keeps the image's full size:

```typescript {% title="app/http/controllers/photos/sticker.ts" %}
import * as vision from "@sdxc/desktop/macos/vision";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.photos.sticker, async (ctx) => {
	let path = String((await ctx.request.formData()).get("path") ?? "");
	let subject = await vision.liftSubject(path, { signal: ctx.request.signal });
	if (isFailure(subject)) return new Response(subject.error.code, { status: 422 });
	if (subject.data === null)
		return new Response("No subject found.", { status: 404 });
	return new Response(subject.data.png, {
		headers: { "content-type": "image/png" },
	});
});
```

## Failures

| Code      | Means for the caller                                             |
| --------- | ---------------------------------------------------------------- |
| `invalid` | The image is unreadable, or `analyze` has no detection turned on |
| `aborted` | The signal aborted before Vision finished                        |
| `failed`  | Vision reported an error of its own                              |

## Pattern: Turn a scanned receipt into a note

Read a receipt with dictionary correction off, so prices and codes stay as printed, and pick out the
lines that end in an amount.

```typescript {% title="app/services/receipt.ts" %}
import * as vision from "@sdxc/desktop/macos/vision";
import { isFailure } from "@sdxc/result";

const AMOUNT = /(\d+[.,]\d{2})\s*$/;

export async function readReceipt(image: Uint8Array, signal: AbortSignal) {
	let found = await vision.detectText(image, {
		accuracy: "accurate",
		languageCorrection: false,
		signal,
	});
	if (isFailure(found)) return null;
	let items = found.data.lines.flatMap((line) => {
		let match = AMOUNT.exec(line.text);
		if (match?.[1] === undefined) return [];
		let amount = Number(match[1].replace(",", "."));
		return [{ label: line.text.slice(0, match.index).trim(), amount }];
	});
	let total = Math.max(0, ...items.map((item) => item.amount));
	return {
		title: found.data.lines[0]?.text ?? "Receipt",
		body: items
			.map((item) => `${item.label}: ${item.amount.toFixed(2)}`)
			.join("\n"),
		total,
	};
}
```

## Pattern: Blur faces before sharing

Find the faces in a photo and answer their rectangles in pixels, ready for a canvas or an image
library to blur.

```typescript {% title="app/services/faces-to-blur.ts" %}
import * as vision from "@sdxc/desktop/macos/vision";
import { isFailure, success } from "@sdxc/result";

export async function facesToBlur(path: string, signal: AbortSignal) {
	let found = await vision.detectFaces(path, { signal });
	if (isFailure(found)) return found;
	let { width, height, faces } = found.data;
	return success(
		faces.map((face) => ({
			left: Math.round(face.box.x * width),
			top: Math.round(face.box.y * height),
			width: Math.round(face.box.width * width),
			height: Math.round(face.box.height * height),
		})),
	);
}
```

## Where to go next

Translate the text you read with [Language](/pkg/desktop/guides/macos/language), run a model of your own with
[Core ML](/pkg/desktop/guides/macos/ml), and take dropped images from [Open and save files](/pkg/desktop/guides/files).
