/**
 * Everything Hesper Vane keeps on her site, as typed records: the serials with their parts
 * and chapters, short fiction, essays, the reading room's shelves and reviews, commonplace
 * notes and workshop projects. Long text lives in `content/` as Markdown, named by `body`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Where a serial stands: still coming out, finished, or set down for a while. */
export type StoryStatus = "ongoing" | "complete" | "hiatus";

/** Which drawn cover a book wears; each is its own small piece of typographic design. */
export type CoverDesign = "weir" | "meridian" | "moths" | "bell" | "lighthouse";

/** One chapter, placed by where it sits in the story rather than when it went out. */
export interface Chapter {
	slug: string;
	/** How the contents list numbers it: "Chapter One", "Interlude". */
	label: string;
	title: string;
	/** When it was published, as `YYYY-MM-DD`; independent of where it sits in the story. */
	published: string;
	/** The Markdown file under `content/` that holds its text, without the extension. */
	body: string;
	/** A note on why it sits where it does when that differs from when it went out. */
	placement?: string;
}

/** One part (or volume) of a serial, its chapters in the order they are read. */
export interface Part {
	label: string;
	title: string;
	chapters: Chapter[];
}

/** A serial in the library, its parts listed in reading order. */
export interface Story {
	slug: string;
	title: string;
	/** A line under the title, like a jacket's strap. */
	strap: string;
	cover: CoverDesign;
	status: StoryStatus;
	/** A sentence on the status, in the author's voice. */
	statusNote: string;
	genres: string[];
	/** The opening paragraphs of the synopsis. */
	synopsis: string[];
	/** Who it suits and what to expect, like a content note on an indie press listing. */
	notes: string;
	parts: Part[];
	/** The next chapter, announced but not out yet. */
	forthcoming?: { label: string; title: string; expected: string };
}

/** A piece of short fiction, read on one page. */
export interface ShortStory {
	slug: string;
	title: string;
	cover: CoverDesign;
	/** Where it first appeared, if it appeared anywhere before this site. */
	firstAppeared?: string;
	published: string;
	genres: string[];
	blurb: string;
	body: string;
}

/** An essay in the study. */
export interface Essay {
	slug: string;
	title: string;
	dek: string;
	published: string;
	topics: string[];
	body: string;
}

/** A book on one of the shelves; every author and title is invented. */
export interface Book {
	slug: string;
	title: string;
	author: string;
	year: number;
	pages: number;
	/** The spine's cloth, as an `oklch()` colour. */
	cloth: string;
	/** A single line from the author on why it is on the shelf. */
	note?: string;
	/** A full review, when the book has one. */
	review?: { published: string; rating: number; body: string; dek: string };
}

/** One shelf in the reading room. */
export interface Shelf {
	slug: string;
	title: string;
	description: string;
	books: string[];
}

/** A commonplace entry: a thought, a quotation from an invented book, a note to self. */
export interface Note {
	slug: string;
	date: string;
	kind: "thought" | "quotation" | "overheard" | "list";
	title: string;
	text: string;
	/** Who said or wrote it, for a quotation or something overheard. */
	source?: string;
}

/** Something Hesper makes that is not a story. */
export interface Project {
	slug: string;
	name: string;
	/** What it is, in a few words. */
	what: string;
	status: "in use" | "in progress" | "resting" | "finished";
	since: string;
	tools: string[];
	summary: string;
	body: string;
}

