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

import { KING_CRAFTS } from "../kings/court";
import { HEAD_CRAFTS } from "../tiamat/fight";

import type { MonsterCraft, StyleCraft } from "./craft";
import type { StyleSpecies } from "./species";

import { AERIE_CRAFT } from "./aerie/craft";
import { BRONZE_CRAFT } from "./bronze/craft";
import { BURROW_CRAFT } from "./burrow/craft";
import { CASTLE_CRAFT } from "./castle/craft";
import { CATACOMBS_CRAFT } from "./catacombs/craft";
import { CAVES_CRAFT } from "./caves/craft";
import { CRYPT_CRAFT } from "./crypt/craft";
import { DRAGONS_CRAFT } from "./dragons/craft";
import { ELEMENTALS_CRAFT } from "./elementals/craft";
import { FORTRESS_CRAFT } from "./fortress/craft";
import { GARDEN_CRAFT } from "./garden/craft";
import { GATE_CRAFT } from "./gate/craft";
import { GHOSTS_CRAFT } from "./ghosts/craft";
import { GOLEMS_CRAFT } from "./golems/craft";
import { LABYRINTH_CRAFT } from "./labyrinth/craft";
import { LAIR_CRAFT } from "./lair/craft";
import { LOOM_CRAFT } from "./loom/craft";
import { MARSH_CRAFT } from "./marsh/craft";
import { MINE_CRAFT } from "./mine/craft";
import { MOUNTAIN_CRAFT } from "./mountain/craft";
import { REEF_CRAFT } from "./reef/craft";
import { RIVERS_CRAFT } from "./rivers/craft";
import { SERPENTS_CRAFT } from "./serpents/craft";
import { SLIMES_CRAFT } from "./slimes/craft";
import { SWAMP_CRAFT } from "./swamp/craft";
import { TEMPLE_CRAFT } from "./temple/craft";
import { TRADES_CRAFT } from "./trades/craft";
import { WILD_CRAFT } from "./wild/craft";

/** What each style does, what the monsters of each stratum outside them do, and what those of no stratum do. */
const CRAFTS: Readonly<
	Record<
		NewStyleId | "caves" | "elementals" | "golems" | "ghosts" | "trades" | "slimes" | "wild",
		() => StyleCraft
	>
> = {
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
	mountain: () => MOUNTAIN_CRAFT,
	castle: () => CASTLE_CRAFT,
	gate: () => GATE_CRAFT,
	fortress: () => FORTRESS_CRAFT,
	serpents: () => SERPENTS_CRAFT,
	swamp: () => SWAMP_CRAFT,
	aerie: () => AERIE_CRAFT,
	garden: () => GARDEN_CRAFT,
	catacombs: () => CATACOMBS_CRAFT,
	burrow: () => BURROW_CRAFT,
	dragons: () => DRAGONS_CRAFT,
	caves: () => CAVES_CRAFT,
	wild: () => WILD_CRAFT,
	slimes: () => SLIMES_CRAFT,
	elementals: () => ELEMENTALS_CRAFT,
	golems: () => GOLEMS_CRAFT,
	ghosts: () => GHOSTS_CRAFT,
	trades: () => TRADES_CRAFT,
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
		KING_CRAFTS,
		HEAD_CRAFTS,
	) as Partial<Record<FoeSpecies, MonsterCraft>>;
	return known[species] ?? null;
}

/** What is left of a hit on the character after what the foe that lands it has to say, or null for nothing. */
export function landedHit(game: Game, hit: Hit): Hit | null {
	let { by } = hit;
	if (by?.by !== "foe") return hit;
	let craft = craftOf(by.species);
	let foe = game.room.foes.find(({ id }) => id === by.id);
	return craft?.land === undefined || foe === undefined ? hit : craft.land(game, foe, hit);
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
