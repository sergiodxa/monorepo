/**
 * The letter that stands for a person where their picture would be. It is the first one of the
 * name as they wrote it, since nothing in a name says which of its words are given names and
 * which are surnames, or which come first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Splits text into the characters a reader sees, so an accent or an emoji stays whole. */
const GRAPHEMES = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/** The columns a person is named by. */
type Named = { display_name: string; username: string };

/**
 * The first character a reader sees, or an empty string for blank text. It keeps the case it was
 * typed in, since an upper case made without knowing the language can be another letter.
 */
function firstLetter(name: string): string {
	let [first] = GRAPHEMES.segment(name.trim());
	return first?.segment ?? "";
}

/** The letter of a person's display name, or of their username when it is blank. */
export function personLetter(person: Named): string {
	return firstLetter(person.display_name) || firstLetter(person.username);
}

/**
 * The letter drawn on a person's default picture: that of the name they gave, or none while
 * their username still stands in for it.
 */
export function drawnLetter(person: Named): string {
	return person.display_name === person.username ? "" : firstLetter(person.display_name);
}
