/**
 * What a style of floors gives to the art: its tilesheet with its light, its monsters, and what its detail is
 * drawn with. Each style keeps the three in files of its own, so two of them can be made at the same time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, CreaturePose } from "../creatures/creature";
import type { Animation } from "../spells/effect";
import type { DoorLook } from "../strata/doors";
import type { Stratum } from "../strata/stratum";

/** How the rooms of a style look. */
export interface StyleLook {
	/**
	 * Draws its walls, its floor and its light, with every name a stratum has and any other its detail needs.
	 * Keys and colors are its own; the terrain, the traps and the stairs join later with theirs.
	 */
	draw: () => Stratum;
	/** Its doors; without them it has those of its stratum. */
	door?: DoorLook;
}

/** How a monster of a style looks. */
export interface StyleCreature {
	drawing: CreatureDrawing;
	/** The height of the top of its head over its feet, in units of the game, where its signs go. */
	head: number;
	/** How many drawings it goes through as its own craft moves its phase, for one that changes in a fight. */
	phases?: number;
	/** Whether it is drawn another way without its shield or the weapon it throws. */
	isBared?: boolean;
	/** The effect that gives it away while it waits hidden, when a player can find it. */
	hint?: string;
	/** The effect each thing it throws is drawn with, by the id of the move. */
	thrown?: Readonly<Record<string, string>>;
	/** The pose of each thing it does standing that is not drawn as its attack, by the id of the move. */
	poses?: Readonly<Record<string, CreaturePose>>;
}

/** What the detail of a style and its monsters are drawn with, by name: `mine/cart-x`. */
export type StyleEffects = Readonly<Record<`${string}/${string}`, Animation>>;
