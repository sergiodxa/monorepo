/**
 * The numbers of the world below: how its floors grow, how much the rule of each stratum is felt, its
 * traps, and how long its bosses stay away. Times are seconds and distances are art pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Floors in a stratum, with one style, up to the last of the five strata, and between two safe zones. */
export const DEPTHS = { stratum: 15, style: 3, last: 75, safeEvery: 5 } as const;

/**
 * The rooms of a floor: the first floor's, one more each floor up to `soon`, then one more every few
 * floors up to `most`; and how wide the grid under them gets.
 */
export const FLOOR = {
	first: 12,
	soon: 16,
	most: 20,
	moreEvery: 4,
	smallGrid: 4,
	grid: 5,
	smallUntil: 2,
} as const;

/** A floor has one loop for this many rooms, as long as it has walls for them. */
export const LOOPS = { every: 5 } as const;

/** The share of the floors with a common room to spare that have one made by hand. */
export const HANDMADE = { chance: 0.4 } as const;

/**
 * The rooms of the floors from when the whole dungeon was caves. Saved playthroughs have their bags and
 * passages in those rooms, so these numbers stay as they are for good.
 */
export const CHARTED = { first: 7, most: 12, smallGrid: 3, grid: 4, smallUntil: 2 } as const;

/**
 * How much the rules are felt, from 0 to 1: at the first floor, at the end of the first stratum and on
 * floor 75. Each floor of the Abyss adds a little more, up to a limit.
 */
export const HARSHNESS = { first: 0.04, near: 0.14, last: 1, perAbyss: 0.004, most: 1.25 } as const;

/** What each rule does at its full harshness. */
export const RULES = {
	/** Caves: the share of the character's light that goes dark. */
	dark: 0.55,
	/** Forest: stamina lost each second while poisoned, and the seconds the spores last. */
	poison: { drain: 26, time: 3 },
	/** Forest: the chance that a foe waits in the undergrowth, at least and at the full harshness. */
	ambush: { least: 0.3, more: 0.5 },
	/** Ruins: the share of speed lost in the water, and how far lightning runs through it. */
	water: { slow: 0.45, reach: 96 },
	/** Forge: what heavy armor adds to the cost of every action. */
	heat: 0.6,
	/** Frozen: the share of stamina recovery lost. */
	cold: 0.5,
} as const;

/** The chance that a room of a wet or wooded stratum has it on its floor, at least and with harshness. */
export const COVER = { least: 0.35, more: 0.45 } as const;

/**
 * The spikes of a hazard room: how long they take to come round, how long the points show before they
 * rise, how long they stay up, and the power of their hit on the first floor.
 */
export const SPIKES = { every: 2.6, warning: 0.5, up: 0.8, power: 1.5 } as const;

/** The arrow slits: the seconds between two arrows, how fast they fly and their power. */
export const SLITS = { every: 2.2, speed: 130, power: 1.1 } as const;

/** What each floor below the first adds to the power of the traps. */
export const TRAP_DEPTH = 0.06;

/** The floors each kind of room is first met on, and the chance of the ones a floor may not have. */
export const ROOMS = {
	hazard: { from: 2, every: 6 },
	quiet: { from: 2, every: 10 },
	nest: { from: 4, chance: 0.6, foes: 6, most: 8 },
	champion: { from: 5, chance: 0.5 },
	shut: { from: 3, chance: 0.2 },
	chest: { chance: 0.6 },
	hall: { underSafe: 0.1 },
} as const;

/** The days a boss stays away after falling, and the most minions that wait with it. */
export const BOSS = { away: 5, minions: 3 } as const;

/**
 * The room of a dragon with a name, in tiles: a screen and a half each way, halfway between the room of any other boss
 * and the lair of Tiamat.
 */
export const DEN = { columns: 30, rows: 18 } as const;

/**
 * How strongly a god favors the character: with nothing but their own blessing, with an offering to
 * that same god, and with an offering to another one, which only trips saved long ago still have.
 */
export const FAVOR = { own: 1, blessed: 1.5, other: 0.5 } as const;

/** What an offering costs, in expeditions, as every other price is measured. */
export const OFFERING = 0.1;

/** The veins of crystal the rules add to a room: the first floor with them, and the most in a room. */
export const VEINS = { from: 4, most: 4 } as const;

/**
 * How the veins of crystal glow, from 0 to 1: how much on floor 1, the floor from which they do whole, the share
 * that never goes out, and the seconds of a turn before and after the door of the Abyss opens.
 */
export const VEIN_GLOW = { least: 0.16, whole: 50, rest: 0.45, turn: 14, awake: 9 } as const;

/** The floor the dungeon starts to be heard on. */
export const HUM_FROM = 31;

/** What the open door does: how much more often outbreaks come. */
export const STIRRED = { outbreaks: 2 } as const;

/**
 * The enormous things: how far they stay from anything to use, in pixels, the shortest wall one that goes from end to
 * end takes, and how many tiles of ice one has to be seen through.
 */
export const ENORMOUS = { clear: 28, span: 12, ice: 12 } as const;

/** How well the Guild has to think of the character to tell each truth, and the floor they have to know. */
export const TRUST = { first: 60, last: 85, floorEvery: 8 } as const;

/**
 * The outlines of the rooms: the share that stay rectangles, that are small, and that take one of the outlines their
 * style prefers; the least thickness of a wall with floor on both sides and the least space for a group, in tiles; and
 * how many times one is tried before the room stays a rectangle.
 */
export const SHAPES = {
	plain: 0.24,
	small: 0.16,
	preferred: 0.75,
	wall: { wide: 2, high: 3 },
	leastRoom: 14,
	tries: 14,
} as const;

/**
 * The rooms of several screens: the most on a floor, the chance that each one is there, the chance that it takes four
 * screens where they fit instead of two, and the most foes that wait in one.
 */
export const LARGE = { most: 4, chance: 0.75, four: 0.7, foes: 9 } as const;

/**
 * The small wrong details: one floor of every few has one, never on the first, one safe zone of each
 * `table` floors has the table, and how far each keeps from whatever is used
 * in its room and from what the style of the floor laid there.
 */
export const ODDITIES = { every: 4, from: 2, table: 35, used: 40, laid: 20 } as const;

/**
 * The statues of the gods below: the share of the rooms with pillars that have one, the share of those with two, how
 * far they stay from anything to use, in pixels, and how many gods had one when the first were left, which are the
 * ones every playthrough begun before then has.
 */
export const IDOLS = { chance: 0.4, pair: 0.3, clear: 40, gods: 21 } as const;
