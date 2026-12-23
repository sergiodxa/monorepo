/**
 * What the site does with bad language in comments: a swear word shows masked to every reader,
 * and a slur or a call to self-harm makes the comment wait for the author. Comments keep the text
 * as written, so its writer can edit it and a change of words reaches old comments.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createProfanityFilter } from "@sdxc/profanity";
import { ENGLISH } from "@sdxc/profanity/en";
import { SPANISH } from "@sdxc/profanity/es";

/** The languages readers comment in. */
const FILTER = createProfanityFilter({ lists: [ENGLISH, SPANISH] });

/**
 * A comment as readers see it, on the page and in emails to them.
 *
 * @param body The comment as written.
 */
export function maskLanguage(body: string): string {
	return FILTER.mask(body);
}

/**
 * Whether a comment holds a slur or tells someone to hurt themselves.
 *
 * @param body The comment as written.
 */
export function isAbusive(body: string): boolean {
	return FILTER.find(body).some((match) => match.kind === "abuse");
}