/** The serials, in the order the library lists them. */
export const STORIES: Story[] = [
	{
		slug: "the-weir-at-hollin",
		title: "The Weir at Hollin",
		strap: "Every winter the river gives one thing back.",
		cover: "weir",
		status: "ongoing",
		statusNote: "A new chapter every other Friday, more or less. Part Two is under way.",
		genres: ["Literary fantasy", "Folk tale", "Family"],
		synopsis: [
			"In the fen town of Hollin, every winter on the morning of the first hard frost, the river gives back one thing it has taken. The Asherys have kept the weir, and the ledger that records each return, for two hundred years. A church bell, a wedding ring, a grey mare, a bundle of letters: each one written down, and each one, at the thaw, given back.",
			"Maud Ashery has kept the weir since her father died. This winter the river returns her brother Tobias, who drowned eleven years ago at nineteen. He is exactly as he was. He does not remember dying. And the ledger has an entry Maud has never noticed, from 1921, about a boy who was not given back.",
		],
		notes:
			"A slow, wintry book about grief, small towns and the bargains we keep with the places we live. A drowning happens before the story starts and is talked about plainly.",
		parts: [
			{
				label: "Part One",
				title: "The Returning",
				chapters: [
					{
						slug: "what-the-river-gives",
						label: "Chapter One",
						title: "What the River Gives",
						published: "2026-07-03",
						body: "weir/what-the-river-gives",
					},
					{
						slug: "eleven-winters",
						label: "Chapter Two",
						title: "Eleven Winters",
						published: "2026-07-17",
						body: "weir/eleven-winters",
					},
					{
						slug: "the-ledger-of-returns",
						label: "Interlude",
						title: "From the Ledger of Returns",
						published: "2026-10-30",
						body: "weir/the-ledger-of-returns",
						placement:
							"Published after Chapter Six, as a reward for readers who had come that far. It is the ledger Maud opens at the end of Chapter Two, so this is where it belongs.",
					},
					{
						slug: "the-house-on-sluice-lane",
						label: "Chapter Three",
						title: "The House on Sluice Lane",
						published: "2026-07-31",
						body: "weir/the-house-on-sluice-lane",
					},
					{
						slug: "candlemas",
						label: "Chapter Four",
						title: "Candlemas",
						published: "2026-08-14",
						body: "weir/candlemas",
					},
				],
			},
			{
				label: "Part Two",
				title: "The Thaw",
				chapters: [
					{
						slug: "what-tobias-remembers",
						label: "Chapter Five",
						title: "What Tobias Remembers",
						published: "2026-09-04",
						body: "weir/what-tobias-remembers",
					},
					{
						slug: "the-lock-keepers-cottage",
						label: "Chapter Six",
						title: "The Lock-keeper’s Cottage",
						published: "2026-09-18",
						body: "weir/the-lock-keepers-cottage",
					},
				],
			},
		],
		forthcoming: { label: "Chapter Seven", title: "The Apron", expected: "2026-12-11" },
	},
	{
		slug: "small-hours-at-the-meridian",
		title: "Small Hours at the Meridian",
		strap: "A hotel where every room keeps its own time.",
		cover: "meridian",
		status: "complete",
		statusNote: "Finished in three chapters. It was always going to be short.",
		genres: ["Magical realism", "Novelette"],
		synopsis: [
			"Ottoline Bask is the night porter at the Meridian, a seaside hotel past its best, where the clock in every room is set to the minute its guest arrived and keeps that time for as long as they stay.",
			"The clock in Room 41 stopped in 1952. Its guest has never checked out, and Ottoline has never seen her. Tonight, at the end of the season, the bell from Room 41 rings.",
		],
		notes:
			"A gentle ghost story with no ghosts in it. Suitable for anyone who has worked a night shift.",
		parts: [
			{
				label: "The novelette",
				title: "Three nights in October",
				chapters: [
					{
						slug: "night-porter",
						label: "Chapter One",
						title: "Night Porter",
						published: "2025-10-10",
						body: "meridian/night-porter",
					},
					{
						slug: "room-forty-one",
						label: "Chapter Two",
						title: "Room Forty-One",
						published: "2025-10-17",
						body: "meridian/room-forty-one",
					},
					{
						slug: "checkout",
						label: "Chapter Three",
						title: "Checkout",
						published: "2025-10-24",
						body: "meridian/checkout",
					},
				],
			},
		],
	},
	{
		slug: "a-grammar-of-moths",
		title: "A Grammar of Moths",
		strap: "Letters between an island and a city, about a language with wings.",
		cover: "moths",
		status: "hiatus",
		statusNote:
			"Resting while Hollin takes all my mornings. The third letter is written; I am waiting for Ezra’s reply.",
		genres: ["Epistolary", "Science fiction", "Natural history"],
		synopsis: [
			"Iris Fenwick runs a moth trap on Skerra, a northern island with more sheep than people. Ezra Lund teaches dead languages in a city that has no use for them. They have never met.",
			"When a moth turns up in Iris’s trap whose wing markings seem to change with the weather, in patterns that repeat, she writes to the only linguist whose address she can find.",
		],
		notes: "Two voices, one letter per instalment. Slow, curious and quietly hopeful.",
		parts: [
			{
				label: "Volume One",
				title: "Letters, autumn",
				chapters: [
					{
						slug: "skerra-the-fourth-of-september",
						label: "First letter",
						title: "Skerra, the fourth of September",
						published: "2026-03-06",
						body: "moths/skerra",
					},
					{
						slug: "the-city-the-twentieth-of-september",
						label: "Second letter",
						title: "The city, the twentieth of September",
						published: "2026-04-03",
						body: "moths/the-city",
					},
				],
			},
		],
	},
];

