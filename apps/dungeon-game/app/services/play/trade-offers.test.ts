/**
 * The counters offer what the trades do: the menu's prices are the ones charged, a refused offer
 * says why, and looking at an offer changes nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Progress } from "~/app/services/game/types";

import { Game } from "~/app/services/game/engine";
import { DEFAULT_LOOK } from "~/app/services/game/look";

import type { Counter, Deal } from "./trade-offers";

import { translatorFor } from "./language";
import { countersOf } from "./trade-offers";

const t = translatorFor("en");

/** The progress of a new character, with some of it changed. */
function progressWith(change: Partial<Progress>): Progress {
	return { ...new Game(7).progress, ...change };
}

/** The counters of a building for a progress. */
function countersFor(building: "guild" | "smith" | "shop", progress: Progress): Counter[] {
	return countersOf(building, { t, progress, look: DEFAULT_LOOK, color: "pink" });
}

/** One offer of a building. */
function find(building: "guild" | "smith" | "shop", progress: Progress, id: string): Deal {
	return countersFor(building, progress)
		.flatMap(({ offers }) => offers)
		.find((offer) => offer.id === id)!;
}

describe.each(["guild", "smith", "shop"] as const)("the counter of the %s", (building) => {
	test("changes nothing by being looked at", () => {
		let progress = progressWith({ coins: 5000, crystals: 12 });
		let before = structuredClone(progress);

		countersFor(building, progress);

		expect(progress).toEqual(before);
	});

	test("charges the price it shows for every offer it does not refuse", () => {
		let worn = progressWith({ coins: 5000, crystals: 12 });
		worn.gear.sword!.condition = 0.4;
		for (let { id, reason } of countersFor(building, worn).flatMap(({ offers }) => offers)) {
			if (reason !== null) continue;
			let progress = structuredClone(worn);
			let offer = find(building, progress, id);

			expect(isSuccess(offer.run(progress))).toBe(true);
			expect(progress.coins).toBe(5000 + (offer.earns === true ? 1 : -1) * offer.price!);
		}
	});

	test("has nothing to say about an offer it refuses but the reason", () => {
		let progress = progressWith({ coins: 0, crystals: 0 });
		for (let offer of countersFor(building, progress).flatMap(({ offers }) => offers)) {
			expect(isFailure(offer.run(structuredClone(progress)))).toBe(offer.reason !== null);
		}
	});
});

test("the smith gives a used piece in the place of one that is gone, even without coins", () => {
	let progress = progressWith({ coins: 0 });
	progress.gear.shield = null;
	let offer = find("smith", progress, "repair:shield");

	expect(offer.thanks).toBe(t("trade.keepers.smith.used"));
	expect(offer).toMatchObject({ price: 0, reason: null, name: "A used shield" });
	expect(isSuccess(offer.run(progress))).toBe(true);
	expect(progress.gear.shield).toMatchObject({ material: "wood" });
});

test("only new gear is asked about first", () => {
	let progress = progressWith({ coins: 5000 });
	let asking = [...countersFor("smith", progress), ...countersFor("shop", progress)]
		.flatMap(({ offers }) => offers)
		.filter(({ ask }) => ask !== undefined)
		.map(({ id }) => id.split(":")[0]);

	expect(new Set(asking)).toEqual(new Set(["sword", "armor", "shield"]));
});

test("weight and protection are told in words", () => {
	let notes = countersFor("smith", progressWith({}))
		.find(({ id }) => id === "armor")!
		.offers.map(({ note }) => note);

	expect(notes[0]).toMatch(/^Light/);
	expect(notes[1]).toMatch(/Protects more.*Heavy/);
	expect(notes.join("")).not.toMatch(/\d/);
});

test("painting answers the look in the color tried", () => {
	let done = find("smith", progressWith({ coins: 500 }), "paint").run(progressWith({ coins: 500 }));

	expect(isSuccess(done) && done.data.paint).toBe("pink");
});

test("the smith shows every armor in the paint worn, and in the one tried before painting", () => {
	let progress = progressWith({ coins: 500 });
	let look = { ...DEFAULT_LOOK, paint: "red" } as const;
	let counters = countersOf("smith", { t, progress, look, color: "pink" });
	let dyesOf = (id: string) =>
		counters.find((counter) => counter.id === id)!.offers.map(({ dye }) => dye);

	expect(dyesOf("armor")).toEqual(["red", "red", "red"]);
	expect(dyesOf("paint")).toEqual(["pink"]);
});
