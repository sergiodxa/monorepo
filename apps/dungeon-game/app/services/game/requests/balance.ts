/**
 * The numbers of what the people of the town ask for: how many ask on a day, how far down they send the
 * character, and what each kind of request pays.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The requests of the town. */
export const REQUESTS = {
	/** The chances that a second person asks for something on a day, and a third after them. */
	another: [0.45, 0.3],
	/** How many the character can have under way. */
	most: 3,
	/** The floors asked about, from `above` the deepest one reached to `ahead` of it. */
	above: 2,
	ahead: 1,
	/** The parts asked for, one more every few floors, up to `most`. */
	parts: { count: 2, moreEvery: 15, most: 5 },
	/** What each kind pays, in trips to its floor. */
	pay: { foe: 0.5, bring: 0.35, find: 0.35, meet: 0.4, deliver: 0.3 },
	/** The points of reputation of a promise kept. */
	reputation: 3,
	/** How many of the last requests told wait before they are told again: about two weeks. */
	lately: 21,
} as const;
