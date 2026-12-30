/**
 * An older save opens with everything it had: what the artisans were making is finished, and parts of
 * monsters are coins, all of it in the chest at home and told once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { expect, test } from "vitest";

import { readyProgress } from "../../test/game";

import type { Progress } from "./types";

import { Game } from "./engine";
import { plainShield } from "./gear";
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
	expect(progress.settled).toEqual({ pieces: 2, coins: 0 });
	expect(progress.economy).not.toHaveProperty("artisans");

	let { settled } = await opened(({ economy }) => ({
		economy: { ...economy, artisans: { smith: idle, armorer: idle, jeweler: idle } },
	}));
	expect(settled).toBeNull();
});

/** Some parts of a monster, as the bag kept them. */
function part(kind: string, count: number) {
	return { type: "part", id: `part-${kind}`, part: kind, count };
}

test("parts of monsters are coins in the chest at their full price, wherever they were", async () => {
	let shield = plainShield("shield", "iron");
	let spot = { floor: 3, room: 1, x: 100, y: 100, crystals: 0, count: 0, coins: 0 };
	let holds = { crystals: 0, count: 0, items: [part("ear", 2), shield] };
	let rival = { id: "rival-1", name: "Gromak", species: "wolf", rank: 1, traits: [], holds };
	let progress = await opened(({ bag }) => ({
		bag: { ...bag, items: [part("wing", 3), shield, part("hide", 1)] },
		chest: { coins: 8, items: [part("bone", 2)] },
		bags: [
			{ ...spot, items: [part("fang", 1)] },
			{ ...spot, room: 2, items: [part("fang", 1), shield] },
		],
		rivals: { made: 1, waiting: [{ ...rival, floor: 4, room: 1, x: 90, y: 90 }] },
	}));
	let worth = 3 * 12 + 40 + 2 * 15 + 2 * 25 + 2 * 15;
	expect(progress.settled).toEqual({ pieces: 0, coins: worth });
	expect(progress.chest).toEqual({ coins: 8 + worth, items: [] });
	expect(progress.bag.items).toEqual([shield]);
	expect(progress.bags).toMatchObject([{ room: 2, items: [{ id: "shield" }] }]);
	expect(progress.rivals.waiting[0]!.holds.items).toEqual([shield]);
	expect(JSON.stringify(progress)).not.toContain('"part"');
});

test("the parts a hunt counts are not paid as well", async () => {
	let goal = { kind: "bring", part: "bone", count: 4 };
	let asked = { id: "request-1", from: "neighbor-2", tale: 1, floor: 2, goal, pay: 60 };
	let progress = await opened(({ bag, requests }) => ({
		bag: { ...bag, items: [part("bone", 6)] },
		requests: { ...requests, taken: [{ ...asked, spot: null, isDone: false }] },
	}));
	expect(progress.requests.taken).toMatchObject([{ have: 4, isDone: true }]);
	expect(progress.settled).toEqual({ pieces: 0, coins: 2 * 15 });
});

test("a save with nothing of that has nothing to tell, and neither does one without the field", async () => {
	let progress = await opened(() => ({}));
	expect(progress.settled).toBeNull();
	expect(progress.chest).toEqual({ coins: 0, items: [] });
});

test("the parts that lay on a floor of the trip are gone, and the trip goes on", async () => {
	let progress = { ...readyProgress(), deepest: 2 };
	let game = new Game(7, progress);
	game.travelTo(2);
	let save = { version: SAVE_VERSION, seed: 7, look: DEFAULT_LOOK, progress };
	let trip = JSON.parse(JSON.stringify(game.describeTrip())) as { floors: { rooms: object[] }[] };
	trip.floors[0]!.rooms[0] = {
		...trip.floors[0]!.rooms[0],
		loot: [
			{ x: 90, y: 90, item: part("wing", 1) },
			{ x: 120, y: 90, item: plainShield("lying", "iron") },
		],
	};
	let read = await readSave(JSON.stringify({ ...save, trip }));
	if (isFailure(read)) throw read.error;
	expect(read.data.trip!.floors[0]!.rooms[0]!.loot).toMatchObject([{ item: { id: "lying" } }]);
	expect(read.data.progress.settled).toBeNull();
});
