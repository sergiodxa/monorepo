/**
 * The numbers every ally shares. Times are seconds, distances are art pixels, life is measured
 * by the power of the hits it takes to end it, and power like the sword's, whose first cut has 1.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** How much less than an ally's own numbers a boss heeds who calls it: 1 would only look at the distance. */
export const BOSS_HEEDS = 0.4;

/** What the one a foe already attacks is worth over the rest, so it does not turn back and forth. */
export const KEEPS_AT = 0.75;

/**
 * How much of the character's magic an ally's hits get, as an exponent of the power of their spells. An ally
 * strikes again and again for the mana of one cast, so it gets much less of it than a spell that lands once.
 */
export const GROWS = 0.1;

/**
 * What training adds to an ally's life, so a character with the magic and the practice of a floor has allies
 * that stand about as many blows there as on the first ones. `magic` is a share for the times the power of
 * their spells has doubled, raised to `bend`, so it is small at first and keeps up with the foes below.
 * `practice` is what the levels of the ally's spell add with no last one, each a little less past `pace`.
 */
export const LASTS = {
	magic: { share: 0.22, bend: 1.6 },
	practice: { gain: 0.22, pace: 5 },
} as const;

/**
 * Seconds before the armor and the shield the character wears answer the same foe again for its blows on
 * allies, all of them together, and the ones it is safe from their stun after coming out of it.
 */
export const ANSWERS = { again: 3, stun: 3 } as const;

/** Seconds an ally takes to rise, is safe after a hit, and staggers when a hit stops it. */
export const ALLY_TIMES = { rise: 0.7, safe: 0.5, stagger: 0.3, bar: 4 } as const;

/**
 * How long allies fight for a character who strikes nobody: seconds they stay whole, and seconds they would
 * last from then on with nobody hitting them. A blow or a spell that reaches a foe starts the count again.
 */
export const ALONE = { grace: 5, lasts: 10 } as const;

/** How far from the character an ally fights, and the speed it goes after them at on foot and on an animal, as shares of its own. */
export const LEASH = { fights: 300, runs: 2, gallops: 2.6, far: 60 } as const;

/** How near the character a foe that has noticed nobody has to be for an ally to start the fight. */
export const STARTS = { near: 150 } as const;

/**
 * The orders to an ally: how far ahead of the character a spot can be, how near one it arrives and fights,
 * the seconds it waits there with nobody to fight, the ones without getting closer before an archer shoots
 * from where it is, and what a foe out of sight counts as further. Under
 * `renews` of its life, a spell that is ready calls it again instead of sending it.
 */
export const ORDERS = {
	far: 120,
	arrives: 10,
	around: 90,
	waits: 4,
	blocked: 0.3,
	unseen: 1000,
	renews: 0.35,
} as const;

/** How near the character an ally waits, and how near them it steps aside. */
export const COMPANY = { near: 30, aside: 15, apart: 17, beside: 24 } as const;

/** When an ally left behind appears beside the character: how far it is, or how long it has been stuck. */
export const CATCHES_UP = { far: 230, stuck: 2.5 } as const;

/** What the effects of a spell that calls an ally are worth on an ally's hit, and on the ally. */
export const ALLY_EFFECTS = {
	push: 1.6,
	/** The foes an arrow goes through before the one that stops it. */
	through: 1,
	/** Seconds a hit that stuns leaves a foe open, and how long the same ally waits to stun again. */
	stun: 0.7,
	stunEvery: 8,
	poison: 3,
	burn: 1.5,
	/** Seconds a foe is slowed. */
	slow: 2,
	/** Seconds a foe is soaked by any hit of one that has learned to. */
	soak: 5,
	/** The second of two leaps in a row: its share of the power and of the wounds, and of the signal. */
	again: { share: 0.6, windup: 0.5 },
	/** What the life of an ally that lasts longer is multiplied by. */
	endure: 1.25,
	/**
	 * What an aura has once its spell improves it: the share of a wound the others still take, and the seconds
	 * a foe stays slowed after leaving it.
	 */
	aura: { wounds: 0.75, slow: 0.4 },
	/** How near the character an ally has to be to take a blow for them, and the seconds until the next one. */
	cover: { near: 60, every: 20, ahead: 12 },
	/** What a hit given back has of the ally's own, in power and in wounds, and how near its owner is. */
	reflect: { share: 0.7, near: 46 },
} as const;

/**
 * How a species becomes an ally when it rises. `cycle` is the seconds between two attacks that make a hit
 * worth the power of the spell, `might` and `sturdy` are the power and the wounds with armor of a common foe,
 * and the ranges keep any species near the rest. `fan` is the share of the extra shots or blows that land.
 */
export const RAISES = {
	cycle: 1.9,
	might: 1.4,
	sturdy: 2.2,
	lives: { from: 0.8, to: 1.35 },
	shares: { from: 0.25, to: 2 },
	speeds: { from: 44, to: 88 },
	/** The share of a hit a shield lets through from the front. */
	shield: 0.65,
	fan: 0.3,
	/** The slowest its shots fly, how near a foe can come, and the furthest it attacks from, in pixels. */
	flies: 130,
	keeps: 60,
	far: 130,
} as const;

/** The magic a hit of an ally teaches the character. */
export const ALLY_EARNS = 2.5;

/**
 * How the double makes a weapon of the character its own: the seconds of its signal and its pause, which grow
 * with those of the weapon's first hit, and the `cycle` in which a hit is worth all of its spell. `covered` is
 * what a shield leaves of a hit from the front, and `arc` the least a blow of it covers, in radians.
 */
export const TWIN = {
	windup: { least: 0.3, each: 0.45 },
	rest: { least: 0.6, each: 1.5 },
	cycle: 1.6,
	covered: 0.65,
	arc: 0.6,
	fists: { time: 0.2, reach: 20, arc: 0.9 },
	bow: {
		reach: 160,
		arc: 0,
		presses: 0,
		windup: 0.55,
		strike: 0.15,
		rest: 0.7,
		share: 0.7,
		shot: { speed: 270, radius: 8, range: 230, spread: 0.1, keeps: 84, holds: true },
	},
} as const;

/**
 * The silk of the giant spider: the seconds it holds a foe, the ones it holds a boss or one that fights
 * alone, and the
 * ones until the same foe can be held whole again.
 */
export const WRAPS = { holds: 1, brief: 0.5, again: 4 } as const;
