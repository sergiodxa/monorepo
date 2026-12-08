---
title: Generate text with the on-device model
description: Ask Apple's on-device language model for text, JSON that matches a schema, a streamed answer or a conversation, with prompts that never leave the Mac.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Media and intelligence
    order: 6
order: 1
lastUpdated: 2026-12-07
outcomes:
    - "How to check that the Mac can run the model before you offer an AI feature"
    - "How to get plain text, typed JSON and a streamed answer from one prompt"
    - "How to keep a conversation going with a session that lives as long as its signal"
---

`@sdxc/desktop/macos/ai` gives a Mac app Apple's on-device language model through the Foundation
Models framework. Prompts run on the Mac, so a note never leaves it. This guide builds the AI
features of a notes app: a title and tags for a note, a streamed summary, and a chat that edits a
draft.

```bash
npm add @sdxc/desktop @sdxc/result
```

The module needs nothing declared in `defineApp`. It needs macOS 26 and Apple Intelligence turned on,
and every call fails with a reason when either is missing.

## Check that the model can answer

`available()` answers `true` when the model can answer now, without sending it a prompt. Otherwise
it fails with the reason, so a page can hide the feature or explain how to turn it on:

```typescript {% title="app/services/ai-status.ts" %}
import * as ai from "@sdxc/desktop/macos/ai";
import { isSuccess } from "@sdxc/result";

export type AIStatus = "ready" | "off" | "downloading" | "unsupported";

export async function aiStatus(): Promise<AIStatus> {
	let ready = await ai.available();
	if (isSuccess(ready)) return "ready";
	if (ready.error.code === "unavailable") return "off";
	if (ready.error.code === "not-ready") return "downloading";
	return "unsupported";
}
```

## Generate text

`generate(prompt, options)` answers the model's text. `instructions` tells the model who it is,
`temperature` runs from 0 (most predictable) to 2, and `maxTokens` cuts the answer off. Pass the
request's signal, so a closed page stops the model:

```typescript {% title="app/http/controllers/notes/title.ts" %}
import * as ai from "@sdxc/desktop/macos/ai";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.notes.title, async (ctx) => {
	let body = String((await ctx.request.formData()).get("body") ?? "");
	let title = await ai.generate(`Write a title for this note:\n${body}`, {
		instructions: "You write titles of five words at most, with no quotes.",
		temperature: 0.3,
		maxTokens: 20,
		signal: ctx.request.signal,
	});
	if (isFailure(title)) return new Response(title.error.code, { status: 503 });
	return new Response(title.data);
});
```

## Generate JSON that matches a schema

`generateObject(prompt, schema, options)` constrains the answer to a JSON Schema and answers the
parsed value. A `description` on each property guides the model, and the type parameter types the
result:

```typescript {% title="app/services/tag-note.ts" %}
import type { JSONSchema } from "@sdxc/desktop/macos/ai";

import * as ai from "@sdxc/desktop/macos/ai";
import { isFailure } from "@sdxc/result";

interface NoteTags {
	title: string;
	tags: string[];
	mood: "neutral" | "happy" | "worried";
}

const NOTE_TAGS: JSONSchema = {
	type: "object",
	properties: {
		title: { type: "string", description: "Five words at most" },
		tags: { type: "array", items: { type: "string" }, maxItems: 3 },
		mood: { type: "string", enum: ["neutral", "happy", "worried"] },
	},
	required: ["title", "tags", "mood"],
};

export async function tagNote(
	body: string,
	signal: AbortSignal,
): Promise<NoteTags | null> {
	let tagged = await ai.generateObject<NoteTags>(
		`Tag this note:\n${body}`,
		NOTE_TAGS,
		{
			signal,
		},
	);
	return isFailure(tagged) ? null : tagged.data;
}
```

The schema covers `object` with `properties` and `required`, `array` with `items`, `minItems` and
`maxItems`, `string` with an optional `enum`, `number`, `integer` and `boolean`. A schema the model
cannot follow fails with `invalid`.

## Stream the answer

`stream(prompt, options)` answers a `ReadableStream<string>` of text pieces. Encode it and return it
as the response body, and the page shows the answer as it is written. Aborting the signal or
cancelling the stream stops the model:

```typescript {% title="app/http/controllers/notes/summary.ts" %}
import * as ai from "@sdxc/desktop/macos/ai";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.notes.summary, async (ctx) => {
	let body = String((await ctx.request.formData()).get("body") ?? "");
	let summary = await ai.stream(`Summarize this note in two sentences:\n${body}`, {
		instructions: "You summarize notes plainly.",
		signal: ctx.request.signal,
	});
	if (isFailure(summary)) return new Response(summary.error.code, { status: 503 });
	return new Response(summary.data.pipeThrough(new TextEncoderStream()), {
		headers: { "content-type": "text/plain; charset=utf-8" },
	});
});
```

A failure in the middle of the answer errors the stream with a `NativeError`, so the reader sees
the connection end early.

