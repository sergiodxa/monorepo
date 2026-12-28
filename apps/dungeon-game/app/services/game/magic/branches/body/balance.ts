/**
 * The numbers of what the spells of the body do. Times are seconds and distances are art pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The second fist of a one-two: how long after the first it leaves, and its share of the power. */
export const JAB = { after: 0.24, share: 0.55 } as const;

/**
 * Hard skin: how long it stays, before and after it lasts longer, what is left of the power of a hit before the
 * spell grows, the stamina each one gives back, how near whoever hit has to be to hurt their hand, and the
 * seconds until the same foe can again.
 */
export const SKIN = {
	time: 8,
	longer: 11,
	takes: 0.6,
	stamina: 12,
	near: 46,
	again: 3,
} as const;

/**
 * Frenzy: how long it stays, before and after it lasts longer, what multiplies the speed of the blows of a weapon and
 * those of the fists, the share of the stamina they still spend, how much further they reach, and the share of
 * the last blow of a chain that the foes around get.
 */
export const FRENZY = {
	time: 8,
	longer: 11,
	pace: 1.3,
	boxing: 1.45,
	cost: 0.6,
	reach: 1.3,
	quake: 0.5,
} as const;
