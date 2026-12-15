/**
 * A generated translation catalog for the benchmarks: the same few hundred messages written
 * in MessageFormat 2 and as their ICU MessageFormat 1 equivalents, with the values each reads,
 * covering plain text, variables, plurals, ordinals, select, nested select and number options.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** One message in both syntaxes, with values that exercise it. */
export interface CatalogEntry {
	kind: MessageKind;
	mf2: string;
	mf1: string;
	values: Record<string, unknown>;
}

/** The shapes of message a catalog mixes. */
export type MessageKind =
	| "text"
	| "variables"
	| "plural"
	| "ordinal"
	| "select"
	| "nested"
	| "number";

/** Nouns that vary the generated messages' text. */
const NOUNS = [
	"message",
	"comment",
	"photo",
	"invoice",
	"follower",
	"reminder",
	"file",
	"review",
	"order",
	"ticket",
	"draft",
	"meeting",
];

/** Verbs that vary the generated messages' text. */
const VERBS = ["shared", "archived", "updated", "deleted", "approved", "pinned", "starred"];

/** Builders for each kind of message, from a noun, a verb and an index. */
const BUILDERS: Record<
	MessageKind,
	(noun: string, verb: string, index: number) => Omit<CatalogEntry, "kind">
> = {
	text: (noun, verb) => ({
		mf2: `Your ${noun} was ${verb} successfully.`,
		mf1: `Your ${noun} was ${verb} successfully.`,
		values: {},
	}),
	variables: (noun, verb, index) => ({
		mf2: `{$user} ${verb} your ${noun} in {$place}.`,
		mf1: `{user} ${verb} your ${noun} in {place}.`,
		values: { user: `Ada ${index}`, place: "Marketing" },
	}),
	plural: (noun, _verb, index) => ({
		mf2: `.input {$count :number}\n.match $count\n0 {{No ${noun}s yet}}\none {{One ${noun}}}\n* {{{$count} ${noun}s}}`,
		mf1: `{count, plural, =0 {No ${noun}s yet} one {One ${noun}} other {# ${noun}s}}`,
		values: { count: (index * 37) % 2_500 },
	}),
	ordinal: (noun, _verb, index) => ({
		mf2: `.input {$place :number select=ordinal}\n.match $place\none {{Your ${noun} is {$place}st in line}}\ntwo {{Your ${noun} is {$place}nd in line}}\nfew {{Your ${noun} is {$place}rd in line}}\n* {{Your ${noun} is {$place}th in line}}`,
		mf1: `{place, selectordinal, one {Your ${noun} is #st in line} two {Your ${noun} is #nd in line} few {Your ${noun} is #rd in line} other {Your ${noun} is #th in line}}`,
		values: { place: (index % 30) + 1 },
	}),
	select: (noun, verb, index) => ({
		mf2: `.input {$gender :string}\n.match $gender\nfemale {{She ${verb} the ${noun}}}\nmale {{He ${verb} the ${noun}}}\n* {{They ${verb} the ${noun}}}`,
		mf1: `{gender, select, female {She ${verb} the ${noun}} male {He ${verb} the ${noun}} other {They ${verb} the ${noun}}}`,
		values: { gender: GENDERS[index % GENDERS.length] },
	}),
	nested: (noun, verb, index) => ({
		mf2: `.input {$gender :string}\n.input {$count :number}\n.match $gender $count\nfemale one {{{$name} ${verb} one ${noun} to her list}}\nfemale * {{{$name} ${verb} {$count} ${noun}s to her list}}\nmale one {{{$name} ${verb} one ${noun} to his list}}\nmale * {{{$name} ${verb} {$count} ${noun}s to his list}}\n* one {{{$name} ${verb} one ${noun} to their list}}\n* * {{{$name} ${verb} {$count} ${noun}s to their list}}`,
		mf1: `{gender, select, female {{count, plural, one {{name} ${verb} one ${noun} to her list} other {{name} ${verb} # ${noun}s to her list}}} male {{count, plural, one {{name} ${verb} one ${noun} to his list} other {{name} ${verb} # ${noun}s to his list}}} other {{count, plural, one {{name} ${verb} one ${noun} to their list} other {{name} ${verb} # ${noun}s to their list}}}}`,
		values: { gender: GENDERS[index % GENDERS.length], count: index % 7, name: `Grace ${index}` },
	}),
	number: (noun, _verb, index) => ({
		mf2: `Your ${noun} total is {$amount :number minimumFractionDigits=2} after {$items :number} items.`,
		mf1: `Your ${noun} total is {amount, number, ::.00} after {items, number} items.`,
		values: { amount: index * 13.7 + 0.5, items: index * 101 },
	}),
};

/** Values of the select messages' selector, one of them matching only the catch-all. */
const GENDERS = ["female", "male", "other"];

/** The kinds in the order a catalog cycles through them. */
export const KINDS: MessageKind[] = [
	"text",
	"text",
	"variables",
	"variables",
	"plural",
	"ordinal",
	"select",
	"nested",
	"number",
];

/**
 * A catalog of `size` messages cycling through {@link KINDS}, each with distinct text, so no
 * library can reuse one message's work for the next.
 */
export function catalog(size: number): CatalogEntry[] {
	let entries: CatalogEntry[] = [];
	for (let index = 0; index < size; index++) {
		let kind = KINDS[index % KINDS.length] ?? "text";
		let noun = `${NOUNS[index % NOUNS.length]}${Math.floor(index / NOUNS.length)}`;
		let verb = VERBS[index % VERBS.length] ?? "shared";
		entries.push({ kind, ...BUILDERS[kind](noun, verb, index) });
	}
	return JSON.parse(JSON.stringify(entries)) as CatalogEntry[];
}

/**
 * `count` value records for one kind of message, varied so selection takes every branch and
 * numbers format at different lengths.
 */
export function valueSets(kind: MessageKind, count: number): Record<string, unknown>[] {
	let sets: Record<string, unknown>[] = [];
	for (let index = 0; index < count; index++)
		sets.push(BUILDERS[kind]("item", "added", index).values);
	return JSON.parse(JSON.stringify(sets)) as Record<string, unknown>[];
}

/** The message of one kind, in both syntaxes, the formatting cases compile once. */
export function message(kind: MessageKind): { mf2: string; mf1: string } {
	let { mf2, mf1 } = BUILDERS[kind]("item", "added", 0);
	return { mf2, mf1 };
}
