/**
 * The veteran of each floor: who it is and how strong. The seed decides everything about one with chance of
 * its own, so it is the same on every trip and the rest of its floor stays as it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { RankPower } from "../rivals/balance";
import type { Rank, Rival } from "../rivals/state";
import type { Progress } from "../types";

import { pickTraits, traitsOn } from "../foes/traits";
import { oldNameFor } from "../rivals/names";
import { canBeRival } from "../rivals/state";
import { pickTitle, placeOf } from "../rivals/titles";
import { speciesIn } from "../stirring";
import { isCity, isThreshold } from "../world/strata";

import type { Veteran } from "./state";

import { VETERANS } from "./balance";

/** The luck of the veteran of a floor. */
export function luckOf(seed: number, floor: number): SeededRandom {
	return createRandom(seed).derive(`veteran-${floor}`);
}

/** How likely a floor is to have a veteran, from 0 to 1. */
export function chanceOn(floor: number): number {
	let { from, to } = VETERANS.chance;
	if (floor < from.floor || isCity(floor) || isThreshold(floor)) return 0;
	if (floor >= VETERANS.always) return 1;
	let way = Math.min(1, (floor - from.floor) / (to.floor - from.floor));
	return from.share + (to.share - from.share) * way;
}

/** The veteran the seed gives a floor, whatever became of it, or null for a floor that never had one. */
export function veteranOf(
	seed: number,
	progress: Pick<Progress, "world">,
	floor: number,
): Veteran | null {
	let random = luckOf(seed, floor);
	let chance = chanceOn(floor);
	if (chance === 0 || !random.bool(chance)) return null;
	let kinds = speciesIn(seed, progress)(floor).filter(canBeRival);
	if (kinds.length === 0) return null;
	let species = random.derive("species").pick(kinds);
	let id = `veteran-${floor}`;
	let deeds = { god: null, place: placeOf(seed, floor, progress), goods: null };
	return {
		id,
		name: oldNameFor(createRandom(seed).derive("veterans"), species, floor),
		title: pickTitle({ seed, name: id }, "old", { deeds }),
		species,
		floor,
		traits: pickTraits(random.derive("traits"), species, traitsOn(floor)),
	};
}

/** The veteran that waits on a floor now, or null once it is gone. */
export function veteranOn(
	seed: number,
	progress: Pick<Progress, "veterans" | "world">,
	floor: number,
): Veteran | null {
	return progress.veterans.gone.includes(floor) ? null : veteranOf(seed, progress, floor);
}

/** Whether a rival was a veteran before it beat the character, which its title tells for good. */
export function wasVeteran({ title }: Pick<Rival, "title">): boolean {
	return title?.id.startsWith("old.") === true;
}

/** How strong the veteran of a floor is, and how much it grows each time it beats the character again. */
export function veteranPower(floor: number, rank: Rank = 1): RankPower {
	let { ages, grows } = VETERANS;
	let { life, might, protection } =
		[...ages].reverse().find(({ from }) => floor >= from) ?? ages[0];
	let more = rank - 1;
	return {
		life: { near: life.near + grows.life.near * more, far: life.far + grows.life.far * more },
		might: might + grows.might * more,
		protection,
	};
}
