/**
 * How fast the bestiary fills in. It is counted in falls: a common foe is known after an ordinary amount of
 * fights, and whoever is met alone or rarely after very few.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export const BESTIARY = {
	/** How many falls the one of a champion, a rival or a foe asked about counts as. */
	champion: 3,
	/** The falls after which each part of what a foe is becomes known, by how often it is met. */
	learns: {
		common: { weak: 5, first: 12, second: 20 },
		lone: { weak: 1, first: 1, second: 2 },
		boss: { weak: 1, first: 1, immune: 2, second: 3 },
	},
	/** The most beaten foes with a name that are kept, the newest ones. */
	fallen: 30,
} as const;
