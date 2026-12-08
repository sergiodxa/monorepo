---
title: Read aloud, transcribe and dictate
description: Read text aloud with the system voices and follow each word, transcribe audio files, and take dictation from the microphone.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Media and intelligence
    order: 6
order: 5
lastUpdated: 2026-12-07
outcomes:
    - "How to read text aloud with a chosen voice, pause it, and highlight each word"
    - "How to transcribe an audio file into text with word timings"
    - "How to take live dictation from the microphone into a field"
---

`@sdxc/desktop/macos/speech` reads text aloud with the system voices, transcribes audio files, and
dictates from the microphone. Each `say()` settles once its text was spoken, so a route can await a
whole reading. This guide builds a notes app that reads a note aloud, turns a voice memo into a
note, and fills the editor by dictation.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Declare the permissions

Reading aloud needs nothing declared. `transcribe()` needs `permissions.speechRecognition`, and
`listen()` needs it and `permissions.microphone`. macOS asks the user the first time:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	permissions: {
		microphone: "Dictate notes.",
		speechRecognition: "Turn your voice into notes.",
	},
});
```

## Read text aloud

`say(text, options)` speaks after any reading already waiting, and settles once the text was spoken
through. `voice` takes an id from `voices()`, `language` picks the system's voice for a BCP 47 tag,
`rate` is the speed relative to normal, `pitch` runs from 0.5 to 2 and `volume` from 0 to 1. Aborting
the signal cuts the reading off, or drops it from the queue:

```typescript {% title="app/http/controllers/notes/read.ts" %}
import * as speech from "@sdxc/desktop/macos/speech";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.notes.read, async (ctx) => {
	let body = String((await ctx.request.formData()).get("body") ?? "");
	let read = await speech.say(body, { rate: 1.1, signal: ctx.request.signal });
	if (isFailure(read)) return new Response(read.error.code, { status: 500 });
	return new Response(null, { status: 204 });
});
```

`pause()` stops at the end of the word being spoken, `resume()` continues there, and `speaking()`
answers whether a reading is under way, paused or not.

## Pick a voice

`voices()` answers every installed voice with its `id`, `name`, `language`, `quality` (`default`,
`enhanced` or `premium`, the last two larger downloads that sound more natural) and whether it is the
`default` one:

```typescript {% title="app/services/best-voice.ts" %}
import * as speech from "@sdxc/desktop/macos/speech";
import { isFailure } from "@sdxc/result";

const QUALITY = { premium: 2, enhanced: 1, default: 0 };

export async function bestVoice(language: string): Promise<string | undefined> {
	let voices = await speech.voices();
	if (isFailure(voices)) return undefined;
	let matching = voices.data
		.filter((voice) => voice.language.startsWith(language))
		.sort((a, b) => QUALITY[b.quality] - QUALITY[a.quality]);
	return matching[0]?.id;
}
```

A voice id that is not installed fails `say()` with `not-found`.

## Follow along word by word

While a reading runs, a `speech` event reaches the server bundle with its progress: `start` with
the text, `word` with the `start` and `length` of the word being spoken (UTF-16 offsets, as `slice`
takes them), `pause`, `resume`, and `end` or `abort`. Keep the latest word where a route can answer
it, and the page highlights along:

```typescript {% title="app/services/reading-progress.ts" %}
import { on } from "@sdxc/desktop/macos";

const PROGRESS = { text: "", start: 0, length: 0, reading: false };

on("speech", (event) => {
	if (event.type === "start")
		Object.assign(PROGRESS, { text: event.text, start: 0, length: 0 });
	if (event.type === "word")
		Object.assign(PROGRESS, { start: event.start, length: event.length });
	PROGRESS.reading = event.type !== "end" && event.type !== "abort";
});

export function readingProgress() {
	let { text, start, length, reading } = PROGRESS;
	return {
		reading,
		before: text.slice(0, start),
		word: text.slice(start, start + length),
		after: text.slice(start + length),
	};
}
```

## Transcribe an audio file

`transcribe(path, options)` answers the words in an audio file: the whole `text`, `segments` with
each word's `start`, `duration` and `confidence`, the `language` it heard, and `onDevice`.
`language` sets the BCP 47 tag to listen for (the user's locale otherwise), and `preferOnDevice:
false` sends the audio to Apple's servers:

```typescript {% title="app/services/voice-memo.ts" %}
import * as speech from "@sdxc/desktop/macos/speech";
import { isFailure } from "@sdxc/result";

