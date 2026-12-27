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

/** The neighbors who ask to be taken to a floor. */
export const ESCORTS = {
	/**
	 * Whether anybody asks yet. It opens once somebody can walk beside the character below, since a request
	 * nobody can finish would only cost coins and trust.
	 */
	areOpen: false,
	/** The deepest floor the character has reached before anybody trusts them with it. */
	since: 3,
	/** The most floors below the deepest one reached that they want to go. */
	ahead: 2,
	/** The chance that somebody asks on a day, while nobody is being taken. */
	chance: 0.25,
	/** What it pays, in trips to its floor: more than any other request. */
	pay: 0.9,
	/** The points of reputation lost when the Guild has to carry them home. */
	hurt: -2,
} as const;
