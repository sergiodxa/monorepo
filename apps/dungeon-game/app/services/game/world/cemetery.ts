/**
 * What a hardcore death leaves: a playthrough that never opens again, and a grave with one item for
 * the next character on the same seed. The browser keeps it apart from any saved playthrough.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success, wrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import * as s from "remix/data-schema";

import type { Equipment } from "../types";

import type { Cemetery, Grave, WorldProgress } from "./types";

import { graveSchema } from "./save";

/** A cemetery with nobody in it. */
export function emptyCemetery(): Cemetery {
	return { graves: [], ended: [] };
}

/** The name of a playthrough and what is left of whoever lived it. */
export type Remains = Omit<Grave, "run">;

/**
 * Ends the only life of a hardcore character. Store the cemetery first and then erase the save: from
 * the moment the cemetery is stored, no copy of the playthrough opens. A normal one goes on as it was.
 */
export function endRun(
	world: WorldProgress,
	cemetery: Cemetery,
	remains: Remains,
): { cemetery: Cemetery; world: WorldProgress } {
	if (!world.hardcore) return { cemetery, world };
	let grave: Grave = { ...structuredClone(remains), run: world.run };
	let others = cemetery.graves.filter(({ seed }) => seed !== grave.seed);
	return {
		world: { ...world, over: true },
		cemetery: {
			graves: [...others, grave],
			ended: [...new Set([...cemetery.ended, world.run])],
		},
	};
}

/** Whether a saved playthrough can be opened: a hardcore one only while its character lives. */
export function canOpen(world: WorldProgress, { ended }: Cemetery): boolean {
	return !world.over && !(world.hardcore && ended.includes(world.run));
}

/** Takes the item left in the grave, which stays there, empty. */
export function openGrave(world: WorldProgress): { item: Equipment | null; world: WorldProgress } {
	let { grave } = world;
	if (grave === null || grave.item === null) return { item: null, world };
	return { item: grave.item, world: { ...world, grave: { ...grave, item: null } } };
}

/** Reads the cemetery the browser kept; one that was never stored is empty. */
export async function readCemetery(
	stored: string | null,
	item: s.Schema<unknown, Equipment>,
): Promise<Result<Cemetery, Error>> {
	if (stored === null) return success(emptyCemetery());
	let parsed = wrap(() => JSON.parse(stored) as Record<string, unknown>);
	if (isFailure(parsed)) return parsed;
	return await validate(
		parsed.data,
		s.object({ graves: s.array(graveSchema(item)), ended: s.array(s.string()) }),
	);
}
