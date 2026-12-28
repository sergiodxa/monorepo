/**
 * What a style does while the character is in one of its rooms: its detail step by step, what a blow does to
 * the things it laid, and what each of its monsters does that no other one does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hit } from "../combat";
import type { DamageType } from "../damage";
import type { Game } from "../engine";
import type { Foe, Vector } from "../types";

import type { StyleSpecies } from "./species";

/** A step of a room with a detail. */
export interface DetailStep<Laid> {
	laid: Laid;
	/** The numbers of the things already used on this trip, which a save keeps. */
	spent: number[];
	/** Seconds the character has been in the room, before the step and after it. */
	from: number;
	to: number;
	seconds: number;
}

/** A blow, an arrow or a spell passing over a room. */
export interface Touch {
	/** Whether it reaches a point of the room. */
	covers: (at: Vector) => boolean;
	damage: DamageType | undefined;
	/** Whether a foe made it. */
	isFoe: boolean;
}

/** What a monster does on its own, besides the attacks its file declares. */
export interface MonsterCraft {
	/** Runs before the monster acts; answering true keeps it from doing anything else in this step. */
	step?(game: Game, foe: Foe, seconds: number): boolean;
	/** Changes a hit about to land on it, or answers null when nothing of it does. */
	take?(game: Game, foe: Foe, hit: Hit): Hit | null;
	/** Runs when the character comes into its room, however long they were away. */
	meet?(game: Game, foe: Foe): void;
	/** Runs once it has fallen and is out of the room. */
	fall?(game: Game, foe: Foe): void;
}

/** What a style does. */
export interface StyleCraft<Laid extends object = object> {
	/** Advances the detail of the room the character is in. */
	step?(game: Game, step: DetailStep<Laid>): void;
	/** Lands a blow on the things of the detail. The same blow asks on every step it lasts. */
	touch?(game: Game, step: Pick<DetailStep<Laid>, "laid" | "spent">, touch: Touch): void;
	monsters?: Partial<Record<StyleSpecies, MonsterCraft>>;
	/** What its monsters have put on a foe of any species: the hit as it goes through, or null when it stops there. */
	guard?(game: Game, foe: Foe, hit: Hit): Hit | null;
}
