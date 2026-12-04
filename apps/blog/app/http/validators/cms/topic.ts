/**
 * Normalizes CMS topic form submissions. The model canonicalizes the query and refuses what
 * a topic cannot hold, so this schema only shapes the fields a form sends, the metadata of
 * every collection type among them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defaulted, enum_, object, optional, string } from "remix/data-schema";

import { TOPIC_TYPES } from "~/database/schema";

/**
 * A blank slug is derived from the title, and a kind's topic sends neither slug nor query,
 * since its form shows both read-only; every field defaults to empty for the model to judge.
 * `type` picks the collection on create and is ignored after, since a topic keeps its type;
 * each metadata field is read only for the type that declares it.
 */
export const TopicSchema = object({
	type: defaulted(enum_(TOPIC_TYPES), "topic"),
	title: defaulted(string(), ""),
	slug: defaulted(string(), ""),
	query: defaulted(string(), ""),
	description: defaulted(string(), ""),
	color: defaulted(string(), ""),
	subject: defaulted(string(), ""),
	sections: defaulted(string(), ""),
	cover: defaulted(string(), ""),
	synopsis: defaulted(string(), ""),
	genres: defaulted(string(), ""),
	fandom: defaulted(string(), ""),
	story_status: defaulted(string(), ""),
	project_kind: defaulted(string(), ""),
	project_status: defaulted(string(), ""),
	logo: defaulted(string(), ""),
	repository: defaulted(string(), ""),
	website: defaulted(string(), ""),
});

/**
 * The CMS's new-topic form's query string: the search "Save as topic" prefills, and the
 * collection type the type picker chose, a plain topic when absent or unknown.
 */
export const NewTopicQuerySchema = object({
	q: defaulted(string(), ""),
	type: optional(string()),
});
