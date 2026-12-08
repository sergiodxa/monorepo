---
title: Maps, on-device AI and machine vision
description: Search places, draw map pictures and show live maps with MapKit, summarize and structure text with Apple's on-device model, read text and codes from images, detect and translate languages, read PDFs, transcribe voice memos and run Core ML models.
section:
    title: Desktop apps
    order: 4.8
order: 17
lastUpdated: 2026-12-07
outcomes:
    - "How to search places, geocode addresses and draw a map with markers as a PNG"
    - "How to generate and stream text with the on-device model, and check that the Mac can run it"
    - "How to read text from images and PDFs, translate it, and transcribe a recording"
---

A notes app can show where a note was written, summarize a long note, turn a photo of a whiteboard
into text, translate a note, and transcribe a voice memo, all on the Mac. `maps`, `vision`,
`language`, `pdf` and `ml` need nothing declared. `ai` and translation need macOS 26 and answer
`unsupported` on older Macs, so check first and offer the feature only where it works.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Find places and draw a map

`maps.search()` answers places matching a name, an address or a kind of place, near a point when
you pass one. `geocode()` and `reverseGeocode()` turn an address into coordinates and back, and
`directions()` answers the routes, best first, each with its distance, duration, steps and path:

```typescript {% title="app/services/places.ts" %}
import * as maps from "@sdxc/desktop/macos/maps";
import { isFailure } from "@sdxc/result";

export async function cafesNear(
	latitude: number,
	longitude: number,
): Promise<string[]> {
	let found = await maps.search("coffee", {
		near: { latitude, longitude },
		radius: 800,
		limit: 5,
	});
	if (isFailure(found)) return [];
	return found.data.map((place) => `${place.name}, ${place.address}`);
}
```

`maps.snapshot()` draws a map as a base64 PNG, with markers, in the light or dark appearance. Put it
in an `<img>` or save it with `files.write`:

```typescript {% title="app/services/note-map.ts" %}
import * as maps from "@sdxc/desktop/macos/maps";
import { isSuccess } from "@sdxc/result";

export async function noteMap(note: {
	title: string;
	latitude: number;
	longitude: number;
}) {
	let png = await maps.snapshot({
		center: note,
		radius: 400,
		width: 320,
		height: 200,
		markers: [{ ...note, title: note.title, color: "blue" }],
	});
	return isSuccess(png) ? `data:image/png;base64,${png.data}` : null;
}
```

For a map people can pan, zoom and tap, `maps.attach()` lays a live Apple map over an element
from a page island. It needs no token, follows the element as the page scrolls and resizes, and goes
away when the signal aborts, so pass the one `ref()` hands you:

```tsx {% title="resources/components/places-map.tsx" %}
import type { EntryComponent } from "remix/component";

import * as maps from "@sdxc/desktop/macos/maps";
import { clientEntry, css, on, ref } from "remix/component";

export type PlacesMapProps = {
	places: { name: string; latitude: number; longitude: number }[];
};

export const PlacesMap: EntryComponent<PlacesMapProps> = clientEntry(
	"~/resources/components/places-map#PlacesMap",
	function PlacesMap(handle) {
		let selected = "";

		let attach = ref((node, signal) => {
			let markers = handle.props.places.map((place, index) => ({
				...place,
				id: String(index),
				title: place.name,
			}));
			void maps.attach(node, { markers, signal });
		});

		return () => (
			<div>
				<div
					mix={[
						attach,
						css({ height: "280px" }),
						on("map:select", (event) => {
							selected =
								handle.props.places[Number(event.id)]?.name ?? "";
							void handle.update();
						}),
					]}
				/>
				<p>{selected}</p>
			</div>
		);
	},
);
```

Without a `center`, the map frames every marker and route; a `Route` from `directions()` goes in
`routes` as it is. The `map:region` event reports the area shown after the person pans or zooms.
The map draws above the page, so it hides while a dialog or popover covers its element; keep it in a
pane that stays in place rather than under content that slides over it.

`maps.open({ latitude, longitude, name })` or `maps.open({ query })` shows a place in the Maps app.
Search fails with `offline` without a network and `throttled` when Apple limits the app's requests.
For the Mac's own position, use `location.current()`.

