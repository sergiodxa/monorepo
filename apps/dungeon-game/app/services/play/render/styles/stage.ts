/**
 * How the detail of a style takes part in a frame and in what is heard. Every part is optional, and all of
 * them read the same detail the engine steps, by the seconds the character has been in the room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { Foe, Room, Vector } from "~/app/services/game/types";

import type { Sound } from "../../event-sounds";
import type { SpellLight } from "../magic/drawing";
import type { Brush, Scene, Standing } from "../scene";

/** The detail of a room at a moment. */
export interface Shown<Laid> {
	laid: Laid;
	/** The numbers of the things already used on this trip. */
	spent: ReadonlyArray<number>;
	/** Seconds the character has been in the room; zero in a room they are not in. */
	clock: number;
	room: Room;
	scene: Scene;
	/** Draws a tile of the style by its upper left corner. */
	put: (tile: string, at: Vector) => void;
}

/** What is heard between two frames. */
export interface Heard<Laid> {
	laid: Laid;
	spent: ReadonlyArray<number>;
	from: number;
	to: number;
}

/** What a style draws and sounds like in a room, besides its tiles. */
export interface StyleStage<Laid extends object = object> {
	/** Draws what lies flat on the floor, under everything. */
	ground?(brush: Brush, shown: Shown<Laid>): void;
	/** What stands on the floor or moves over it, each at its turn. */
	standing?(brush: Brush, shown: Shown<Laid>): Standing[];
	/** Draws over the dark what has to be read at a glance: the warning of what is about to happen. */
	signs?(brush: Brush, shown: Shown<Laid>): void;
	/**
	 * Draws over a foe of any species what the monsters of the style do with it or put on it, in every room and at
	 * its turn: a tongue, a thread, the silk around it.
	 */
	over?(brush: Brush, scene: Scene, foe: Foe): void;
	/** Draws over the dark what a foe of any species shows that has to be read at a glance, in every room. */
	tells?(brush: Brush, scene: Scene, foe: Foe): void;
	/** What gives light. */
	lights?(shown: Omit<Shown<Laid>, "put">): SpellLight[];
	/** The sounds of what happened since the last frame, each with its volume at the character's ears. */
	hear?(game: Game, heard: Heard<Laid>): Sound[];
	/** The sounds it can make, which are kept ready. */
	sounds?: ReadonlyArray<Sound[0]>;
}
