/**
 * A short made-up story for the stories of the fiction pages: its characters, two parts of
 * chapters and one chapter holding every kind of block, all with fixed ids and dates.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ChapterBlock } from "~/app/models/chapter-blocks";
import type { Chapter } from "~/app/models/chapters";
import type { Story } from "~/app/models/stories";
import type { StoryCharacter } from "~/app/models/story-characters";
import type { StoryImage } from "~/app/models/story-images";
import type { ThreadComment } from "~/app/services/stories/comments";
import type {
	CastPage,
	ChapterPage,
	ReadablePart,
	StoryPage,
} from "~/app/services/stories/reading";
import type { BlockKind } from "~/database/schema/stories";

import { STORY_PICTURE } from "~/app/test/stories";

/** When everything in the story was written. */
const WRITTEN = "2026-11-02T18:00:00.000Z";

/** An id whose last digits are `number`, so the anchors made from it stay short and fixed. */
function id(number: number): string {
	return `019b0000-0000-7000-8000-${number.toString(16).padStart(12, "0")}`;
}

/** A picture the app already serves, addressed the way an uploaded one is. */
function image(number: number, path: string, width: number, height: number): StoryImage {
	return {
		id: id(number),
		story_id: "lamp",
		key: `../apps/${path}`,
		width,
		height,
		alt: "",
		credit: null,
		created_at: WRITTEN,
	};
}

/** The story's cover, upright like a book's. */
export const COVER = image(1, "malfoid/puzzle/artwork/greenhouse-garden-720.webp", 720, 1201);

/** A chapter's wide picture. */
export const CHAPTER_IMAGE = image(2, "malfoid/puzzle/hero/wide-1600.webp", 1600, 686);

/** An ongoing story of two parts. */
export const STORY: Story = {
	id: "lamp",
	slug: "the-lamp-keepers-apprentice",
	title: "The Lamp Keeper's Apprentice",
	summary:
		"Every night for ninety years somebody has lit the lamp at Cape Merrow. The night Ines arrives to learn how, it lights itself.\n\nA slow mystery about an island, two keepers who do not speak to each other, and the letters they leave under the same stone.",
	fandom: "",
	rating: "teen",
	warnings: "[]",
	characters: "[]",
	relationships: "[]",
	tags: "[]",
	status: "ongoing",
	cover_id: COVER.id,
	language: "en",
	external_url: null,
	comments: "open",
	published_at: WRITTEN,
	created_at: WRITTEN,
	updated_at: WRITTEN,
};

/** A character with a profile, whose name opens a card. */
function character(
	position: number,
	name: string,
	tagline: string,
	bio: string,
	colors: [light: string, dark: string],
	hand: string | null,
): StoryCharacter {
	let slug = name.toLowerCase().replace(/\W+/g, "-");
	return {
		id: slug,
		story_id: STORY.id,
		slug,
		name,
		tagline,
		bio,
		color_light: colors[0],
		color_dark: colors[1],
		hand,
		position,
		image_id: position < 2 ? id(10 + position) : null,
		reviewed_at: WRITTEN,
	};
}

/** The cast: two with a portrait, one without, and one with a name only. */
export const CAST = {
	ines: character(
		0,
		"Ines",
		"The new apprentice",
		"Sixteen, from the mainland, and *certain* that a lamp is a simple thing.",
		["#7a2e4d", "#e8a0bd"],
		"caveat",
	),
	marlow: character(
		1,
		"Marlow",
		"Keeper of the east stair",
		"He has kept the lamp for thirty years and the reason to himself.\n\nHe says very little, and most of it is about the weather.",
		["#1f5a52", "#8fd0c4"],
		"merienda",
	),
	oona: character(
		2,
		"Oona Penhallow-Whitcombe",
		"Keeper of the west stair, harbor master, and the only person on the island with a telephone",
		"She sells tea, rope and opinions.",
		["#6a4a12", "#e3c07a"],
		null,
	),
	boatman: { ...character(3, "The boatman", "", "", ["#3d4a7a", "#aab6ea"], null) },
} satisfies Record<string, StoryCharacter>;

