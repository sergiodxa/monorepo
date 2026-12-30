/**
 * Where everything of the feast goes in the square: its tables, the poles of its lanterns and the people
 * around them, in tiles. The street through the middle stays free.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The tables, by the first of the three tiles each takes. The street between them stays free. */
export const FEAST_TABLES = [
	{ column: 27, row: 18 },
	{ column: 33, row: 18 },
] as const;

/** The poles the lanterns hang from, in the order the string goes through them. */
export const FEAST_POLES = [
	{ column: 23, row: 16 },
	{ column: 29, row: 16 },
	{ column: 33, row: 16 },
	{ column: 39, row: 16 },
] as const;

/** Where people stand at the feast, in tiles, the closest places to the tables first. */
export const FEAST_PLACES = [
	{ column: 27, row: 17 },
	{ column: 35, row: 17 },
	{ column: 25, row: 19 },
	{ column: 37, row: 19 },
	{ column: 29, row: 17 },
	{ column: 33, row: 17 },
	{ column: 29, row: 20 },
	{ column: 33, row: 20 },
	{ column: 25, row: 17 },
	{ column: 34, row: 17 },
	{ column: 24, row: 22 },
	{ column: 37, row: 22 },
	{ column: 28, row: 23 },
	{ column: 34, row: 23 },
] as const;
