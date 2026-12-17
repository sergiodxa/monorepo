/**
 * The shape of a username: lowercase letters, digits and dashes, so one can be part of an address
 * as it is and two people never hold names that differ only in capitals. An account whose name was
 * saved before this rule keeps it until it changes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Most characters a username may have. */
export const USERNAME_MAX_LENGTH = 80;

/** Letters and digits, with single dashes only between them. */
const USERNAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Whether a name can be somebody's new username. */
export function isUsername(value: string): boolean {
	return value.length <= USERNAME_MAX_LENGTH && USERNAME.test(value);
}

/** A typed name as it is saved: without the space around it, and in lowercase. */
export function normalizeUsername(value: string): string {
	return value.trim().toLowerCase();
}

/**
 * The username a name from elsewhere becomes: every run of other characters turns into one dash.
 * It is blank when nothing usable is left.
 *
 * @example toUsername("Jane.Doe_news"); // "jane-doe-news"
 */
export function toUsername(value: string): string {
	return value
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.slice(0, USERNAME_MAX_LENGTH)
		.replace(/^-+|-+$/g, "");
}