## Keep a conversation

`createSession({ instructions, signal })` answers a `Session` whose `generate`, `generateObject` and
`stream` see the earlier turns. The session lives until its `signal` aborts, which also stops any
answer still running. One prompt answers at a time. `prewarm()` loads the model ahead of the first
prompt, so call it when the person focuses the prompt field:

```typescript {% title="app/services/draft-editor.ts" %}
import type { Session } from "@sdxc/desktop/macos/ai";

import * as ai from "@sdxc/desktop/macos/ai";
import { isFailure } from "@sdxc/result";

export async function openEditor(signal: AbortSignal): Promise<Session | null> {
	let session = await ai.createSession({
		instructions: "You edit notes. Answer with the edited text only.",
		signal,
	});
	if (isFailure(session)) return null;
	await session.data.prewarm();
	return session.data;
}

export async function edit(session: Session, request: string, signal: AbortSignal) {
	let edited = await session.generate(request, { signal });
	return isFailure(edited) ? null : edited.data;
}
```

A signal passed to one turn stops only that turn; the session's own signal ends the whole
conversation.

## Failures

| Code          | Means for the caller                                                           |
| ------------- | ------------------------------------------------------------------------------ |
| `unsupported` | macOS is older than 26, or the Mac cannot run Apple Intelligence: hide it      |
| `unavailable` | Apple Intelligence is turned off in System Settings: tell the person where     |
| `not-ready`   | The model is still downloading: try again later                                |
| `refused`     | The guardrails declined the prompt or the answer                               |
| `too-long`    | The prompt and the turns so far exceed the context window: start a new session |
| `busy`        | The model is answering too many prompts: retry shortly                         |
| `invalid`     | A schema the model cannot follow, or a wrong argument                          |
| `not-found`   | The session ended before the prompt reached it                                 |
| `aborted`     | The signal aborted before the answer finished                                  |

## Pattern: Chat that remembers the page

Keep one session per open page, keyed by a page id, and forget it when the page closes. Each
message streams back, and the model sees every earlier turn.

```typescript {% title="app/services/note-chat.ts" %}
import type { Session } from "@sdxc/desktop/macos/ai";
import type { Result } from "@sdxc/result";

import * as ai from "@sdxc/desktop/macos/ai";
import { isFailure, success } from "@sdxc/result";

const CHATS = new Map<string, { session: Session; end: AbortController }>();

async function chatFor(
	pageId: string,
	note: string,
): Promise<Result<Session, Error>> {
	let open = CHATS.get(pageId);
	if (open !== undefined) return success(open.session);
	let end = new AbortController();
	let created = await ai.createSession({
		instructions: `You answer questions about this note:\n${note}`,
		signal: end.signal,
	});
	if (isFailure(created)) return created;
	CHATS.set(pageId, { session: created.data, end });
	return success(created.data);
}

export async function ask(
	pageId: string,
	note: string,
	question: string,
	signal: AbortSignal,
) {
	let session = await chatFor(pageId, note);
	if (isFailure(session))
		return new Response(session.error.message, { status: 503 });
	let answer = await session.data.stream(question, { signal });
	if (isFailure(answer)) return new Response(answer.error.message, { status: 503 });
	return new Response(answer.data.pipeThrough(new TextEncoderStream()), {
		headers: { "content-type": "text/plain; charset=utf-8" },
	});
}

export function closeChat(pageId: string) {
	CHATS.get(pageId)?.end.abort();
	CHATS.delete(pageId);
}
```

## Pattern: Fill a form from free text

Turn a pasted sentence into the fields of a reminder form, and fall back to the raw text when the
model cannot help.

```typescript {% title="app/http/controllers/reminders/parse.ts" %}
import * as ai from "@sdxc/desktop/macos/ai";
import { isSuccess } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

interface Reminder {
	title: string;
	when: string;
	priority: "low" | "normal" | "high";
}

export default createAction(routes.reminders.parse, async (ctx) => {
	let text = String((await ctx.request.formData()).get("text") ?? "");
	let parsed = await ai.generateObject<Reminder>(
		`Today is ${new Date().toDateString()}. Read this reminder:\n${text}`,
		{
			type: "object",
			properties: {
				title: {
					type: "string",
					description: "What to do, as a short phrase",
				},
				when: { type: "string", description: "The date as YYYY-MM-DD" },
				priority: { type: "string", enum: ["low", "normal", "high"] },
			},
			required: ["title", "when", "priority"],
		},
		{ temperature: 0, signal: ctx.request.signal },
	);
	let reminder: Reminder = isSuccess(parsed)
		? parsed.data
		: { title: text, when: "", priority: "normal" };
	return Response.json(reminder);
});
```

## Where to go next

Read text out of images with [Vision](/pkg/desktop/guides/macos/vision), and detect or translate languages
with [Language](/pkg/desktop/guides/macos/language). [Call macOS from your app](/pkg/desktop/guides/talk-to-macos)
covers `Result` and signals.
