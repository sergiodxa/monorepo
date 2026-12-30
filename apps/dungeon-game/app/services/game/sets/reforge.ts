/**
 * The weapon of Tiamat forged again: the smith of the city gives it the shape of any other kind, as often as it is
 * asked for, and it stays the same piece with its level, its properties and its gems.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { Hand, Progress, WeaponItem, WeaponKind } from "../types";

import { askedFrom, expeditions } from "../economy/expedition";
import { EconomyError, keep, spend } from "../economy/state";
import { displacedBy, gearWith, ItemError, roomIn } from "../inventory";
import { slotsOf } from "../items";

import { REFORGE } from "./balance";
import { pieceIn, QUEEN_SET } from "./kinds";

/** The two hands, the right one first. */
const HANDS = ["right", "left"] as const satisfies ReadonlyArray<Hand>;

/** The weapon of Tiamat, in any kind. */
export type Fang = WeaponItem & { unique: "tiamat-hand" };

/** Whether something is the weapon of Tiamat. */
export function isFang(item: { type: string; unique?: string | null } | null): item is Fang {
	return item?.type === "weapon" && item.unique === pieceIn(QUEEN_SET, "hand");
}

/** The weapon of Tiamat, wherever the character keeps it, or null without one. */
export function fangOf({ bag, chest, gear }: Pick<Progress, "bag" | "chest" | "gear">) {
	let kept = [gear.right, gear.left, ...bag.items, ...chest.items];
	return kept.find((item): item is Fang => isFang(item)) ?? null;
}

/** The coins the smith asks for forging it again. */
export function reforgePrice({ deepest, reputation }: Progress): number {
	return askedFrom(reputation, expeditions(REFORGE.trips, deepest));
}

/**
 * Forges the weapon of Tiamat again into another kind, where it is. One that is held stays in use, and what no longer
 * fits beside it goes to the bag. Fails with `nothing` without it or for the kind it is, `full` and `no-coins`.
 */
export function reforge(
	progress: Progress,
	weapon: WeaponKind,
): Result<Fang, EconomyError | ItemError> {
	let fang = fangOf(progress);
	if (fang === null || fang.weapon === weapon) return failure(new EconomyError("nothing"));
	let forged: Fang = { ...fang, weapon };
	let { gear } = progress;
	let hand = HANDS.find((one) => gear[one]?.id === fang.id);
	let paid = spend(progress, reforgePrice(progress));
	if (hand === undefined) {
		if (paid === null) return failure(new EconomyError("no-coins"));
		for (let store of ["bag", "chest"] as const) {
			let items = progress[store].items.map((item) => (item.id === fang.id ? forged : item));
			progress[store] = { ...progress[store], items } as Progress["bag"] & Progress["chest"];
		}
	} else {
		let into = slotsOf(forged).includes(hand) ? hand : slotsOf(forged)[0]!;
		let free = { ...gear, [hand]: null };
		let off = displacedBy(free, forged, into).map((slot) => free[slot]!);
		if (off.length > roomIn(progress, "bag")) return failure(new ItemError("full"));
		if (paid === null) return failure(new EconomyError("no-coins"));
		progress.gear = gearWith(free, forged, into);
		progress.bag.items.push(...off);
	}
	keep(progress, paid);
	return success(forged);
}
