/**
 * What the spells of metal are besides their damage: how a chain flies, catches and hauls, and how a magnet
 * draws foes and shots before it closes. Distances are pixels and times are seconds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A nail: the share of the armor of a foe it gets past. */
export const NAIL = { ignores: 0.5 } as const;

/**
 * A chain: how fast its hook flies, how close it passes to a foe to catch it, and how far it goes. A foe it
 * catches is hauled for `hauls` seconds at the most until it is `near`, and stays open for `holds` since it was
 * caught, or stunned for `stun`. `fades` is how long one that caught nobody still shows, and `count` how many leave once multiplied.
 */
export const HOOK = {
	speed: 430,
	radius: 6,
	reach: 125,
	further: 170,
	pulls: 270,
	near: 21,
	hauls: 0.65,
	holds: 0.8,
	stun: 1.5,
	fades: 0.12,
	count: 3,
	spread: 0.4,
} as const;

/**
 * A magnet: how far it reaches, plain and once it reaches further, how far ahead it opens with nobody to open
 * on, and how long it draws. It draws a common foe at `pulls` up to `eye` from its middle, turns a shot by
 * `bends` radians each second, and swallows the ones that come within `swallows`.
 */
export const MAGNET = {
	radius: 66,
	wider: 84,
	ahead: 74,
	time: 1.5,
	pulls: 92,
	eye: 9,
	bends: 22,
	swallows: 12,
} as const;

/** What a magnet reaches as it closes: how far, and what the second time has of the first and waits for. */
export const CLAMP = { radius: 34, wider: 42, share: 0.5, after: 0.7 } as const;