/** Short fiction, newest first. */
export const SHORT_STORIES: ShortStory[] = [
	{
		slug: "inventory-of-a-lighthouse",
		title: "Inventory of a Lighthouse, Taken After the Keeper Left",
		cover: "lighthouse",
		published: "2026-05-22",
		genres: ["Flash fiction", "List story"],
		blurb: "A story told as the list a clerk makes of what a keeper left behind.",
		body: "short/inventory-of-a-lighthouse",
	},
	{
		slug: "the-bellfounders-apprentice",
		title: "The Bellfounder’s Apprentice",
		cover: "bell",
		firstAppeared: "The Lantern Quarterly, issue 14",
		published: "2025-12-12",
		genres: ["Fable", "Historical"],
		blurb: "A girl casts her first bell, and it can only ring one note: her own.",
		body: "short/the-bellfounders-apprentice",
	},
];

/** Essays, newest first. */
export const ESSAYS: Essay[] = [
	{
		slug: "on-writing-in-instalments",
		title: "On Writing in Instalments",
		dek: "What a fortnightly deadline does to a novel, and why I published a chapter out of order on purpose.",
		published: "2026-11-06",
		topics: ["Craft", "Serials"],
		body: "essays/on-writing-in-instalments",
	},
	{
		slug: "why-i-typeset-my-own-serials",
		title: "Why I Typeset My Own Serials",
		dek: "Plain text, a small program called Quire, and the difference between the order you write in and the order you read in.",
		published: "2026-08-28",
		topics: ["Tools", "Publishing"],
		body: "essays/why-i-typeset-my-own-serials",
	},
	{
		slug: "a-short-lexicon-of-fen-weather",
		title: "A Short Lexicon of Fen Weather",
		dek: "Eleven words for the cold, collected from people who live with it.",
		published: "2026-01-16",
		topics: ["Place", "Language"],
		body: "essays/a-short-lexicon-of-fen-weather",
	},
];

