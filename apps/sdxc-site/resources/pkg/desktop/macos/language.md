---
title: Detect, analyze and translate text
description: Read the user's preferred languages, detect a text's language, split it into words and paragraphs, find names and sentiment, compare texts by meaning and translate them, all on the Mac.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Media and intelligence
    order: 6
order: 2
lastUpdated: 2026-12-07
outcomes:
    - "How to pick the app's language from the user's preferences and detect the language of a text"
    - "How to break a text into words, paragraphs and names, and score its sentiment"
    - "How to search by meaning with embeddings and translate text without a window"
---

`@sdxc/desktop/macos/language` gives a Mac app the NaturalLanguage and Translation frameworks: the
languages the user prefers, which language a text is in, its words and names, its sentiment,
sentence embeddings, and translation between languages the user installed. Everything runs on the
Mac. This guide builds the language features of a notes app: the interface in the user's language,
tags from the names a note mentions, search by meaning, and a translated copy of a note.

```bash
npm add @sdxc/desktop @sdxc/result
```

The module needs nothing declared in `defineApp`. Translation needs macOS 26 and the languages
downloaded in System Settings.

## Use the user's languages

`preferredLanguages()` answers the languages the user prefers, most preferred first, as BCP 47 tags
such as `"es-419"`. The app's own language from System Settings › Language & Region › Applications
leads the list, so pass it to your translator and it binds the first language the app supports:

```typescript {% title="app/initializers/i18n.ts" %}
import * as language from "@sdxc/desktop/macos/language";
import { isSuccess } from "@sdxc/result";

const SUPPORTED = ["en", "es"];

export async function appLanguage(): Promise<string> {
	let preferred = await language.preferredLanguages();
	let tags = isSuccess(preferred) ? preferred.data : [];
	for (let tag of tags) {
		let base = tag.split("-")[0] ?? tag;
		if (SUPPORTED.includes(base)) return base;
	}
	return "en";
}
```

When the user changes their languages in System Settings, a `language` event carries the new list:

```typescript {% title="app/initializers/language-watch.ts" %}
import { on } from "@sdxc/desktop/macos";

import { reloadMessages } from "~/app/services/messages";

on("language", ({ languages }) => {
	void reloadMessages(languages);
});
```

## Detect a language

`detect(text, options)` answers the languages a text may be in, most likely first, each with a
`confidence` from 0 to 1. It answers at most `limit` guesses (5 by default) and `[]` for a text with
no language, such as digits. `languages` limits the answer, and `hints` raises the odds of a
language for a short text:

```typescript {% title="app/services/note-language.ts" %}
import * as language from "@sdxc/desktop/macos/language";
import { isFailure } from "@sdxc/result";

export async function noteLanguage(body: string): Promise<string | null> {
	let guesses = await language.detect(body, {
		limit: 1,
		hints: { en: 0.6, es: 0.4 },
	});
	if (isFailure(guesses)) return null;
	let [best] = guesses.data;
	return best !== undefined && best.confidence > 0.5 ? best.language : null;
}
```

## Words, paragraphs and names

Every piece these calls answer is a `Span` with `text`, `start` and `end` as UTF-16 offsets, so
`body.slice(start, end)` returns it and a page can highlight it in place.

`words(text, { language })` answers every word without spaces and punctuation, each with its
`lemma` (the dictionary form, `null` for a word the lexicon lacks) and `partOfSpeech`. The lemma
groups `ran` and `running` under `run`, which makes a search index forgiving:

```typescript {% title="app/services/search-index.ts" %}
import * as language from "@sdxc/desktop/macos/language";
import { isFailure } from "@sdxc/result";

const INDEXED = new Set(["noun", "verb", "adjective"]);

export async function indexTerms(body: string): Promise<string[]> {
	let words = await language.words(body);
	if (isFailure(words)) return [];
	let terms = words.data
		.filter((word) => INDEXED.has(word.partOfSpeech))
		.map((word) => (word.lemma ?? word.text).toLowerCase());
	return [...new Set(terms)];
}
```

`paragraphs(text)` splits at any line or paragraph separator. `entities(text)` answers the people,
places and organizations a text names, each with its `type`, a full name joined into one entity.
`sentiment(text)` answers how positive the text reads, from -1 to 1:

```typescript {% title="app/services/note-insights.ts" %}
import * as language from "@sdxc/desktop/macos/language";
import { isSuccess } from "@sdxc/result";

export async function noteInsights(body: string) {
	let [paragraphs, entities, sentiment] = await Promise.all([
		language.paragraphs(body),
		language.entities(body),
		language.sentiment(body),
	]);
	return {
		paragraphs: isSuccess(paragraphs) ? paragraphs.data.length : 0,
		people: isSuccess(entities)
			? entities.data
					.filter((entity) => entity.type === "person")
					.map((entity) => entity.text)
			: [],
		tone: isSuccess(sentiment) ? sentiment.data : 0,
	};
}
```

## Compare texts by meaning

`embedding(text, { language, signal })` answers a sentence embedding as a `Float32Array`; pass an
array of texts and it answers one vector per text from one model, ready to store beside each
record. `similarity(text, others, options)` answers the cosine similarity of `text` to each of
`others`, from -1 to 1, in order:

