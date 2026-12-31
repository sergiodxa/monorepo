/**
 * What the CMS's stories share: the pane a page's parts sit in, list addresses, a post body with
 * one of everything, titles too long for a row, and one invented story with its chapters, cast
 * and pictures.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";
import { gap, grid } from "@sdxc/u/layout";
import { font } from "@sdxc/u/typography";

import type { Chapter } from "~/app/models/chapters";
import type { Story } from "~/app/models/stories";
import type { StoryCharacter } from "~/app/models/story-characters";
import type { StoryImage } from "~/app/models/story-images";

/** When every sample record was written. */
const WRITTEN_AT = "2026-08-01T12:00:00.000Z";

/** A publish date no run of the stories reaches, so what it dates always reads as scheduled. */
export const SCHEDULED_AT = "2099-01-05T09:00:00.000Z";

/** The day before {@link SCHEDULED_AT}'s, as a date input holds it. */
export const SCHEDULED_DAY = "2099-01-04";

/** A title far wider than a table's first column or a phone. */
export const LONG_TITLE =
	"Everything I learned about streaming HTML from a Worker while keeping every single island hydrated in the right order";

/** One word no line can break at a space. */
export const UNBROKEN = "supercalifragilisticexpialidocious-and-another-segment-that-never-ends";

/** A post body with each kind of block the editor draws. */
export const POST_BODY = `A Worker can start answering **before** the data is ready, and the browser paints what it has. The trick is [_where_ you wait](https://example.com/streaming).

## Send the shell first

Flush the head with \`renderToStream\` and leave the slow part to a frame:

\`\`\`tsx {% path="app/http/controllers/feed.tsx" highlight={[2]} %}
export default createAction(routes.feed, async (ctx) => {
	return ctx.render(<Feed><Frame src={routes.related.href()} /></Feed>);
});
\`\`\`

- The shell paints at once
- The frame arrives when it is ready
- A crawler reads both

1. Measure first
2. Then move the wait

> Fast is a feature, and so is not jumping around.

### What it costs

One more request, which the edge cache answers.
`;

/**
 * The address a list is opened at.
 *
 * @param path The list's route.
 * @param search Its query, such as `?q=remix`.
 */
export function listUrl(path: string, search = ""): URL {
	return new URL(`${path}${search}`, "https://blog.example.com");
}

/** The width and face a CMS page gives its content, for a piece shown without the page. */
export function CMSPane(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<div
			mix={[
				font("sans"),
				grid(),
				gap(4),
				raw({
					gridTemplateColumns: "minmax(0, 1fr)",
					containerType: "inline-size",
					containerName: "ui-app-content",
				}),
			]}
		>
			{handle.props.children}
		</div>
	);
}

/** A serialized story that is out, with a chapter every week. */
export const STORY: Story = {
	id: "story-lighthouse",
	slug: "the-lighthouse-keepers",
	title: "The Lighthouse Keepers",
	summary:
		"Two sisters inherit a lighthouse that has not been lit in forty years.\n\nThe first night they light it, something answers.",
	fandom: "Original",
	rating: "teen",
	warnings: "[]",
	characters: "[]",
	relationships: "[]",
	tags: "[]",
	status: "ongoing",
	cover_id: "image-cover",
	language: "en",
	external_url: "https://example.com/the-lighthouse-keepers",
	comments: "open",
	published_at: "2026-09-04T12:00:00.000Z",
	created_at: WRITTEN_AT,
	updated_at: WRITTEN_AT,
};

/** A story with nothing yet: no cover, no summary, no chapter. */
export const NEW_STORY: Story = {
	...STORY,
	id: "story-new",
	slug: "untitled",
	title: "A Story Without a Cover",
	summary: "",
	fandom: "",
	cover_id: null,
	external_url: null,
	published_at: null,
};

/**
 * One chapter of {@link STORY}.
 *
 * @param number Its place in the story, which its id and slug are built from.
 * @param title Its title.
 * @param published When it goes out, or `null` for a draft.
 */
function chapter(number: number, title: string, published: string | null): Chapter {
	return {
		id: `chapter-${number}`,
		story_id: STORY.id,
		part_id: "part-1",
		number,
		slug: `chapter-${number}`,
		title,
		note_before: "",
		note_after: "",
		image_id: null,
		word_count: 2100 + number * 137,
		status: published === null ? "draft" : "published",
		published_at: published,
		created_at: WRITTEN_AT,
		updated_at: WRITTEN_AT,
	};
}

/** The story's chapters: two out, one scheduled and two drafts. */
export const CHAPTERS = [
	chapter(1, "The Letter from the Notary", "2026-09-04T12:00:00.000Z"),
	chapter(2, "Forty Years of Dust", "2026-09-11T12:00:00.000Z"),
	chapter(3, "The First Night the Lamp Was Lit and Everything That Came After It", SCHEDULED_AT),
	chapter(4, "What Answered", null),
	chapter(5, "Low Tide", null),
] satisfies Chapter[];

/**
 * A stored image of the story whose address reaches a picture in the public folder: the browser
 * resolves the key's `..` against `/media/`.
 */
function image(id: string, file: string, width: number, height: number): StoryImage {
	return {
		id,
		story_id: STORY.id,
		key: `../${file}`,
		width,
		height,
		alt: "A lighthouse on a cliff at dusk, its lamp unlit.",
		credit: "Drawn by the author",
		created_at: WRITTEN_AT,
	};
}

/** The story's cover. */
export const COVER = image("image-cover", "apps/wakaba/characters/kitsune-study.webp", 400, 600);

/** The wide image of a chapter. */
export const CHAPTER_IMAGE = image(
	"image-chapter",
	"apps/wakaba/branding/social-card.png",
	1200,
	630,
);

/** A character's profile picture. */
export const PORTRAIT = image("image-portrait", "apple-touch-icon.png", 180, 180);

/** The story's cast: a profile the author wrote, one the import only named, and a long tagline. */
export const CAST: StoryCharacter[] = [
	{
		id: "character-ines",
		story_id: STORY.id,
		slug: "ines",
		name: "Inés Barral",
		tagline: "The older sister, who reads the tide tables",
		bio: "She kept the accounts of a shipyard for ten years and trusts nothing she cannot *count*.",
		color_light: "#8a3b12",
		color_dark: "#f0a878",
		hand: null,
		position: 1,
		image_id: PORTRAIT.id,
		reviewed_at: WRITTEN_AT,
	},
	{
		id: "character-notary",
		story_id: STORY.id,
		slug: "notary",
		name: "The Notary",
		tagline: "",
		bio: "",
		color_light: "#1f5f8b",
		color_dark: "#8cc6ec",
		hand: null,
		position: 2,
		image_id: null,
		reviewed_at: null,
	},
	{
		id: "character-marina",
		story_id: STORY.id,
		slug: "marina",
		name: "Marina Barral",
		tagline:
			"The younger sister, who climbed the tower on the first night and has not said what she saw from the top",
		bio: "",
		color_light: "#2f6b3a",
		color_dark: "#93d3a0",
		hand: null,
		position: 3,
		image_id: null,
		reviewed_at: WRITTEN_AT,
	},
];
