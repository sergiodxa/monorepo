# @sdxc/profanity

Find and mask swear words and slurs in text people write, in English and Spanish.

## Installation

```sh
npm add @sdxc/profanity
```

## Usage

### Mask swear words

```typescript
import { createProfanityFilter } from "@sdxc/profanity";
import { ENGLISH } from "@sdxc/profanity/en";

let filter = createProfanityFilter({ lists: [ENGLISH] });

filter.mask("Oh. Shit."); // "Oh. S***."
filter.mask("Greetings from Scunthorpe"); // "Greetings from Scunthorpe"
```

### Find what a text contains

```typescript
filter.find("Oh, sh1t"); // [{ kind: "swear", text: "sh1t", index: 4 }]
```

### Read several languages

```typescript
import { ENGLISH } from "@sdxc/profanity/en";
import { SPANISH } from "@sdxc/profanity/es";

let filter = createProfanityFilter({ lists: [ENGLISH, SPANISH] });
```

## Performance

A thousand reader comments, one in ten with a swear word, against the packages people install for the same job:

- **Check**: whether each comment holds a listed word.
- **Mask**: each comment with its listed words hidden.

Every library looks for the same words, the single words of `ENGLISH`, and the comments hold only spellings they all answer the same way. They do different amounts of work beyond that: this package and obscenity also see through disguises (`sh1t`, `fuuuck`), while the others find a word only as it is listed, and leo-profanity misses one followed by `!` or `?`.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.5.0 and Node 26.15.1 on 2026-12-23, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.5.0            | @sdxc/profanity | obscenity 0.4.6 | bad-words 4.1.5 | @2toad/profanity 3.3.0 | leo-profanity 1.9.0 |
| -------------------- | --------------: | --------------: | --------------: | ---------------------: | ------------------: |
| check 1,000 comments |     0.22 (0.24) |       8.3 (8.6) |       8.0 (8.3) |            0.27 (0.31) |         0.72 (0.96) |
| mask 1,000 comments  |     0.24 (0.25) |       9.2 (9.9) |   352.4 (377.5) |            0.33 (0.53) |           2.3 (2.6) |

| Node 26.15.1         | @sdxc/profanity | obscenity 0.4.6 | bad-words 4.1.5 | @2toad/profanity 3.3.0 | leo-profanity 1.9.0 |
| -------------------- | --------------: | --------------: | --------------: | ---------------------: | ------------------: |
| check 1,000 comments |     0.31 (0.37) |     12.7 (12.9) |     13.5 (15.1) |            0.23 (0.27) |          0.95 (1.0) |
| mask 1,000 comments  |     0.32 (0.37) |     13.8 (15.6) |   603.7 (608.8) |            0.29 (0.34) |           2.6 (3.0) |

<!-- bench:end -->

## API

### `createProfanityFilter(options: ProfanityFilter.Options): ProfanityFilter`

Compiles the lists into a filter; build it once and reuse it.

- `lists`: the `WordList`s to look for.
- `except` (`[]`): words of those lists to allow.

Words match whole, in any case, with or without accents. Digits and signs typed for letters (`sh1t`, `$hit`), stretched letters (`fuuuck`), letters set apart (`f.u.c.k`) and invisible characters inside a word still match.

### `filter.mask(text: string): string`

Reduces every listed word to its first character and asterisks. The result is as long as the text.

### `filter.find(text: string): ProfanityFilter.Match[]`

Every listed word in reading order: its `kind` (`"swear"` or `"abuse"`), the `text` as written and its `index`. A word on both kinds of list is reported as `"abuse"`.

### `ENGLISH` and `SPANISH`

The lists at `@sdxc/profanity/en` and `@sdxc/profanity/es`. They leave out mild words and words with an everyday meaning, so add the ones your site needs.

### Types

- `WordList`: `{ swears?, abuse? }`, arrays of words or phrases in their plain spelling. `abuse` holds slurs and phrases telling someone to hurt themselves.
- `ProfanityFilter.Options`, `ProfanityFilter.Match` and `ProfanityFilter.Kind`.

## Pattern: Publish Swearing Masked, Hold Abuse For Review

A swear word is often plain enthusiasm; a slur is worth a person's look.

```typescript
import { createProfanityFilter } from "@sdxc/profanity";
import { ENGLISH } from "@sdxc/profanity/en";

const FILTER = createProfanityFilter({ lists: [ENGLISH] });

function statusOf(comment: string): "published" | "pending" {
	let abusive = FILTER.find(comment).some((match) => match.kind === "abuse");
	return abusive ? "pending" : "published";
}
```

## Pattern: Store The Original, Mask On Display

Masking when the page renders keeps what the person wrote, so they can edit it, a moderator can read it, and a change to the lists reaches old comments too.

```tsx
import { createProfanityFilter } from "@sdxc/profanity";
import { ENGLISH } from "@sdxc/profanity/en";

const FILTER = createProfanityFilter({ lists: [ENGLISH] });

function commentHtml(comment: { body: string }) {
	return <p>{FILTER.mask(comment.body)}</p>;
}
```

## Pattern: Refuse A Username

```typescript
import { createProfanityFilter } from "@sdxc/profanity";
import { ENGLISH } from "@sdxc/profanity/en";

const FILTER = createProfanityFilter({ lists: [ENGLISH] });

function isAcceptable(username: string): boolean {
	return FILTER.find(username.replace(/[_-]+/g, " ")).length === 0;
}
```

## Pattern: Add Words And Allow Others

```typescript
import { createProfanityFilter } from "@sdxc/profanity";
import { ENGLISH } from "@sdxc/profanity/en";

let filter = createProfanityFilter({
	lists: [ENGLISH, { swears: ["damn", "frak"] }],
	except: ["dick"], // a character's name
});
```

## Pattern: Add A Signal To A Spam Score

[`@sdxc/spam`](https://www.npmjs.com/package/@sdxc/spam) adds up the signals of its checks, so abuse can count toward the verdict.

```typescript
import { createProfanityFilter } from "@sdxc/profanity";
import { ENGLISH } from "@sdxc/profanity/en";
import { createSpamFilter, DEFAULT_RULES } from "@sdxc/spam";

const FILTER = createProfanityFilter({ lists: [ENGLISH] });

let filter = createSpamFilter({
	checks: [
		...DEFAULT_RULES,
		{
			name: "abuse",
			stage: "local",
			check: ({ content }) =>
				FILTER.find(content)
					.filter((match) => match.kind === "abuse")
					.map((match) => ({ check: "abuse.word", score: 5, detail: match.text })),
		},
	],
});
```

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published,
written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one
release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no
compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/profanity": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every
later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
