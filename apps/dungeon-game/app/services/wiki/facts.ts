/**
 * The numbers the wiki's texts need that the engine works out instead of storing, by the name a text calls
 * them with: `{{facts.bossFloor}}`. A number the engine stores needs no entry here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import {
	FISTS,
	HURT,
	PARRY,
	STAMINA_POTION,
	STONE,
	TYR,
	WEAPONS,
	WEAR,
} from "~/app/services/game/balance";
import { MAX_SCORE, powerFrom } from "~/app/services/game/progress";
import { GODS } from "~/app/services/game/types";
import { DEPTHS } from "~/app/services/game/world/balance";
import { hasBoss, isCity } from "~/app/services/game/world/strata";

/** Every floor above the Abyss. */
const FLOORS = Array.from({ length: DEPTHS.last }, (_, index) => index + 1);

/** The numbers worked out from the engine's, in the units their names say. */
export const FACTS = {
	/** The floor of a stratum where its boss waits. */
	bossFloor: FLOORS.find(hasBoss)!,
	firstCity: FLOORS.find(isCity)!,
	lastCity: FLOORS.filter(isCity).at(-1)!,
	firstAbyss: DEPTHS.last + 1,
	gods: GODS.length,
	/** The points of an attribute that a letter takes. */
	letter: (MAX_SCORE + 1) / 10,
	maxScore: MAX_SCORE,
	/** What a full first level of strength or magic multiplies power by. */
	fullPower: powerFrom(MAX_SCORE),
	/** The hits an iron long sword lands before it breaks. */
	swordHits: 1 / (WEAR.sword * WEAPONS["long-sword"].wear),
	tyrReturns: PARRY.power * TYR.power,
	fists: FISTS,
	brokenGuard: HURT.broken,
	/** The share of the stamina of every action that a stamina potion saves. */
	tirelessSaves: 1 - STAMINA_POTION.cost,
	stoneTime: STONE.time,
} as const;