export async function memoToNote(path: string, signal: AbortSignal) {
	let transcript = await speech.transcribe(path, { language: "en-US", signal });
	if (isFailure(transcript)) return null;
	let { text, segments, onDevice } = transcript.data;
	let minutes = Math.ceil((segments.at(-1)?.start ?? 0) / 60);
	return {
		title: text.split(/[.!?]/)[0] ?? "Voice memo",
		body: text,
		minutes,
		onDevice,
	};
}
```

A recording's `stop()` from `@sdxc/desktop/macos/audio` answers a path this call takes.

## Dictate from the microphone

`listen(options)` answers an async iterable of transcripts. Each value holds the whole transcript so
far, revised as the user speaks, and `final` marks the last one. It ends when the signal aborts, the
loop breaks or a final transcript arrives, and any of them closes the microphone:

```typescript {% title="app/services/dictate.ts" %}
import * as speech from "@sdxc/desktop/macos/speech";
import { isFailure } from "@sdxc/result";

export async function dictate(onText: (text: string) => void, signal: AbortSignal) {
	let dictation = await speech.listen({ signal });
	if (isFailure(dictation)) return dictation.error.code;
	let last = "";
	for await (let heard of dictation.data) {
		last = heard.text;
		onText(heard.text);
	}
	return last;
}
```

## Failures

| Code          | Means for the caller                                                            |
| ------------- | ------------------------------------------------------------------------------- |
| `undeclared`  | The config lacks `speechRecognition` or `microphone`: add the reason            |
| `denied`      | The user refused speech recognition or the microphone: point to System Settings |
| `unsupported` | Recognition is unavailable for the language on this Mac                         |
| `not-found`   | The voice id is not installed, or the audio file is missing                     |
| `invalid`     | An argument the module cannot use                                               |
| `aborted`     | The signal aborted the reading, transcription or dictation                      |

## Pattern: A read-aloud button that toggles

One button starts reading a note, pauses it, and resumes it, by asking `speaking()` and keeping the
reading's controller between requests.

```typescript {% title="app/http/controllers/notes/read-toggle.ts" %}
import * as speech from "@sdxc/desktop/macos/speech";
import { isSuccess } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

const READING: { controller?: AbortController; paused: boolean } = { paused: false };

export default createAction(routes.notes.readToggle, async (ctx) => {
	let form = await ctx.request.formData();
	if (form.get("stop") === "1") {
		READING.controller?.abort();
		return new Response(null, { status: 204 });
	}
	let speaking = await speech.speaking();
	if (isSuccess(speaking) && speaking.data) {
		READING.paused = !READING.paused;
		await (READING.paused ? speech.pause() : speech.resume());
		return Response.json({ paused: READING.paused });
	}
	let controller = new AbortController();
	READING.controller = controller;
	READING.paused = false;
	void speech.say(String(form.get("body") ?? ""), { signal: controller.signal });
	return Response.json({ paused: false });
});
```

## Pattern: Captions with timestamps

Group a transcript's word segments into caption lines of a few seconds each, ready for a WebVTT
file beside the recording.

```typescript {% title="app/services/captions.ts" %}
import * as speech from "@sdxc/desktop/macos/speech";
import { isFailure, success } from "@sdxc/result";

function timestamp(seconds: number): string {
	let date = new Date(seconds * 1000);
	return date.toISOString().slice(11, 23);
}

export async function captions(path: string, signal: AbortSignal) {
	let transcript = await speech.transcribe(path, { signal });
	if (isFailure(transcript)) return transcript;
	let cues: string[] = [];
	let words: string[] = [];
	let cueStart = 0;
	for (let segment of transcript.data.segments) {
		if (words.length === 0) cueStart = segment.start;
		words.push(segment.text);
		let end = segment.start + segment.duration;
		if (end - cueStart > 3) {
			cues.push(
				`${timestamp(cueStart)} --> ${timestamp(end)}\n${words.join(" ")}`,
			);
			words = [];
		}
	}
	let last = transcript.data.segments.at(-1);
	if (words.length > 0 && last !== undefined) {
		cues.push(
			`${timestamp(cueStart)} --> ${timestamp(last.start + last.duration)}\n${words.join(" ")}`,
		);
	}
	return success(`WEBVTT\n\n${cues.join("\n\n")}\n`);
}
```

## Where to go next

Show a reading in Control Center with [Now Playing](/pkg/desktop/guides/macos/now-playing), and ask for the
microphone ahead of time with [Permissions and personal data](/pkg/desktop/guides/permissions-and-personal-data).
