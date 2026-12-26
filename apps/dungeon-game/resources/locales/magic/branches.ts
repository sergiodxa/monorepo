/**
 * Puts together the texts of every branch of magic. Each branch keeps its own in one file for each
 * language, and the rest of the game reads them as if they were a single list.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The texts of a branch. */
interface BranchTexts {
	name: string;
	/** Each spell: its name, what it is, and what it gains with each of its effects. */
	spells: Readonly<Record<string, object>>;
	/** How to send whoever its spells call, by the kind of ally. */
	send: Readonly<Record<string, string>>;
}

/** The texts of the branches by name. */
type Texts = Readonly<Record<string, BranchTexts>>;

/** All the members of a union at once. */
type Joined<Union> = (Union extends unknown ? (one: Union) => void : never) extends (
	all: infer All,
) => void
	? All
	: never;

/** Joins one part of every branch. */
function joined<Part>(parts: ReadonlyArray<object>): Part {
	return Object.assign({}, ...parts) as Part;
}

/** The name of each branch. */
export function elementsOf<Branches extends Texts>(
	branches: Branches,
): { [Element in keyof Branches]: string } {
	return joined(Object.entries(branches).map(([element, { name }]) => ({ [element]: name })));
}

/** The texts of the spells of every branch. */
export function spellsOf<Branches extends Texts>(
	branches: Branches,
): Joined<Branches[keyof Branches]["spells"]> {
	return joined(Object.values(branches).map(({ spells }) => spells));
}

/** How to send each kind of ally. */
export function sendsOf<Branches extends Texts>(
	branches: Branches,
): Joined<Branches[keyof Branches]["send"]> {
	return joined(Object.values(branches).map(({ send }) => send));
}
