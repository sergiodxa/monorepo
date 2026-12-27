/**
 * What every style does step by step, each looked up when it is needed, so its file can use the whole engine.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FoeSpecies } from "../types";
import type { NewStyleId, StyleId } from "../world/types";

import type { MonsterCraft, StyleCraft } from "./craft";
import type { StyleSpecies } from "./species";

import { BRONZE_CRAFT } from "./bronze/craft";
import { CRYPT_CRAFT } from "./crypt/craft";
import { LABYRINTH_CRAFT } from "./labyrinth/craft";
import { LAIR_CRAFT } from "./lair/craft";
import { LOOM_CRAFT } from "./loom/craft";
import { MARSH_CRAFT } from "./marsh/craft";
import { MINE_CRAFT } from "./mine/craft";
import { REEF_CRAFT } from "./reef/craft";
import { RIVERS_CRAFT } from "./rivers/craft";
import { TEMPLE_CRAFT } from "./temple/craft";

/** What each style does. */
const CRAFTS: Readonly<Record<NewStyleId, () => StyleCraft>> = {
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
