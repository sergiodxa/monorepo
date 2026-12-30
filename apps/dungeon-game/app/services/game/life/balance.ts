/**
 * The numbers of how foes live while nobody bothers them: how many rooms have somebody asleep or busy, how a hunt goes,
 * and what it leaves of the winner.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** How often the foes of a room are found asleep or busy, as shares of the rooms that can have it. */
export const LIFE = {
	rooms: 0.24,
	/** The share of those rooms where whoever can sleep does. */
	asleep: 0.5,
	/** How far apart two that talk or share a fire stand, in pixels. */
	beside: 26,
	/** The seconds between two blows of one that practices. */
	practice: 1.7,
} as const;

/** How one foe hunts another. Distances are in pixels, times in seconds and speeds in pixels a second. */
export const HUNT = {
	/** The share of the rooms with a hunter alone, or with only its own kind, where its food is there as well. */
	rooms: 0.3,
	/** How much of its sight a foe has left for the character while it hunts or runs. */
	heeds: 0.45,
	/** The share of its speed each one goes at. */
	chases: 0.8,
	flees: 0.72,
	/** The slowest any of them runs, so a hunt always moves. */
	least: 34,
	/** From how near a hunter leaps, and one that never leaves its place strikes. */
	reach: { leaps: 44, still: 62 },
	signal: 0.42,
	leap: { time: 0.26, speed: 190 },
	/** How near a leap has to pass, and the seconds after it. */
	touch: 20,
	rests: 1.1,
	/** The bites the whole hunt takes, shared out among the food, of which each one stands one at least. */
	bites: 4,
	/** How long the food is thrown back and at what speed. */
	thrown: { time: 0.28, speed: 120 },
	/**
	 * How far the food stays from its hunter: it runs from nearer and comes back from further by some more. It
	 * grows tired, so every second it lets the hunter closer, down to some distance.
	 */
	apart: { from: 62, more: 16, tires: 2.8, least: 22 },
	/** From when a leap that begins near enough always lands, and when both give up. */
	sure: 24,
	ends: 60,
	/** What each blow the food gives back takes from the armor of the hunter, and what is always left of it. */
	wears: 0.14,
	armor: 0.35,
	/** The stamina of the winner, which it does not get back while it eats, and the seconds it eats for. */
	winded: 22,
	meal: 40,
} as const;

/** What hunting one kind a lot does to it. Times are in days. */
export const WILD = {
	/** How many of a kind have to fall for the rest to keep away, and the share of the count each night leaves. */
	many: 30,
	keeps: 0.5,
	/** How long they keep away. */
	lasts: 3,
	/** The share of them that is missing, and how many more of their food come together, up to some. */
	missing: 0.5,
	group: { more: 1, most: 4 },
	/** The chance that their food fills a floor, and the least from one time to the next. */
	forces: 0.6,
	rests: 10,
} as const;
