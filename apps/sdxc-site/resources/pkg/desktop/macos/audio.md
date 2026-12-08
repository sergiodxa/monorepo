---
title: Record from the microphone
description: Record the microphone to an M4A or WAV file, pause and resume into the same file, show a level meter while it runs, and stop it from code or with a time limit.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Media and intelligence
    order: 6
order: 37
lastUpdated: 2026-12-07
outcomes:
    - "How to declare the microphone and start, pause, resume and stop a recording"
    - "How to follow a recording's level and end through audio events"
    - "How to limit a recording's length and discard it with a signal"
---

The `audio` module records the microphone to an M4A or WAV file, with level readings while it runs
as `audio` events. `audio.record()` answers the running recording, whose `pause()`, `resume()` and
`stop()` control it, and `speech.transcribe()` turns the file into text. This guide adds voice
memos to a notes app.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Declare the microphone

Recording needs `permissions.microphone` in the config, with the reason macOS shows when it asks.
The first recording asks the user; a refusal fails every later one with `denied`:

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

## Start a recording

`audio.record()` starts recording and answers the recording: its `id`, the `path` it writes to,
its `duration` so far in seconds, and its `state`. Without a `path` it writes a new file in the
app's caches folder. `format` is `m4a` (the default) or `wav`:

```typescript {% title="app/http/controllers/memo-start.ts" %}
import * as audio from "@sdxc/desktop/macos/audio";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.memoStart, async () => {
	let recording = await audio.record({ maxDuration: "5 minutes", levels: true });
	if (isFailure(recording)) {
		let status = recording.error.code === "denied" ? 403 : 500;
		return new Response(recording.error.message, { status });
	}
	return Response.json({ id: recording.data.id, path: recording.data.path });
});
```

The recording outlives the request that started it, so this route passes no signal. A `path` with
`overwrite: true` replaces a file already there; without it, a taken path fails with
`exists`. `maxDuration` takes a duration such as `"2 minutes"` or milliseconds, and ends the
recording on its own with a `finished` event.

## Pause, resume and stop

The answer's `pause()` pauses into the same file and `resume()` continues it; each answers the
recording in its new state, and calling either twice answers it unchanged. `stop()` ends the
recording and answers its final `path` and `duration`, pauses left out:

```typescript {% title="app/services/memos.ts" %}
import type { ActiveRecording } from "@sdxc/desktop/macos/audio";

import { isFailure } from "@sdxc/result";

const MEMO: { active: ActiveRecording | null } = { active: null };

export function track(recording: ActiveRecording) {
	MEMO.active = recording;
}

export async function togglePause() {
	let active = MEMO.active;
	if (active === null) return null;
	let current =
		active.state === "paused" ? await active.resume() : await active.pause();
	if (isFailure(current)) return null;
	MEMO.active = { ...active, ...current.data };
	return current.data.state;
}

export async function finish() {
	let active = MEMO.active;
	if (active === null) return null;
	MEMO.active = null;
	let ended = await active.stop();
	if (isFailure(ended)) return null;
	return { path: ended.data.path, seconds: ended.data.duration };
}
```

Once a recording ended another way, through `maxDuration`, its signal or a failure, `pause()`,
`resume()` and `stop()` fail with `not-found`. `audio.recordings()` answers the recordings
running now, each with its length so far.

## Follow levels and endings

Every change arrives as an `audio` event through `on()` from `@sdxc/desktop/macos`: a `level` from
0 (silence) to 1 four times a second while `levels` is on, `paused` and `recording` when it pauses
and resumes, and the end of every recording as `finished`, `aborted` or `failed` with its `error`.
Forward them to the page for a meter:

```typescript {% title="app/services/memo-events.ts" %}
import type { AudioEvent } from "@sdxc/desktop/macos/audio";

import { on } from "@sdxc/desktop/macos";

export function memoEvents(id: string): ReadableStream<string> {
	let stop = () => {};
	return new ReadableStream<string>({
		start(controller) {
			stop = on("audio", (event: AudioEvent) => {
				if (event.id !== id) return;
				controller.enqueue(`data: ${JSON.stringify(event)}\n\n`);
				if (
					event.state === "finished" ||
					event.state === "aborted" ||
					event.state === "failed"
				) {
					stop();
					controller.close();
				}
			});
		},
		cancel() {
			stop();
		},
	});
}
```

