/**
 * The numbers of how the town changes with time: what the inn needs to grow, when there is a feast, how the
 * things somebody collects are spread, what counts as a fight worth a comment, who talks about a fall, and the
 * places somebody opens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** How many adventurers brought home safe it takes for the inn to be at each stage. */
export const INN_GUESTS = { closed: 0, repairs: 1, open: 3, lit: 6 } as const;

/** The feasts of the town, in days. */
export const FEAST = {
	/** The day of the first one, and how many days go from one to the next. */
	first: 12,
	every: 16,
	/** How many days before it the board tells of it. */
	told: 4,
	/** The coins put in the pocket of whoever has no room on the belt for a potion. */
	coins: 60,
} as const;

/** The things of one kind somebody collects. */
export const KEEPSAKES = {
	/** The deepest floor the character has reached before anybody asks for them. */
	since: 3,
	/** How many make a set. */
	count: 4,
	/** How many floors above the deepest one reached they may be on. */
	above: 3,
	/** The days from one set to the next, and from a no until it is asked again. */
	rest: 5,
	again: 1,
	/** What a whole set pays, in trips to the last floor one was found on. */
	pay: 0.5,
	/** The points of reputation of a set made whole. */
	reputation: 4,
} as const;

/** The fights the neighbors talk about. */
export const REMARKS = {
	/** The most seconds from the moment the foe wakes that make a fight a quick one. */
	quick: 20,
	/** The days they talk about it for, from the one it happened on. */
	days: 2,
	/** How many of them bring up the same fight. */
	tellers: 2,
} as const;

/** What the town says after a fall. */
export const FALLS = {
	/** How many people have something to say of each one. */
	tellers: 3,
	/** The days they wait to say it, from the one the character wakes up on. */
	days: 3,
	/** How many of the last things said wait before they are said again. */
	lately: 30,
} as const;

/** The places somebody opens in the town after being helped below. */
export const PLACES = {
	/** The days it takes them to get the house ready. */
	after: 3,
} as const;

/** The kitchen. */
export const KITCHEN = {
	/** The share of the price of a healing potion that a dish costs. */
	price: 0.5,
	/** The wounds a dish treats. */
	wounds: 1,
	/** The dishes, by their number, one each day. */
	dishes: [1, 2, 3, 4, 5, 6, 7, 8],
} as const;
