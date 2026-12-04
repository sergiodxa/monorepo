/**
 * Normalizes CMS chapter form submissions so the controller receives validated input; the
 * chapters model judges the story and the number, and the controller the number's uniqueness.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defaulted, object, optional, string } from "remix/data-schema";

/**
 * A parsed chapter always carries a title and content, so a partially filled form still
 * yields a record the model can judge; a blank slug is suggested from the story and number.
 */
export const ChapterSchema = object({
	title: defaulted(string(), "Untitled chapter"),
	slug: optional(string()),
	story_id: defaulted(string(), ""),
	chapter_number: defaulted(string(), ""),
	author_note: defaulted(string(), ""),
	content: defaulted(string(), ""),
	published_at: optional(string()),
});