Serve the stream as `text/event-stream`, and the page reads it with `EventSource`; see
[Live updates](/pkg/desktop/guides/live-updates).

## Discard with a signal

Aborting the `signal` given to `record()` ends the recording and deletes its file, with an
`aborted` event. A signal that already aborted fails with `aborted` before the microphone turns
on. Pass the request's signal when the recording should last only as long as the request, such as
a hold-to-talk button that streams its response.

## Failures

| Code         | What it means for you                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------- |
| `undeclared` | The config does not declare `permissions.microphone`. Add it with a reason.                               |
| `denied`     | The user refused the microphone. Point them to System Settings › Privacy & Security › Microphone.         |
| `exists`     | A file is already at `path`. Pass `overwrite: true` or pick another path.                                 |
| `not-found`  | `pause()`, `resume()` or `stop()` on a recording that already ended.                                      |
| `aborted`    | The `signal` aborted before recording started.                                                            |
| `failed`     | The recorder could not start or write, such as no input device. A running one ends with a `failed` event. |

## Pattern: A voice memo that becomes a note

Start a recording on one post and stop it on the next, then transcribe the file into a note and
delete the audio.

```typescript {% title="app/http/controllers/memo.ts" %}
import type { ActiveRecording } from "@sdxc/desktop/macos/audio";

import * as audio from "@sdxc/desktop/macos/audio";
import * as files from "@sdxc/desktop/macos/files";
import * as speech from "@sdxc/desktop/macos/speech";
import { isFailure } from "@sdxc/result";
import { createRedirectResponse } from "remix/response/redirect";
import { createController } from "remix/router";

import routes from "~/routes/web";

const RECORDINGS = new Map<string, ActiveRecording>();

export default createController(routes.memo, {
	actions: {
		async start() {
			let recording = await audio.record({ maxDuration: "2 minutes" });
			if (isFailure(recording))
				return new Response(recording.error.message, { status: 500 });
			RECORDINGS.set(recording.data.id, recording.data);
			return Response.json({ id: recording.data.id });
		},
		async stop(ctx) {
			let form = await ctx.request.formData();
			let recording = RECORDINGS.get(String(form.get("id")));
			if (recording === undefined) return new Response(null, { status: 404 });
			RECORDINGS.delete(recording.id);
			let ended = await recording.stop();
			if (isFailure(ended))
				return new Response(ended.error.message, { status: 409 });
			let transcript = await speech.transcribe(ended.data.path, {
				signal: ctx.request.signal,
			});
			await files.file(ended.data.path).delete();
			if (isFailure(transcript))
				return new Response(transcript.error.message, { status: 422 });
			await ctx.notes.add(transcript.data.text);
			return createRedirectResponse(routes.home.index.href(), 303);
		},
	},
});
```

## Pattern: Stop recording after silence

Watch the level events and stop once the input stays quiet for three seconds, so a dictation ends
when the speaker does.

```typescript {% title="app/services/dictation.ts" %}
import { on } from "@sdxc/desktop/macos";
import * as audio from "@sdxc/desktop/macos/audio";
import { isFailure, success } from "@sdxc/result";

const SILENCE_LEVEL = 0.05;
const SILENCE_SECONDS = 3;

export async function dictate(signal: AbortSignal) {
	let started = await audio.record({
		levels: true,
		maxDuration: "1 minute",
		signal,
	});
	if (isFailure(started)) return started;
	let recording = started.data;
	let quietSince: number | null = null;
	let done = new Promise<void>((resolve) => {
		let stop = on("audio", (event) => {
			if (event.id !== recording.id) return;
			if (event.state === "paused" || event.state === "recording") return;
			if (event.state === "level") {
				if (event.level >= SILENCE_LEVEL) {
					quietSince = null;
					return;
				}
				quietSince ??= event.duration;
				if (event.duration - quietSince < SILENCE_SECONDS) return;
			}
			stop();
			resolve();
		});
	});
	await done;
	let ended = await recording.stop();
	if (isFailure(ended) && ended.error.code !== "not-found") return ended;
	return success(recording.path);
}
```

## Where to go next

Turn a recording into text with `speech.transcribe()` in
[Maps, AI and vision](/pkg/desktop/guides/maps-ai-and-vision), ask for permissions in
[Permissions and personal data](/pkg/desktop/guides/permissions-and-personal-data), or keep
recordings with [Files](/pkg/desktop/guides/macos/files).
