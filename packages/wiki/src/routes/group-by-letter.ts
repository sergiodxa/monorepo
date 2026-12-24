/**
 * Puts the entries of an ordered list under the letter each starts with. The language decides which
 * letters are one: É goes with E, while Ñ has its own heading in Spanish and goes with N in English.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ScreenEntry, ScreenGroup } from "../contracts.js";

/** The heading of names that start with a digit or a symbol. */
const NO_LETTER = "#";

/** An entry and the text that orders it. */
export interface OrderedEntry {
	entry: ScreenEntry;
	/** What the list is ordered by, which is not always its label. */
	order: string;
}

/**
 * @param entries - The entries in the order of the list
 * @param language - The language that ordered them
 * @returns A group per letter, in the order they first appear. Names in Chinese characters, which have no
 *   first letter, come before them in a group with no title.
 */
export function groupByLetter(entries: OrderedEntry[], language: string): ScreenGroup[] {
	let { compare } = new Intl.Collator(language, { sensitivity: "base" });
	let untitled: ScreenGroup = { title: null, entries: [] };
	let groups: { title: string; entries: ScreenEntry[] }[] = [];

	for (let { entry, order } of entries) {
		let letter = letterOf(order, language, compare);
		if (letter === null) {
			untitled.entries.push(entry);
			continue;
		}
		let group = groups.find(({ title }) => title === letter || compare(title, letter) === 0);
		if (group === undefined) groups.push({ title: letter, entries: [entry] });
		else group.entries.push(entry);
	}

	return untitled.entries.length === 0 ? groups : [untitled, ...groups];
}

/** The heading a name goes under, or `null` for one written in a script without letters to order by. */
function letterOf(
	name: string,
	language: string,
	compare: (a: string, b: string) => number,
): string | null {
	let [first = ""] = name.normalize().trim();
	if (/\p{Script=Han}/u.test(first)) return null;
	if (!/\p{L}/u.test(first)) return NO_LETTER;

	let [letter = first] = first.toLocaleUpperCase(language);
	let [base = letter] = letter.normalize("NFD");
	if (/\p{Script=Hangul}/u.test(letter)) return base;
	return compare(base, letter) === 0 ? base : letter;
}