/** Every book on every shelf; every author and title is invented. */
export const BOOKS: Book[] = [
	{
		slug: "the-unlit-coast",
		title: "The Unlit Coast",
		author: "Orla Penhaligon",
		year: 2025,
		pages: 312,
		cloth: "oklch(0.36 0.06 245)",
		note: "The best novel about a lighthouse that never once describes the light.",
		review: {
			published: "2026-10-09",
			rating: 5,
			dek: "A novel about a coast without a lighthouse, and the people who keep it dark on purpose.",
			body: "reviews/the-unlit-coast",
		},
	},
	{
		slug: "a-natural-history-of-locks",
		title: "A Natural History of Locks",
		author: "Barnaby Quill",
		year: 2024,
		pages: 248,
		cloth: "oklch(0.52 0.09 140)",
		note: "Canal locks, not door locks. I read it twice for Hollin.",
		review: {
			published: "2026-06-12",
			rating: 4,
			dek: "Canal engineering as a kind of patience, written by a man who has opened eleven thousand gates.",
			body: "reviews/a-natural-history-of-locks",
		},
	},
	{
		slug: "salt-and-tallow",
		title: "Salt and Tallow",
		author: "Mireille Oduya",
		year: 2023,
		pages: 196,
		cloth: "oklch(0.7 0.11 75)",
		note: "Poems about candle-making, which are really about mothers.",
		review: {
			published: "2026-02-20",
			rating: 4.5,
			dek: "Forty poems about candle-making, which are really about inheritance.",
			body: "reviews/salt-and-tallow",
		},
	},
	{
		slug: "the-weather-in-the-house",
		title: "The Weather in the House",
		author: "Tamsin Adair",
		year: 2026,
		pages: 274,
		cloth: "oklch(0.58 0.12 25)",
		note: "Reading it slowly, a chapter at bedtime.",
	},
	{
		slug: "bellwork",
		title: "Bellwork",
		author: "Hugh Strangward",
		year: 2019,
		pages: 410,
		cloth: "oklch(0.45 0.05 60)",
		note: "A manual for bell-ringers that turned into a memoir halfway through.",
	},
	{
		slug: "the-quiet-type",
		title: "The Quiet Type",
		author: "Petra Lindqvist",
		year: 2021,
		pages: 180,
		cloth: "oklch(0.25 0.02 60)",
		note: "On typesetting, margins and the courtesy of white space.",
	},
	{
		slug: "eel-season",
		title: "Eel Season",
		author: "Dara Moone",
		year: 2022,
		pages: 156,
		cloth: "oklch(0.62 0.06 180)",
		note: "A fenland novella. Short, cold, perfect.",
	},
	{
		slug: "letters-to-a-young-cartographer",
		title: "Letters to a Young Cartographer",
		author: "Anselm Ravel",
		year: 2018,
		pages: 222,
		cloth: "oklch(0.78 0.05 95)",
		note: "Where I learned that a letter can carry a plot.",
	},
	{
		slug: "the-ninth-wave",
		title: "The Ninth Wave",
		author: "Corinne Asquith",
		year: 2026,
		pages: 388,
		cloth: "oklch(0.42 0.1 300)",
		note: "Everyone says it is the book of the year. I am suspicious and excited.",
	},
	{
		slug: "small-engines",
		title: "Small Engines",
		author: "Yusuf Hallam",
		year: 2025,
		pages: 264,
		cloth: "oklch(0.66 0.13 50)",
		note: "Essays on repairing things, and on being someone who repairs.",
	},
	{
		slug: "the-glass-orchard",
		title: "The Glass Orchard",
		author: "Wilhelmina Sorrel",
		year: 2020,
		pages: 342,
		cloth: "oklch(0.55 0.08 160)",
		note: "The first novel that made me want to write one.",
	},
	{
		slug: "marginalia",
		title: "Marginalia",
		author: "Theo Brandauer",
		year: 2017,
		pages: 128,
		cloth: "oklch(0.86 0.03 85)",
		note: "Collected notes found in library books. Some of them are mine.",
	},
];

/** The reading room's shelves, in the order they hang. */
export const SHELVES: Shelf[] = [
	{
		slug: "on-the-nightstand",
		title: "On the nightstand",
		description: "What I am reading now, in the order I keep putting them down.",
		books: ["the-weather-in-the-house", "the-ninth-wave", "small-engines"],
	},
	{
		slug: "read-this-year",
		title: "Read this year",
		description: "Finished in 2026, with the ones I reviewed marked.",
		books: [
			"the-unlit-coast",
			"a-natural-history-of-locks",
			"salt-and-tallow",
			"eel-season",
			"bellwork",
		],
	},
	{
		slug: "always-within-reach",
		title: "Always within reach",
		description: "The books that live on the desk rather than the shelf.",
		books: ["the-glass-orchard", "letters-to-a-young-cartographer", "the-quiet-type", "marginalia"],
	},
];

/** The commonplace book, newest first. */
export const NOTES: Note[] = [
	{
		slug: "frost-on-the-inside",
		date: "2026-11-24",
		kind: "thought",
		title: "Frost on the inside of the window",
		text: "First morning this year with frost on the inside of the study window. I wrote three hundred words of Chapter Seven with my coat on and they are better than the warm ones.",
	},
	{
		slug: "the-ferryman-on-endings",
		date: "2026-11-12",
		kind: "overheard",
		title: "On endings",
		text: "“You don’t finish a crossing. You just stop being on the water.”",
		source: "The ferryman at Wendham, to a child who asked if we were nearly there",
	},
	{
		slug: "things-a-weir-keeper-carries",
		date: "2026-10-21",
		kind: "list",
		title: "Things a weir-keeper carries",
		text: "A lantern. A boat hook. A ledger, wrapped in oilcloth. A pencil, never a pen, because ink runs. A heel of bread for the swans, who are owed it.",
	},
	{
		slug: "quill-on-patience",
		date: "2026-06-03",
		kind: "quotation",
		title: "Patience, by the gate",
		text: "“A lock is a machine for waiting. Everything else about it is plumbing.”",
		source: "Barnaby Quill, A Natural History of Locks",
	},
	{
		slug: "why-fortnightly",
		date: "2026-05-02",
		kind: "thought",
		title: "Why fortnightly",
		text: "Weekly made me write chapters. Monthly made me write a novel and chop it up. Fortnightly is the only rhythm where I still find things out on the page.",
	},
];

