/**
 * Stories: topics drawn as books in the Library, each the collection of a novel's or a
 * fanfiction's chapters. The chapters stay posts; a story only knows how it is presented,
 * and lists its chapters in narrative order whatever their publish dates.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { field } from "@sdxc/data-model";

import { Topics } from "./topics";

/** Where a story stands; a reader picks up an ongoing story expecting more chapters. */
export const STORY_STATUSES = ["ongoing", "complete", "hiatus", "abandoned"] as const;

export const Stories = Topics.extend("story", {
	meta: {
		/** The cover image's URL, absolute or a path on this site. */
		cover: field.text(),
		/** The blurb on the back cover, in Markdown; the description stays the short summary. */
		synopsis: field.text().default(""),
		/** Comma-separated genres as the author labels them. */
		genres: field.text().default(""),
		/** The work a fanfiction belongs to; blank for an original story. */
		fandom: field.text(),
		status: field.enum(STORY_STATUSES).default("ongoing"),
	},
});

/**
 * A story's genres as a list, trimmed with blanks left out.
 *
 * @param stored The `genres` meta as saved.
 */
export function storyGenres(stored: string): Array<string> {
	return stored
		.split(",")
		.map((genre) => genre.trim())
		.filter(Boolean);
}

/** A story, as reads return it. */
export type Story = ModelRow<typeof Stories>;

export default Stories;
