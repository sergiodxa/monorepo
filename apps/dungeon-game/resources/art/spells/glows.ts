/**
 * The light magic leaves around it. Every spell opens the dark the same way, so its color is what tells
 * one branch from another from across a room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A light by its rings, from the middle: how far each reaches and how strong it is, and its color. */
export interface Glow {
	rings: Array<[radius: number, strength: number]>;
	tint: string;
}

/** A light as wide as a campfire's, with a color of its own. */
export function wide(tint: string, strength = 1): Glow {
	return {
		rings: [
			[22, 0.26 * strength],
			[40, 0.17 * strength],
			[60, 0.1 * strength],
			[80, 0.05 * strength],
		],
		tint,
	};
}

/** The light of a crystal, close and cold, which ice and lightning share. */
export const COLD: Glow = {
	rings: [
		[9, 0.24],
		[18, 0.14],
		[30, 0.07],
	],
	tint: "#58c8ff",
};
