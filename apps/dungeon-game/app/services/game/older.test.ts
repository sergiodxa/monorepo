/**
 * An older save opens with everything it had: what the artisans were making is finished and waits in the chest at
 * home, and the character is told once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { expect, test } from "vitest";

import { readyProgress } from "../../test/game";

import type { Progress } from "./types";

import { DEFAULT_LOOK } from "./look";
import { readSave, SAVE_VERSION } from "./save";

/** What a page reads of an older save, whose progress had things the game no longer knows. */
async function opened(change: (progress: Progress) => object): Promise<Progress> {
	let { settled: _, ...progress } = readyProgress();
	let old = { ...progress, ...change(progress as Progress) };
	let save = { version: SAVE_VERSION, seed: 7, look: DEFAULT_LOOK, progress: old };
	let read = await readSave(JSON.stringify(save));
	if (isFailure(read)) throw read.error;
	return read.data.progress;
}

/** An artisan with a piece half made, as the workshop kept it. */
function busyWith(id: string, piece: object, material: string | null, properties: number) {
	let request = { piece, material, level: 6, properties, chosen: properties > 0 ? ["burn"] : [] };
	return { received: 3, order: { id, ready: 400, request } };
}

test("what the artisans were making is finished and waits in the chest, even a full one", async () => {
	let idle = { received: 0, order: null };
	let progress = await opened(({ economy }) => ({
		economy: {
			...economy,
			artisans: {
				smith: busyWith("smith-order-3", { type: "weapon", weapon: "bow" }, "wood", 2),
				armorer: busyWith("armorer-order-1", { type: "shield" }, "steel", 0),
				jeweler: { received: 1, order: { id: "broken" } },
			},
		},
		chest: { coins: 8, items: Array.from({ length: 300 }, () => ({ type: "gem", count: 1 })) },
	}));
	expect(progress.chest.coins).toBe(8);
	expect(progress.chest.items).toHaveLength(302);
	expect(progress.chest.items.slice(-2)).toMatchObject([
		{ id: "smith-order-3", weapon: "bow", material: "wood", level: 6, condition: 1 },
		{ id: "armorer-order-1", type: "shield", material: "steel", properties: [] },
	]);
	let [bow] = progress.chest.items.slice(-2);
	expect(bow).toMatchObject({ properties: [{ effect: "burn" }, {}] });
	expect(progress.settled).toEqual({ pieces: 2 });
	expect(progress.economy).not.toHaveProperty("artisans");

	let { settled } = await opened(({ economy }) => ({
		economy: { ...economy, artisans: { smith: idle, armorer: idle, jeweler: idle } },
	}));
	expect(settled).toBeNull();
});
