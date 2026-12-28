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
	/**
	 * Where to hit a common kind is known after this many falls at one depth, each run of as many floors as a
	 * stratum has counting on its own. A whole pass of a stratum meets about 30 of a kind. From then on every
	 * hit on it there, whoever lands it, takes this much more life and wears its armor this much more.
	 */
	spots: { falls: 50, harm: 1.5 },
	/** The most beaten foes with a name that are kept, the newest ones. */
	fallen: 30,
	/** What the people of the town tell. */
	told: {
		/** The chance that somebody tells something on a day, that a second one does, and a third. */
		tellers: [0.8, 0.6, 0.35],
		/** The chance that each of them is a neighbor and not an adventurer. */
		neighbor: 0.5,
		/** The chance that what a neighbor tells is wrong. */
		wrong: 1 / 3,
		/** How far below the deepest floor what they tell of lives, and how far above it, in floors. */
		ahead: 5,
		behind: 10,
		/** How far from the floors where a kind lives a neighbor who is wrong sends the character, in floors. */
		astray: { from: 2, to: 4 },
		/**
		 * How much more often a kind comes up while somebody asks for it, while it was never met, and once it
		 * was. Adventurers keep to what is useful.
		 */
		weights: {
			adventurer: { wanted: 10, unmet: 3, met: 1 },
			neighbor: { wanted: 5, unmet: 3, met: 2 },
		},
		/**
		 * The most weaknesses and resistances adventurers tell of each kind, which leaves the rest for fights,
		 * and the most rumors its page has.
		 */
		most: { facts: 1, rumors: 2 },
		/** The share of the rooms of a floor to walk to know that a kind does not live there. */
		walked: 0.75,
	},
} as const;