/** The workshop's projects, the ones in use first. */
export const PROJECTS: Project[] = [
	{
		slug: "quire",
		name: "Quire",
		what: "A small program that typesets my serials",
		status: "in use",
		since: "2024",
		tools: ["TypeScript", "Markdown", "EPUB"],
		summary:
			"Turns a folder of plain-text chapters into this website, an EPUB for each part, and a printable proof, keeping reading order and publishing order apart.",
		body: "projects/quire",
	},
	{
		slug: "hollin-almanac",
		name: "The Hollin Almanac",
		what: "A hand-bound companion to the serial",
		status: "in progress",
		since: "2026",
		tools: ["Letterpress", "Coptic binding", "Linocut"],
		summary:
			"Twelve copies of a pocket almanac for Hollin: tide tables for a river with no tide, saints’ days, and the ledger’s entries set in metal type.",
		body: "projects/hollin-almanac",
	},
	{
		slug: "frost-log",
		name: "Frost Log",
		what: "A weather station on the shed roof",
		status: "resting",
		since: "2023",
		tools: ["Microcontroller", "Thermistor", "SQLite"],
		summary:
			"A temperature probe on the shed and a script that emails me the first morning of the year below minus four, which is when Hollin’s river gives something back.",
		body: "projects/frost-log",
	},
	{
		slug: "change-ringing-cards",
		name: "Change-ringing cards",
		what: "Printable cards for learning bell methods",
		status: "finished",
		since: "2022",
		tools: ["SVG", "A small script"],
		summary:
			"Pocket cards that draw a bell-ringing method as a single blue line through the rows, made for the tower I ring with on Thursdays.",
		body: "projects/change-ringing-cards",
	},
];

/** Every chapter of a story in reading order, with the part it belongs to. */
export function readingOrder(story: Story): { chapter: Chapter; part: Part; index: number }[] {
	let list: { chapter: Chapter; part: Part; index: number }[] = [];
	for (let part of story.parts) {
		for (let chapter of part.chapters) list.push({ chapter, part, index: list.length });
	}
	return list;
}

/** Every chapter of a story in the order it went out, oldest first. */
export function publicationOrder(story: Story): { chapter: Chapter; part: Part; index: number }[] {
	return readingOrder(story)
		.slice()
		.sort((a, b) => a.chapter.published.localeCompare(b.chapter.published));
}

/** Finds a story by its slug. */
export function findStory(slug: string | undefined): Story | null {
	return STORIES.find((story) => story.slug === slug) ?? null;
}

/** Finds a book by its slug. */
export function findBook(slug: string | undefined): Book | null {
	return BOOKS.find((book) => book.slug === slug) ?? null;
}

/** The date a story last changed: its newest chapter's. */
export function lastUpdated(story: Story): string {
	return publicationOrder(story).at(-1)?.chapter.published ?? "";
}

/**
 * Formats `YYYY-MM-DD` as a reader sees it, read as a calendar date so no time zone moves it.
 *
 * @param style `long` ("12 November 2026") or `short` ("12 Nov 2026").
 */
export function formatDate(date: string, style: "long" | "short" = "long"): string {
	return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
		year: "numeric",
		month: style === "long" ? "long" : "short",
		day: "numeric",
		timeZone: "UTC",
	});
}

/** A status as the library writes it. */
export const STATUS_LABELS: Record<StoryStatus, string> = {
	ongoing: "Ongoing",
	complete: "Complete",
	hiatus: "On hiatus",
};
