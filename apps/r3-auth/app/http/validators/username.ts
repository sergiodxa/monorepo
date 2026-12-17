/**
 * Schemas for a username, shared by the check of the one someone is typing and by every form that
 * saves one, so a name that is said to be free is a name that can be saved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import { isUsername, normalizeUsername } from "~/app/services/username";

/** Most characters a display name may have, so it fits the pages that show it. */
export const NAME_MAX_LENGTH = 80;

/**
 * A username as it is saved, in lowercase and only of characters an address can carry.
 *
 * @param current - The account's own username, accepted as it is so a name older than the rule stays until it changes.
 */
export function usernameSchema(current?: string) {
	return s
		.string()
		.transform((value) => (value.trim() === current ? current : normalizeUsername(value)))
		.refine((value) => value === current || isUsername(value), "Invalid username");
}

/** A username to look up, where a name that could not be saved is refused. */
export function usernameQuerySchema(current: string) {
	return s.object({ username: usernameSchema(current) });
}

/** The username a path names, exactly as stored. */
export const UsernameParamsSchema = s.object({ username: s.string() });