## Generate text on the Mac

`ai.available()` answers `true` when Apple's on-device model can answer, and otherwise fails with
the reason: `unsupported` on an older macOS or a Mac that cannot run Apple Intelligence,
`unavailable` while Apple Intelligence is turned off, and `not-ready` while the model downloads.
`generate()` answers a prompt, and `generateObject()` answers JSON that matches a schema:

```typescript {% title="app/services/summarize.ts" %}
import * as ai from "@sdxc/desktop/macos/ai";
import { isFailure } from "@sdxc/result";

export async function tagNote(
	body: string,
): Promise<{ title: string; tags: string[] } | null> {
	let ready = await ai.available();
	if (isFailure(ready)) return null;
	let tagged = await ai.generateObject<{ title: string; tags: string[] }>(
		`Title and tag this note:\n${body}`,
		{
			type: "object",
			properties: {
				title: { type: "string", description: "Five words at most" },
				tags: { type: "array", items: { type: "string" }, maxItems: 3 },
			},
			required: ["title", "tags"],
		},
	);
	return isFailure(tagged) ? null : tagged.data;
}
```

`ai.stream()` answers a `ReadableStream` of text pieces, so a route can send the answer as it is
written. Every call takes a `signal`: pass the request's, and the model stops when the page goes
away. Cancelling the stream stops it too:

```typescript {% title="app/http/controllers/summary.ts" %}
import * as ai from "@sdxc/desktop/macos/ai";
import { isFailure } from "@sdxc/result";

export async function summaryResponse(
	body: string,
	signal: AbortSignal,
): Promise<Response> {
	let summary = await ai.stream(`Summarize this note in two sentences:\n${body}`, {
		instructions: "You summarize notes plainly.",
		signal,
	});
	if (isFailure(summary)) return new Response(summary.error.code, { status: 503 });
	return new Response(summary.data.pipeThrough(new TextEncoderStream()), {
		headers: { "content-type": "text/plain; charset=utf-8" },
	});
}
```

`createSession({ instructions, signal })` answers a session whose `generate()`, `generateObject()`
and `stream()` see the earlier turns. It lasts until `signal` aborts, which also stops whatever it
is answering. Call the session's `prewarm()` when the person is about to ask, such as when they focus
the prompt field, so the first answer starts sooner:

```typescript {% title="app/services/chat.ts" %}
import * as ai from "@sdxc/desktop/macos/ai";
import { isFailure } from "@sdxc/result";

export async function shorten(
	paragraph: string,
	signal: AbortSignal,
): Promise<string | null> {
	let chat = await ai.createSession({ instructions: "You edit notes.", signal });
	if (isFailure(chat)) return null;
	let shorter = await chat.data.generate(`Shorten this paragraph:\n${paragraph}`);
	return isFailure(shorter) ? null : shorter.data;
}
```

A refused prompt fails with `refused`, one past the context window with `too-long`, one sent while
the model answers too many prompts with `busy`, and one whose `signal` aborted with `aborted`. A
session prompt fails with `not-found` once the session has ended.

## Read images, PDFs and recordings

`vision.detectText()` reads every line of text in an image, given as a `Uint8Array` or a file
path, with boxes as fractions of the image beside its `width` and `height` in pixels.
`detectBarcodes()`, `detectFaces()`, `classify()` and `liftSubject()` (the subject's PNG bytes and
where it sits, or `null`) take the same input, and `analyze(image, { text: true, barcodes: true })`
runs several of them on one read of the image. Every call takes a `signal`. `pdf.open()` answers a
document whose `text()` reads it page by page and whose `render()` draws a page as PNG bytes:

```typescript {% title="app/services/import-image.ts" %}
import * as language from "@sdxc/desktop/macos/language";
import * as vision from "@sdxc/desktop/macos/vision";
import { isFailure, isSuccess } from "@sdxc/result";

const TO_ENGLISH = language.createTranslator({ to: "en" });

export async function noteFromImage(path: string): Promise<string | null> {
	let found = await vision.detectText(path);
	if (isFailure(found) || found.data.lines.length === 0) return null;
	let text = found.data.lines.map((line) => line.text).join("\n");
	let detected = await language.detect(text);
	let [best] = isSuccess(detected) ? detected.data : [];
	if (best !== undefined && best.language !== "en") {
		let english = await TO_ENGLISH.translate(text);
		if (isSuccess(english)) return english.data.text;
	}
	return text;
}
```

