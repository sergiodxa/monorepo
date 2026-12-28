/**
 * How a rumor ends: a hit with the damage it is about, the page learning what a kind is, meeting the kind
 * on the floor it names or walking that floor without it finds the neighbor right or wrong, once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DamageType } from "../damage";
import type { Game } from "../engine";
import type { Foe, Progress } from "../types";
import type { Verdict } from "../weaknesses";

import { NATURES } from "../weaknesses";
import { withoutHall } from "../world/halls";

import type { Telling } from "./state";

import { BESTIARY } from "./balance";
import { isSo } from "./hearsay";
import { homeOf, natureKnown } from "./lore";

/** What is found out about a rumor, or null while it is still only that. */
type Ruling = (telling: Telling) => "right" | "wrong" | null;

/** Rules on every rumor left, and tells of the ones that end here. */
function settle(game: Game, at: { x: number; y: number }, rule: Ruling): void {
	let ended: Telling[] = [];
	for (let telling of game.progress.bestiary.told) {
		if (telling.standing !== "rumor") continue;
		let found = rule(telling);
		if (found === null) continue;
		telling.standing = found;
		ended.push(telling);
	}
	if (ended.length > 0) game.emit("rumor-ended", at, { tellings: ended });
}

/** What the character knows by now says of a rumor. The word of others counts for nothing here. */
function ruleByPage(progress: Progress, { claim, species }: Telling): "right" | "wrong" | null {
	if (claim.kind === "floor") return null;
	let seen = natureKnown(progress, species).filter(({ by, isKnown }) => isKnown && by === null);
	let same = seen.find(({ damage }) => damage === claim.damage);
	if (same !== undefined) return same.verdict === claim.kind ? "right" : "wrong";
	if (claim.kind === "weak" && seen.some(({ verdict }) => verdict === "weak")) return "wrong";
	let { immune, resists } = NATURES[species];
	let whole = 1 + resists.length + (immune === undefined ? 0 : 1);
	return seen.length === whole ? "wrong" : null;
}

/**
 * Checks the rumors about a foe that was just hit. One that is so and only shows deeper stays a rumor, since
 * the hit proves nothing yet.
 */
export function checkHit(game: Game, foe: Foe, damage: DamageType, verdict: Verdict | null): void {
	settle(game, foe, (telling) => {
		let { claim, species } = telling;
		if (species !== foe.species) return null;
		if (claim.kind !== "floor" && claim.damage === damage) {
			if (claim.kind === verdict) return "right";
			if (!isSo(species, claim)) return "wrong";
		}
		return ruleByPage(game.progress, telling);
	});
}

/** Checks the rumors about a foe that was just met or beaten on this floor. */
export function checkFoe(game: Game, foe: Foe): void {
	settle(game, foe, (telling) => {
		let { claim, species } = telling;
		if (species !== foe.species) return null;
		if (claim.kind === "floor") return claim.floor === game.floor ? "right" : null;
		return ruleByPage(game.progress, telling);
	});
}

/** Finds wrong whoever named this floor for a kind that lives elsewhere, once most of it was walked. */
export function checkFloor(game: Game): void {
	let { floor, hero, progress, rooms, seed } = game;
	let isNamed = progress.bestiary.told.some(
		({ claim, standing }) =>
			standing === "rumor" && claim.kind === "floor" && claim.floor === floor,
	);
	if (!isNamed) return;
	let known = withoutHall(rooms);
	let walked = known.filter(({ visited }) => visited).length;
	if (walked < known.length * BESTIARY.told.walked) return;
	settle(game, hero, ({ claim, species }) => {
		if (claim.kind !== "floor" || claim.floor !== floor) return null;
		let home = homeOf(
			seed,
			{ deepest: Math.max(floor, progress.deepest), world: progress.world },
			species,
		);
		return home.some(({ from, to }) => from <= floor && floor <= to) ? null : "wrong";
	});
}