/** The profile pictures of the cast, by character id. */
export const PORTRAITS = new Map([
	[CAST.ines.id, image(10, "wakaba/characters/kitsune-study.webp", 640, 640)],
	[CAST.marlow.id, image(11, "wakaba/characters/tengu-teaching.webp", 640, 640)],
]);

/** Titles of the first part's chapters, the third long enough to wrap. */
const FIRST_PART = [
	"The Last Boat",
	"Two Stairs",
	"In Which the Weather Is Discussed at Length and Nothing Else Is",
	"Under the Stone",
];

/** Titles of the second part's chapters. */
const SECOND_PART = ["A Lamp by Daylight", "Low Water"];

/** The chapter `number` of the story, in the part `part`. */
function chapter(number: number, title: string, part: string): Chapter {
	return {
		id: `chapter-${number}`,
		story_id: STORY.id,
		part_id: part,
		number,
		slug: title.toLowerCase().replace(/\W+/g, "-").replace(/^-|-$/g, ""),
		title,
		note_before: "",
		note_after: "",
		image_id: null,
		word_count: 1800 + number * 640,
		status: "published",
		published_at: WRITTEN,
		created_at: WRITTEN,
		updated_at: WRITTEN,
	};
}

/** The chapters readers can open, under their two parts. */
export const PARTS: Array<ReadablePart> = [
	{
		part: { id: "part-1", story_id: STORY.id, position: 0, title: "Part One: The East Stair" },
		chapters: FIRST_PART.map((title, index) => chapter(index + 1, title, "part-1")),
	},
	{
		part: { id: "part-2", story_id: STORY.id, position: 1, title: "Part Two: The West Stair" },
		chapters: SECOND_PART.map((title, index) => chapter(index + 5, title, "part-2")),
	},
];

/** The story's page with a cover, both parts and kudos on two chapters. */
export const STORY_PAGE: StoryPage = {
	story: STORY,
	cover: COVER,
	parts: PARTS,
	chapters: 6,
	words: 24_240,
	kudos: new Map([
		["chapter-1", 1204],
		["chapter-3", 1],
	]),
};

/** A block of the chapter at `position`. */
function block(
	position: number,
	kind: BlockKind,
	markdown: string,
	extra: Partial<ChapterBlock> = {},
): ChapterBlock {
	return {
		id: id(100 + position),
		chapter_id: "chapter-2",
		position,
		kind,
		character_id: null,
		together_character_id: null,
		label: null,
		markdown,
		text_hash: "",
		...extra,
	};
}

/** The body of a newspaper article long enough to be set in columns. */
const ARTICLE = `**Lamp at Cape Merrow Lit by Persons Unknown**

*Keepers deny any knowledge; harbor master sells out of tea*

By our correspondent on the quay

The lamp at Cape Merrow was lit on Tuesday evening at the usual hour and in the usual manner, except that nobody lit it. Both keepers were on the quay at the time, on opposite ends of it, and each was seen there by several people waiting for the last boat from the mainland.

"It is a very old lamp," said Mr. Marlow, who has kept the east stair for thirty years. Asked whether old lamps are known to light themselves, he said that rain was likely by Thursday. Mrs. Penhallow-Whitcombe, of the west stair, said a good deal more, none of which this newspaper is able to print.

The Harbor Board meets on Friday. Until then the lamp is to be left as it was found, and visitors are asked to use neither stair.`;

