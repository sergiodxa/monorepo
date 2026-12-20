/**
 * Validates the CMS's story forms: a story's details, publishing up to a chapter, a chapter's
 * details and text, a character's profile and an image's text. Every text field defaults to
 * empty, so a blank field is saved as blank and the controllers judge what a story needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defaulted, enum_, object, string } from "remix/data-schema";

/** A new story: its title, and a slug derived from it when blank. */
export const NewStorySchema = object({
	title: string(),
	slug: defaulted(string(), ""),
});

/** A story's details as the edit form sends them. */
export const StorySchema = object({
	title: string(),
	slug: defaulted(string(), ""),
	summary: defaulted(string(), ""),
	fandom: defaulted(string(), ""),
	rating: defaulted(enum_(["general", "teen", "mature", "explicit"]), "teen"),
	status: defaulted(enum_(["ongoing", "complete", "hiatus"]), "ongoing"),
	external_url: defaulted(string(), ""),
});

/**
 * Publishing up to a chapter. `at` is a `datetime-local` value in the author's zone, with
 * `offset` the browser's minutes from UTC, as `Date#getTimezoneOffset` reports it.
 */
export const PublishSchema = object({
	through: string(),
	at: defaulted(string(), ""),
	offset: defaulted(string(), "0"),
});

/** A chapter as the editor sends it: its details, publishing time and text. */
export const ChapterSchema = object({
	title: string(),
	slug: defaulted(string(), ""),
	note_before: defaulted(string(), ""),
	note_after: defaulted(string(), ""),
	status: defaulted(enum_(["draft", "published"]), "draft"),
	at: defaulted(string(), ""),
	offset: defaulted(string(), "0"),
	/** The chapter's body in tagged Markdown. */
	text: defaulted(string(), ""),
});

/**
 * A new chapter, which goes after the story's last one: its place and text, plain or tagged.
 * A blank part or title is taken from a `# Chapter …` heading pasted as the text's first line.
 */
export const NewChapterSchema = object({
	part: defaulted(string(), ""),
	title: defaulted(string(), ""),
	note_before: defaulted(string(), ""),
	note_after: defaulted(string(), ""),
	text: defaulted(string(), ""),
});

/** A character's profile as the edit form sends it. */
export const CharacterSchema = object({
	name: string(),
	tagline: defaulted(string(), ""),
	bio: defaulted(string(), ""),
});

/** The text an uploaded image carries; the file itself is read from the form apart. */
export const ImageTextSchema = object({
	alt: defaulted(string(), ""),
	credit: defaulted(string(), ""),
});

/**
 * The UTC instant a `datetime-local` value names in the author's zone; a blank value is `now`,
 * and an unreadable one `null`.
 *
 * @param local The field's value, such as `2026-12-20T18:00`.
 * @param offset The browser's minutes from UTC when the form was sent.
 * @param now The moment a blank value means.
 */
export function instantOf(local: string, offset: string, now: Date): string | null {
	if (local.trim() === "") return now.toISOString();
	let match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local.trim());
	let minutes = Number(offset);
	if (match === null || !Number.isInteger(minutes)) return null;
	let [, year, month, day, hour, minute] = match.map(Number) as [number, ...Array<number>];
	let utc = Date.UTC(year!, month! - 1, day, hour, minute) + minutes * 60_000;
	return new Date(utc).toISOString();
}
