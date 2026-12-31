/**
 * Checks that a place of the dungeon always gets something to be drawn with: the one the character is in goes before
 * the others, has the stone of its floor meanwhile, and is painted even when the browser ends the thread without a word.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, expect, test, vi } from "vitest";

import type { StratumLook } from "./paint";
import type { Order } from "./worker";

import { Gallery } from "./gallery";

/** The look of a floor of the caves. */
const CAVES: StratumLook = {
	rules: ["caves", "caves"],
	isAbyss: false,
	colors: 0,
	stratum: "caves",
	style: null,
	den: null,
	isLair: false,
	isDyed: true,
};

/** The look of a place with a light of its own on that floor. */
const SAFE: StratumLook = { ...CAVES, isDyed: false };

/** A floor of another stone. */
const FROZEN: StratumLook = { ...CAVES, rules: ["frozen", "frozen"], stratum: "frozen" };

/** A thread that takes the orders and never answers, as one the browser ended. */
class DeadWorker extends EventTarget {
	static orders: Order[] = [];
	postMessage(order: Order): void {
		DeadWorker.orders.push(order);
	}
	terminate(): void {}
}

afterEach(() => {
	DeadWorker.orders = [];
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

test("paints on the page what a thread never sends back", async () => {
	vi.stubGlobal("Worker", DeadWorker);
	vi.useFakeTimers();
	let gallery = new Gallery();
	expect(gallery.find(CAVES)).toBeNull();

	vi.advanceTimersByTime(60_000);
	vi.useRealTimers();

	await vi.waitFor(() => expect(gallery.find(CAVES)).not.toBeNull(), 20_000);
});

test("draws a place with the stone of its floor until its own is ready", async () => {
	let gallery = new Gallery();
	expect(gallery.near(SAFE)).toBeNull();
	gallery.find(CAVES);
	await vi.waitFor(() => expect(gallery.find(CAVES)).not.toBeNull(), 20_000);

	expect(gallery.find(SAFE)).toBeNull();
	expect(gallery.near(SAFE)).toBe(gallery.find(CAVES));
	expect(gallery.near(FROZEN)).toBeNull();
});

test("draws the den of a dragon with the stone around it until its own is ready", async () => {
	let gallery = new Gallery();
	let abyss: StratumLook = { ...CAVES, isAbyss: true, stratum: "forest" };
	gallery.find(abyss);
	await vi.waitFor(() => expect(gallery.find(abyss)).not.toBeNull(), 20_000);

	let den: StratumLook = { ...abyss, stratum: "frozen", den: "fafnir" };
	expect(gallery.near(den)).toBe(gallery.find(abyss));
	expect(gallery.near({ ...den, den: null })).toBeNull();
});

test("paints the place the character is in before the ones that wait", async () => {
	vi.stubGlobal("Worker", DeadWorker);
	vi.useFakeTimers();
	let gallery = new Gallery();
	for (let look of [CAVES, FROZEN, SAFE]) gallery.find(look);
	gallery.find(SAFE, true);
	expect(DeadWorker.orders.map(({ look }) => look)).toEqual([CAVES]);

	vi.advanceTimersByTime(60_000);
	vi.useRealTimers();

	await vi.waitFor(() => expect(DeadWorker.orders).toHaveLength(2), 20_000);
	expect(DeadWorker.orders[1]!.look).toEqual(SAFE);
});
