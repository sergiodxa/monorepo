/**
 * The drawers of Noor Achterberg's cabinet: one entry per collection, each with its own
 * catalogue prefix, colour and drawer letter, so every page names a collection the same way
 * and every object carries a number a visitor can quote.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Every collection the cabinet keeps, in drawer order. */
export type CollectionId =
	| "photographs"
	| "records"
	| "games"
	| "journeys"
	| "films"
	| "keys"
	| "writing"
	| "workbench"
	| "learning";

/** One drawer of the cabinet: what it holds and how its objects are numbered. */
export interface Collection {
	id: CollectionId;
	label: string;
	/** The drawer's letter on the cabinet front, A to I. */
	drawer: string;
	/** The two letters that open every catalogue number in the drawer, such as `RC`. */
	prefix: string;
	/** What the drawer holds, in one line for the drawer's brass label. */
	holds: string;
	/** Noor's own line on why the drawer exists, shown at the top of its room. */
	aside: string;
}

/** The cabinet's drawers in the order the front page and the header list them. */
export const COLLECTIONS: readonly Collection[] = [
	{
		id: "photographs",
		label: "Photographs",
		drawer: "A",
		prefix: "PH",
		holds: "Albums of half-frame film",
		aside:
			"I shoot a half-frame camera, so every roll is seventy-two pictures and I am never in a hurry.",
	},
	{
		id: "records",
		label: "Records",
		drawer: "B",
		prefix: "RC",
		holds: "The shelf, spine out",
		aside:
			"Tuning pianos all day leaves me with opinions about pitch. These records are where I put them.",
	},
	{
		id: "games",
		label: "Games",
		drawer: "C",
		prefix: "GM",
		holds: "Played, finished, forever",
		aside: "The games I keep coming back to, and the honest number of hours I gave each one.",
	},
	{
		id: "journeys",
		label: "Journeys",
		drawer: "D",
		prefix: "TR",
		holds: "Travel journals, day by day",
		aside: "I write one page a day when I travel, in pencil, and type them up on the train home.",
	},
	{
		id: "films",
		label: "Films",
		drawer: "E",
		prefix: "FM",
		holds: "Recommended, with notes",
		aside: "Films I would press into your hands, with the minute marks I want you to look out for.",
	},
	{
		id: "keys",
		label: "Orphan keys",
		drawer: "F",
		prefix: "KY",
		holds: "Keys without their locks",
		aside:
			"Keys found, inherited or handed to me with no lock attached. Each one opened something once.",
	},
	{
		id: "writing",
		label: "Writing",
		drawer: "G",
		prefix: "WR",
		holds: "Essays, lists and letters",
		aside: "Things I wrote down so I would stop thinking about them. It rarely works.",
	},
	{
		id: "workbench",
		label: "Workbench",
		drawer: "H",
		prefix: "SW",
		holds: "Small software, mostly for me",
		aside: "Programs I wrote to scratch an itch, including the one that catalogues this cabinet.",
	},
	{
		id: "learning",
		label: "Learning",
		drawer: "I",
		prefix: "LN",
		holds: "What I am bad at, for now",
		aside: "The things I am currently a beginner at, kept in the open so I keep at them.",
	},
];

/**
 * The collection an id names.
 *
 * @param id One of the cabinet's collection ids.
 * @returns The drawer's entry; every id has one.
 */
export function collection(id: CollectionId): Collection {
	return COLLECTIONS.find((entry) => entry.id === id) ?? COLLECTIONS[0]!;
}

/**
 * The catalogue number of the nth object in a drawer, as printed on its label.
 *
 * @example catalogueNumber("records", 4) // "RC·004"
 */
export function catalogueNumber(id: CollectionId, index: number): string {
	return `${collection(id).prefix}·${String(index).padStart(3, "0")}`;
}

/** A pointer from one object to another in a different drawer, such as a film's record pairing. */
export interface ObjectRef {
	collection: CollectionId;
	slug: string;
	/** Why the two belong together, in Noor's words. */
	because: string;
}

/**
 * Formats a stored ISO date as the cabinet's labels print it.
 *
 * @example labelDate("2026-03-14") // "14 Mar 2026"
 */
export function labelDate(iso: string): string {
	let date = new Date(`${iso}T12:00:00Z`);
	return date.toLocaleDateString("en-GB", {
		day: "numeric",
		month: "short",
		year: "numeric",
		timeZone: "UTC",
	});
}
