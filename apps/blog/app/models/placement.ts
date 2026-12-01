/**
 * Where a post sits in the house: the collection topics it is filed in, the room it names,
 * its section within a notebook, and the outside work it is about. Every post kind that can
 * be filed spreads these fields into its meta, so one projection reads them for all kinds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { field } from "@sdxc/data-model";

import { ROOM_SLUGS } from "~/config/rooms";

/** The providers an outside reference can point into. */
export const EXTERNAL_PROVIDERS = ["anilist", "apple-music"] as const;

/** What an outside reference points at, across providers. */
export const EXTERNAL_TYPES = ["anime", "manga", "song", "album", "playlist"] as const;

/**
 * The filing fields every filed kind carries. A fresh object per call, so no two models
 * share a codec instance.
 */
export function placementFields() {
	return {
		/** The ids of the collection topics the post is filed in, as a JSON array. */
		topics: field.text(),
		/** The room the post belongs to first, overriding its kind's room. */
		room: field.enum(ROOM_SLUGS),
		/** The notebook separator the post is filed behind. */
		section: field.text(),
	};
}

/**
 * The fields tying a post to outside work. The title, address and image are kept beside the
 * id, so the post still says what it is about if the provider disappears.
 */
export function externalReferenceFields() {
	return {
		external_provider: field.enum(EXTERNAL_PROVIDERS),
		external_type: field.enum(EXTERNAL_TYPES),
		external_id: field.text(),
		external_activity_id: field.text(),
		/** The episode or chapter the post is about, as the provider numbers it. */
		external_episode: field.integer(),
		external_title: field.text(),
		external_url: field.url(),
		external_image: field.url(),
		/** Whether the post's content reveals the work's plot, hiding it behind a disclosure. */
		spoilers: field.boolean().default(false),
	};
}

/**
 * The topic ids a post's `topics` meta files it in, in order, repeats and blanks left out; a
 * stored value that is not a JSON array of strings files it nowhere.
 *
 * @param stored The `topics` meta as saved.
 */
export function topicIdsOf(stored: string | undefined): Array<string> {
	if (stored === undefined || stored.trim() === "") return [];
	try {
		let parsed: unknown = JSON.parse(stored);
		if (!Array.isArray(parsed)) return [];
		let ids = parsed.filter((id): id is string => typeof id === "string" && id.trim() !== "");
		return [...new Set(ids.map((id) => id.trim()))];
	} catch {
		return [];
	}
}

/**
 * The `topics` meta for a list of topic ids, or `null` to clear it when the list is empty.
 *
 * @param ids Topic ids in the order the author filed them.
 */
export function serializeTopicIds(ids: ReadonlyArray<string>): string | null {
	let distinct = [...new Set(ids.map((id) => id.trim()).filter(Boolean))];
	return distinct.length === 0 ? null : JSON.stringify(distinct);
}

/** The prefix a membership entry carries in a search projection's tags. */
export const MEMBERSHIP_TAG_PREFIX = "@";

/**
 * The projection tag that files a post in a topic, which the `topic:` filter matches and the
 * visible tags leave out.
 *
 * @param topicId A collection topic's id.
 */
export function membershipTag(topicId: string): string {
	return `${MEMBERSHIP_TAG_PREFIX}${topicId}`;
}

/** Whether a projected tag is a membership entry rather than a tag a reader sees. */
export function isMembershipTag(tag: string): boolean {
	return tag.startsWith(MEMBERSHIP_TAG_PREFIX);
}
