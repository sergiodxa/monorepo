/**
 * The numbers of the lair of Tiamat: where its door and its stairs are, how large her circle is and how long she sleeps
 * once she falls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The days her circle stays dark once she falls. */
export const RETURNS = 5;

/** The middle of her door in the far wall, by whether a door of the room already takes the middle of it, in pixels. */
export const DOOR = { usual: 160, aside: 104 } as const;

/** Where the character stands after coming up from the lair, in front of its door. */
export const DOORSTEP = 78;

/** The size of the lair in tiles, and the two columns of its near wall where the way in opens. */
export const LAIR_SIZE = { columns: 40, rows: 24, way: [19, 20] } as const;

/** The foot of the stairs in the near wall of the lair, and where the character stands after coming down them. */
export const STAIRS = { x: 320, y: 367, landing: 340 } as const;

/** Her circle: its middle in the lair, and how far its edge reaches across and down, in pixels. */
export const CIRCLE = { x: 320, y: 220, across: 110, down: 20 } as const;

/** Each of her three bars: the life and the protection it has on floor 1, as those of a dragon with a name. */
export const BAR = { life: 11.7, protection: 2.8 } as const;

/** What multiplies her power, and how little of a bar a hit takes, since she waits past every other dragon. */
export const WEIGHT = { might: 2.4, most: 0.055, ailing: 0.02 } as const;

/** Seconds she takes to come out of the circle at the start, after moving it, and each time a bar empties. */
export const RISES = { first: 2.6, again: 1.1, bar: 2.8 } as const;

/** Seconds her heads take to sink, and how many attacks they make before they do, while only they are out. */
export const SINKS = { time: 0.9, after: 4 } as const;

/** Where her circle opens in turn during the first bar, and how far from the character it has to be, in pixels. */
export const OPENINGS = {
	spots: [
		{ x: 320, y: 220 },
		{ x: 190, y: 184 },
		{ x: 452, y: 280 },
		{ x: 452, y: 184 },
		{ x: 190, y: 280 },
	],
	clear: 120,
} as const;

/**
 * Seconds between one attack and the next: with one head at a time, between the two of a pair and after both, and once
 * she is out whole by how many heads are left, from one to five.
 */
export const PAUSES = {
	alone: 1.3,
	pair: { inside: 0.85, after: 1.4 },
	left: [0.35, 0.9, 1.2, 1.5, 1.8],
} as const;

/** How many times longer the last head left stays low after each of its attacks. */
export const LAST_RESTS = 1.35;

/** Seconds a head stays where it struck before it comes down. */
export const STRUCK = 0.4;

/** How fast a head goes from one place to another, in pixels a second. */
export const GLIDE = 330;

/** Her claws: how near they reach past her feet, the blow of each, its share of power and the seconds between them. */
export const CLAWS = {
	near: 34,
	lands: 0.75,
	apart: 0.4,
	radius: 25,
	power: 0.9,
	cooldown: 4.5,
} as const;

/** The room her body takes on the floor, half across and half down, in pixels, and how fast it moves others off. */
export const FEET = {
	bars: [
		{ x: 66, y: 13 },
		{ x: 76, y: 15 },
		{ x: 70, y: 17 },
	],
	side: 84,
	rising: { x: 116, y: 32 },
	clears: 90,
	pushes: 230,
} as const;

/** How she walks: her speed, how near she comes, and how near the walls her feet go, in pixels; any higher, her heads leave the room. */
export const WALK = {
	speed: 26,
	near: 52,
	within: { left: 118, right: 522, top: 184, bottom: 322 },
} as const;

/** How she turns: how far to a side the character has to be, and for how long, in pixels and seconds. */
export const TURN = { side: 96, share: 1.7, after: 0.6 } as const;

/** Seconds a head that falls takes to vanish with its neck. The last one stays, so she sinks into the circle with it. */
export const VANISHES = 0.9;

/** Seconds the circle takes to carry her away once her last head falls. */
export const FALLS = 4.2;

/** What she leaves besides her crystals: a new piece of this rarity or better, and gems, more of them the first time. */
export const PRIZE = { luck: 3.5, least: "epic", gems: { first: 5, again: 2 } } as const;
