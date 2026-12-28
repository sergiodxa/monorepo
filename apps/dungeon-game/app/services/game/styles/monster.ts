/**
 * Everything the engine asks about a monster, so one that comes with a style is declared in a single file
 * and every list of the game reads it from there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Species } from "../foes/species";
import type { Trait } from "../foes/traits";
import type { MissionKind } from "../growth/missions";
import type { Shape } from "../loot";
import type { NameKind } from "../rivals/names";
import type { PartKind } from "../types";
import type { Nature } from "../weaknesses";
import type { Ground } from "../world/types";

/** What a monster is. */
export interface Monster {
	/** How it moves and fights, in the numbers of floor 1. */
	species: Species;
	/** What it is weak to and what it resists. */
	nature: Nature;
	/** The part of its body it leaves, and what it is seen fighting with. */
	spoils: { part?: PartKind; arms?: ReadonlyArray<Shape> };
	/** The kind of creature a rival of its species is named as. */
	named: NameKind;
	/** Whether it never touches the ground, so nothing on it slows or hurts it. */
	flies?: boolean;
	/** Whether it got up after dying, which some gods and their missions look for. */
	isUndead?: boolean;
	/**
	 * Whether it belongs to no stratum: it turns up on any floor by a rule of its own, or only in the Abyss. The one of
	 * its species then only says where a guide would list it.
	 */
	roams?: "anywhere" | "abyss";
	/** The ground it waits on where a room has some; plain floor for most. */
	habitat?: Ground;
	/**
	 * The missions it is chosen for before any of its floor: `UPRIGHT` for one that walks, hides nowhere and
	 * carries no shield, and any other by its name.
	 */
	missions?: ReadonlyArray<MissionKind | "upright">;
	/** The traits no champion of its species wears, because they would undo how it fights. */
	avoids?: ReadonlyArray<Trait>;
}

/** Declares a monster. */
export function defineMonster(monster: Monster): Monster {
	return monster;
}
