/**
 * The numbers of what the spells of protection leave: a shield of light, a wall of shields and the gaze that turns
 * to stone. The ones of each cast are in the spells.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * The barrier: the seconds it stands, before and after it lasts longer, how many hits it stops, how far
 * ahead it opens and the reach of its shove, the cosine of half of the arc it covers, and how near a foe has to strike from to feel it.
 * `answers` is the share of its power that goes back to it once it does, and `bite` the wounds.
 */
export const BARRIER = {
	time: 2.8,
	longer: 4,
	stops: 4,
	ahead: 18,
	radius: 30,
	front: 0.35,
	near: 50,
	shove: 170,
	answers: 0.6,
	bite: 0.3,
} as const;

/** A shot sent back: how much faster it flies, and the share of the power and the wounds of its spell. */
export const RETURNS = { speed: 1.3, power: 1, bite: 0.7 } as const;

/**
 * The wall of shields: half of its length, before and after it grows, half of its thickness, how far ahead it
 * rises and how short of a foe, its seconds, before and after they are more, and how near its middle line it
 * strikes as it rises. A blow from within `near` stays on its side, and its time runs `strains` times faster
 * for each great foe right by it.
 */
export const SHIELDS = {
	half: 44,
	longer: 62,
	thick: 7,
	ahead: 32,
	short: 14,
	time: 7,
	lasting: 10,
	lands: 20,
	near: 60,
	strains: 3,
} as const;

/**
 * The gaze: the places it looks at one after another, each further and wider, of which it sees the last once
 * it reaches further. Then the seconds a foe is made of stone, before and after they are more, and the ones
 * it is safe from it afterwards. `heavy` is what a heavy blow on stone is multiplied by, `shards` how far the
 * pieces reach with a share of its power, and `slows` the seconds somebody stays slowed after it.
 */
export const GAZE = {
	places: [
		{ ahead: 24, radius: 18 },
		{ ahead: 54, radius: 28 },
		{ ahead: 92, radius: 38 },
		{ ahead: 134, radius: 46 },
	],
	time: 3,
	longer: 4.2,
	safe: 7,
	heavy: 1.6,
	shards: { radius: 48, share: 0.6, bite: 0.5 },
	slows: 2,
} as const;
