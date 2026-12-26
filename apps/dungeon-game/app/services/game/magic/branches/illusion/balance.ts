/**
 * The numbers of the illusions: how long the character goes unseen and what the hit out of it is worth, and
 * how a confused foe behaves. They live here so the branch, the engine and the wiki read the same ones.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * The invisibility: its seconds, what they are multiplied by once it endures, and the seconds a foe goes on
 * without seeing the character each time it loses them, and `gropes` the ones after the hit that ends it. `sentry` is the share of its sight left to whoever
 * guards a prize, and `stun` the seconds the first hit leaves a foe open once it stuns.
 */
export const VEIL = {
	time: 7,
	endures: 1.35,
	loses: 0.2,
	gropes: 2.5,
	sentry: 0.6,
	stun: 1.2,
} as const;

/**
 * The confusion, in pixels, seconds and shares of its power. The place `stays` a moment, or a while once it has an
 * area; `dizzy` is how long it leaves its foes stunned as it ends. A great foe only stops for `hesitates`, below what
 * opens a boss, and never again until `steady` seconds have passed.
 */
export const CONFUSION = {
	radius: 46,
	/** Its radius once it has grown. */
	wider: 62,
	/** How far ahead it opens. */
	ahead: 70,
	/** The seconds a foe is confused, and what they are multiplied by once it endures. */
	time: 6,
	endures: 1.3,
	/** How far a confused foe looks for another one. */
	sees: 200,
	/** The shares of the power and of the wounds that its own touch has. */
	touch: 0.5,
	bite: 0.2,
	stays: { plain: 0.3, area: 5 },
	dizzy: 1.2,
	hesitates: 1.1,
	steady: 12,
} as const;