/** One of every kind of block a chapter may hold, over three scenes. */
export const BLOCKS: Array<ChapterBlock> = [
	block(
		0,
		"paragraph",
		"The lamp had two stairs, and Ines had been told to use neither. She stood between them with her suitcase, which had a broken latch, and listened to the sea arrive and leave under the floor.",
	),
	block(1, "paragraph", "“You will be the apprentice,” said a voice from the *left* stair."),
	block(2, "paragraph", "“I will,” Ines said, “if somebody tells me what I am learning.”", {
		character_id: CAST.ines.id,
	}),
	block(3, "paragraph", "“Weather,” he said. “Mostly.”", { character_id: CAST.marlow.id }),
	block(4, "thought", "*He has never had an apprentice before. Neither of them has.*"),
	block(5, "paragraph", "“Good evening!”", {
		character_id: CAST.ines.id,
		together_character_id: CAST.oona.id,
	}),
	block(6, "paragraph", "“Boat's gone,” somebody shouted from the quay.", {
		character_id: CAST.boatman.id,
	}),
	block(7, "break", ""),
	block(8, "sign", "**Stairs closed. Both of them.**"),
	block(
		9,
		"letter",
		"*Dear Marlow,*\n\n*The girl is here. She has noticed the lamp, the stairs, and that you and I are not on speaking terms. I give it a week.*\n\n*O.*",
		{ character_id: CAST.marlow.id },
	),
	block(10, "note", "*Four days. And I noticed the stone first.*", { character_id: CAST.ines.id }),
	block(11, "paragraph", "She put the note back under the stone, exactly as she had found it."),
	block(12, "break", ""),
	block(13, "article", ARTICLE, { label: "The Merrow Packet" }),
	block(
		14,
		"decree",
		"No keeper, apprentice or visitor shall light, trim or address the lamp before the Harbor Board has met.",
		{ label: "24" },
	),
	block(15, "paragraph", "Nobody on the island had ever read as far as the word *address*."),
];

/** The second chapter's page, with its image, both notes and a chapter on each side. */
export const CHAPTER_PAGE: ChapterPage = {
	story: STORY,
	chapter: {
		...PARTS[0]!.chapters[1]!,
		note_before:
			"Thank you for the kind words about the first chapter. This one has **more stairs**.",
		note_after: "Next week: the weather.",
	},
	image: CHAPTER_IMAGE,
	part: PARTS[0]!.part,
	blocks: BLOCKS,
	voices: Object.values(CAST),
	portraits: PORTRAITS,
	previous: PARTS[0]!.chapters[0]!,
	next: PARTS[0]!.chapters[2]!,
	total: 6,
	contents: PARTS,
};

/** The characters page: everyone with a line, and where each first appears. */
export const CAST_PAGE: CastPage = {
	story: STORY,
	cast: [CAST.ines, CAST.marlow, CAST.oona].map((member, index) => ({
		character: member,
		first: PARTS[0]!.chapters[index]!,
	})),
	portraits: PORTRAITS,
};

/** A comment by a reader the story made up; `changes` sets what the state needs. */
export function comment(
	key: string,
	name: string,
	body: string,
	changes: Partial<ThreadComment> = {},
): ThreadComment {
	return {
		id: key,
		author: {
			name,
			username: name.toLowerCase().replace(/\W+/g, ""),
			avatar: STORY_PICTURE,
		},
		isAuthor: false,
		body,
		quote: null,
		waiting: false,
		own: false,
		editable: false,
		likes: 0,
		liked: false,
		createdAt: "2026-12-08T10:15:00.000Z",
		editedAt: null,
		replies: [],
		...changes,
	};
}

/** A thread with replies, a spoiler, a deleted comment, a long name and the author's answer. */
export const COMMENTS: Array<ThreadComment> = [
	comment("c1", "Nadia", "I knew it. ||The lamp is the third keeper,|| isn't it?", {
		likes: 12,
		liked: true,
		replies: [
			comment("c2", "Sergio", "I could not possibly say.", { isAuthor: true, likes: 3 }),
			comment(
				"c3",
				"A reader whose display name goes on for longer than most screens are wide",
				"@sergio that is what somebody would say if it were true. I have read the stone scene four times now and the handwriting on the second letter is not Oona's.\n\nLook at the date.",
				{ editedAt: "2026-12-08T11:00:00.000Z" },
			),
		],
	}),
	comment("c4", "Deleted", "", {
		author: null,
		body: null,
		replies: [comment("c5", "Tomás", "Agreed, whatever this said.")],
	}),
	comment("c6", "Mei", "Four days!", {
		quote: "Four days. And I noticed the stone first.",
		likes: 1,
	}),
];
