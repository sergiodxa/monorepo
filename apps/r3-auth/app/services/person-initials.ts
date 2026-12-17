/**
 * The one or two characters that stand for a person where their picture would be, cut by
 * grapheme so a letter with its accents or an emoji stays whole.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { initials } from "@sdxc/strings";

/** Splits text into the characters a reader sees. */
const GRAPHEMES = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/** The first character a reader sees, or an empty string for blank text. */
function firstCharacter(text: string): string {
	let [first] = GRAPHEMES.segment(text.trim());
	return first?.segment ?? "";
}

/**
 * Up to two initials from the display name. A name without words, such as an emoji, gives its
 * first character, and a blank one leaves the username to answer.
 *
 * @example personInitials({ display_name: "Ada Lovelace", username: "ada" }); // "AL"
 */
export function personInitials(person: { display_name: string; username: string }): string {
	for (let name of [person.display_name, person.username]) {
		let found = initials(name) || firstCharacter(name);
		if (found) return found;
	}
	return "";
}
