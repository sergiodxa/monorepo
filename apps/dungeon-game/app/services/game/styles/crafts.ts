/**
 * What every style does step by step, each looked up when it is needed, so its file can use the whole engine.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hit } from "../combat";
import type { Game } from "../engine";
import type { Foe, FoeSpecies } from "../types";
import type { NewStyleId, StyleId } from "../world/types";

import type { MonsterCraft, StyleCraft } from "./craft";
import type { StyleSpecies } from "./species";

import { BRONZE_CRAFT } from "./bronze/craft";
import { CAVES_CRAFT } from "./caves/craft";
import { CRYPT_CRAFT } from "./crypt/craft";
import { LABYRINTH_CRAFT } from "./labyrinth/craft";
import { LAIR_CRAFT } from "./lair/craft";
import { LOOM_CRAFT } from "./loom/craft";
import { MARSH_CRAFT } from "./marsh/craft";
import { MINE_CRAFT } from "./mine/craft";
import { REEF_CRAFT } from "./reef/craft";
import { RIVERS_CRAFT } from "./rivers/craft";
import { TEMPLE_CRAFT } from "./temple/craft";
import { WILD_CRAFT } from "./wild/craft";

/** What each style does, what the monsters of each stratum outside them do, and what those of no stratum do. */
const CRAFTS: Readonly<Record<NewStyleId | "caves" | "wild", () => StyleCraft>> = {
	mine: () => MINE_CRAFT,
	labyrinth: () => LABYRINTH_CRAFT,
	marsh: () => MARSH_CRAFT,
	loom: () => LOOM_CRAFT,
	temple: () => TEMPLE_CRAFT,
	reef: () => REEF_CRAFT,
	rivers: () => RIVERS_CRAFT,
	bronze: () => BRONZE_CRAFT,
	crypt: () => CRYPT_CRAFT,
	lair: () => LAIR_CRAFT,
	caves: () => CAVES_CRAFT,
	wild: () => WILD_CRAFT,
};

/** What a style does, or null for the look a stratum always had. */
export function craftNamed(id: StyleId): StyleCraft | null {
	let known: Partial<Record<StyleId, () => StyleCraft>> = CRAFTS;
	return known[id]?.() ?? null;
}

/** What each monster does on its own, gathered from every style the first time one is asked for. */
let known: Partial<Record<FoeSpecies, MonsterCraft>> | null = null;

/** What a species does that no other one does, or null for most. */
export function craftOf(species: FoeSpecies): MonsterCraft | null {
	known ??= Object.assign(
		{},
		...Object.values(CRAFTS).map((craft): Partial<Record<StyleSpecies, MonsterCraft>> => {
			return craft().monsters ?? {};
		}),
	) as Partial<Record<FoeSpecies, MonsterCraft>>;
	return known[species] ?? null;
}

/** What is left of a hit after everything the monsters of any style have put on a foe, or null when they stop it. */
export function guardedHit(game: Game, foe: Foe, hit: Hit): Hit | null {
	let left: Hit | null = hit;
	for (let craft of Object.values(CRAFTS)) {
		let own = craft();
		if (left !== null && own.guard !== undefined) left = own.guard(game, foe, left);
	}
	return left;
}