```typescript {% title="app/services/related-notes.ts" %}
import * as language from "@sdxc/desktop/macos/language";
import { isFailure } from "@sdxc/result";

export async function relatedTitles(
	note: { title: string },
	others: { id: string; title: string }[],
	signal: AbortSignal,
) {
	let scores = await language.similarity(
		note.title,
		others.map((other) => other.title),
		{ language: "en", signal },
	);
	if (isFailure(scores)) return [];
	return others
		.map((other, index) => ({ ...other, score: scores.data[index] ?? 0 }))
		.filter((other) => other.score > 0.6)
		.sort((a, b) => b.score - a.score);
}
```

Both fail with `invalid` when the language cannot be detected and `language` is unset, and with
`unsupported` when macOS has no embedding for that language. Pass `language` when you know it, so
short texts compare in the same model.

## Translate text

`createTranslator({ from, to })` describes a language pair once. It reaches no native code, so it
fits at module scope. Leave out `from` and each call detects the source from its text.
`translationLanguages()` answers every language translation supports.

`availability(sample)` answers whether the pair translates on this Mac: `available` works now,
`downloadable` needs the languages downloaded in System Settings › General › Language & Region ›
Translation Languages, and `unavailable` never works. Without `from`, pass a `sample` so it knows the
source:

```typescript {% title="app/http/controllers/notes/translate.ts" %}
import * as language from "@sdxc/desktop/macos/language";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

const TO_ENGLISH = language.createTranslator({ to: "en" });

export default createAction(routes.notes.translate, async (ctx) => {
	let body = String((await ctx.request.formData()).get("body") ?? "");
	let availability = await TO_ENGLISH.availability(body);
	if (isFailure(availability))
		return new Response(availability.error.code, { status: 400 });
	if (availability.data !== "available") {
		return new Response(`Download the languages first (${availability.data}).`, {
			status: 409,
		});
	}
	let english = await TO_ENGLISH.translate(body, { signal: ctx.request.signal });
	if (isFailure(english)) return new Response(english.error.code, { status: 503 });
	return Response.json(english.data);
});
```

A translation answers `{ text, from, to }`, with `from` detected when the translator has none. Pass
an array of texts to translate them in one session, in order; without `from`, they all share one
source language.

## Failures

| Code            | Means for the caller                                                         |
| --------------- | ---------------------------------------------------------------------------- |
| `invalid`       | The language cannot be detected and none was given, or an argument is wrong  |
| `unsupported`   | No embedding for the language, or translation needs macOS 26 or this pair    |
| `not-installed` | The pair translates once the user downloads its languages in System Settings |
| `failed`        | The text has no embedding, or the translation failed                         |
| `aborted`       | The signal aborted before the embedding or translation finished              |

## Pattern: Search notes by meaning

Store each note's embedding when it is saved, then rank notes by cosine similarity to the query's
embedding, so "groceries" finds a note titled "Buy milk".

```typescript {% title="app/services/semantic-search.ts" %}
import * as language from "@sdxc/desktop/macos/language";
import { isFailure } from "@sdxc/result";

interface IndexedNote {
	id: string;
	title: string;
	vector: Float32Array;
}

function cosine(a: Float32Array, b: Float32Array): number {
	let dot = 0;
	let normA = 0;
	let normB = 0;
	for (let index = 0; index < a.length; index++) {
		let x = a[index] ?? 0;
		let y = b[index] ?? 0;
		dot += x * y;
		normA += x * x;
		normB += y * y;
	}
	return dot / (Math.sqrt(normA) * Math.sqrt(normB) || 1);
}

export async function indexNotes(
	notes: { id: string; title: string; body: string }[],
) {
	let vectors = await language.embedding(
		notes.map((note) => `${note.title}\n${note.body}`),
		{ language: "en" },
	);
	if (isFailure(vectors)) return [];
	return notes.map((note, index) => ({
		id: note.id,
		title: note.title,
		vector: vectors.data[index] ?? new Float32Array(),
	}));
}

export async function search(
	query: string,
	index: IndexedNote[],
	signal: AbortSignal,
) {
	let vector = await language.embedding(query, { language: "en", signal });
	if (isFailure(vector)) return [];
	return index
		.map((note) => ({
			id: note.id,
			title: note.title,
			score: cosine(vector.data, note.vector),
		}))
		.sort((a, b) => b.score - a.score)
		.slice(0, 10);
}
```

## Pattern: Translate a note only when it needs it

Detect the note's language first, and translate it into the user's language only when the two
differ and the pair is installed.

```typescript {% title="app/services/read-in-my-language.ts" %}
import * as language from "@sdxc/desktop/macos/language";
import { isFailure } from "@sdxc/result";

export async function readInMyLanguage(
	body: string,
	signal: AbortSignal,
): Promise<string> {
	let preferred = await language.preferredLanguages();
	if (isFailure(preferred)) return body;
	let mine = preferred.data[0]?.split("-")[0] ?? "en";
	let guesses = await language.detect(body, { limit: 1 });
	let source = isFailure(guesses) ? undefined : guesses.data[0]?.language;
	if (source === undefined || source.split("-")[0] === mine) return body;
	let translator = language.createTranslator({ from: source, to: mine });
	let availability = await translator.availability();
	if (isFailure(availability) || availability.data !== "available") return body;
	let translated = await translator.translate(body, { signal });
	return isFailure(translated) ? body : translated.data.text;
}
```

## Where to go next

Generate text with the [on-device model](/pkg/desktop/guides/macos/ai), and read text out of images with
[Vision](/pkg/desktop/guides/macos/vision) before you analyze it. [Call macOS from your app](/pkg/desktop/guides/talk-to-macos)
covers `Result`, events and signals.
