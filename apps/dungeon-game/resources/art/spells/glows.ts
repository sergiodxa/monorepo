/**
 * The color each branch of magic leaves on what it lights. Every spell opens the dark the same way, so
 * its color is what tells one branch from another from across a room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellElement } from "~/app/services/game/magic/spells";

/** A light by its rings, from the middle: how far each reaches and how strong it is, and its color. */
export interface Glow {
	rings: Array<[radius: number, strength: number]>;
	tint: string;
}

/** A light as wide as a campfire's, with a color of its own. */
function wide(tint: string, strength = 1): Glow {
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
const COLD: Glow = {
	rings: [
		[9, 0.24],
		[18, 0.14],
		[30, 0.07],
	],
	tint: "#58c8ff",
};

/** The light of each branch; the one of earth is dim, since stone barely shines. */
export const SPELL_GLOWS: Readonly<Record<SpellElement, Glow>> = {
	fire: {
		rings: [
			[22, 0.3],
			[40, 0.2],
			[60, 0.13],
			[80, 0.06],
		],
		tint: "#ff9a3c",
	},
	ice: COLD,
	lightning: COLD,
	wind: wide("#60e0a0", 0.7),
	earth: wide("#c08850", 0.6),
	light: wide("#fff0b8", 1.3),
	darkness: wide("#a040e0", 0.8),
	necromancy: wide("#40e0b0", 0.8),
};