`language.detect()` answers the likely languages, most likely first. A translator from
`language.createTranslator({ from, to })` translates without a window, for languages the user has
downloaded; without `from`, it detects the source from each text. A pair still to download fails
with `not-installed`, so check its `availability()` first, which answers `downloadable` for one,
and point the user to System Settings › General › Language & Region › Translation Languages.
`words()`, `entities()`, `sentiment()`, `embedding()` and `similarity()` cover the rest of what
NaturalLanguage offers, and the [Language guide](/pkg/desktop/guides/macos/language) walks through each.

To record a voice memo and turn it into text, declare both reasons in the config:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	permissions: {
		microphone: "Record voice memos.",
		speechRecognition: "Turn voice memos into notes.",
	},
});
```

`audio.record()` answers the running recording, its `stop()` answers the file and its length,
and `speech.transcribe(path, { signal })` answers the words, recognized on the Mac whenever it
has the language's model. Pass the request's signal, so a user who leaves the page stops the
transcription too:

```typescript {% title="app/services/voice-memo.ts" %}
import type { ActiveRecording } from "@sdxc/desktop/macos/audio";

import * as speech from "@sdxc/desktop/macos/speech";
import { isFailure } from "@sdxc/result";

export async function finishMemo(
	memo: ActiveRecording,
	signal: AbortSignal,
): Promise<string | null> {
	let recording = await memo.stop();
	if (isFailure(recording)) return null;
	let transcript = await speech.transcribe(recording.data.path, { signal });
	return isFailure(transcript) ? null : transcript.data.text;
}
```

`pause()` and `resume()` hold and continue the same file, `maxDuration: "2 minutes"` ends it on
its own, and aborting the `signal` passed to `record()` discards it. Pass `levels: true` to
`record()` for an `audio` event with the input level four times a second, enough for a meter.

For a model of your own, `ml.load(path)` loads a Core ML model, compiling an `.mlmodel` or
`.mlpackage` once per launch, and its `predict(inputs)` runs it; a relative path names a file in
the app's `--public` folder. A multi-array output arrives as `{ shape, data: Float32Array }`, and
`await using` closes the model when the scope ends:

```typescript {% title="app/services/classify-note.ts" %}
import * as ml from "@sdxc/desktop/macos/ml";
import { isFailure } from "@sdxc/result";

export async function classifyNote(text: string): Promise<string | null> {
	let loaded = await ml.load("models/NoteClassifier.mlmodelc");
	if (isFailure(loaded)) return null;
	await using model = loaded.data;
	let prediction = await model.predict<{ label: string }>({ text });
	return isFailure(prediction) ? null : prediction.data.label;
}
```

## Test the calls

`stubNative` answers these modules like any other, and `sendEvent` delivers the `ai` events a stream
reads:

```typescript {% title="app/services/import-image.test.ts" %}
import { stubNative } from "@sdxc/desktop/test";
import { expect, test } from "vitest";

import { noteFromImage } from "~/app/services/import-image";

test("text in another language is translated", async () => {
	let native = stubNative({
		"vision.detectText": {
			value: {
				width: 800,
				height: 600,
				lines: [
					{
						text: "Comprar leche",
						confidence: 1,
						box: { x: 0, y: 0, width: 1, height: 1 },
					},
				],
			},
		},
		"language.detect": { value: [{ language: "es", confidence: 0.98 }] },
		"language.translate": {
			value: [{ text: "Buy milk", from: "es", to: "en" }],
		},
	});

	expect(await noteFromImage("/tmp/whiteboard.png")).toBe("Buy milk");
	native.restore();
});
```

## Where to go next

- [Permissions and personal data](/pkg/desktop/guides/permissions-and-personal-data) — the microphone
  and speech recognition reasons, and the `location` module for the Mac's position.
- [Open and save files](/pkg/desktop/guides/files) — dropped images and the files these modules read.
- [Call macOS from your app](/pkg/desktop/guides/talk-to-macos) — `Result`, error codes and events.
