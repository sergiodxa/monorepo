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
import { countersOf, refusalOf, standingText } from "./trade-offers";

const t = translatorFor("en");

/** The progress of a new character, with some of it changed. */
function progressWith(change: Partial<Progress>): Progress {
	return { ...new Game(7).progress, ...change };
}

/** The counters of a building for a progress. */
function countersFor(building: "guild" | "smith" | "shop", progress: Progress): Counter[] {
	return countersOf(building, { t, seed: 7, progress, look: DEFAULT_LOOK, color: "pink" });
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
	let counters = countersOf("smith", { t, seed: 7, progress, look, color: "pink" });
	let dyesOf = (id: string) =>
		counters.find((counter) => counter.id === id)!.offers.map(({ dye }) => dye);

	expect(dyesOf("armor")).toEqual(["red", "red", "red"]);
	expect(dyesOf("paint")).toEqual(["pink"]);
});

describe("the Guild's jobs", () => {
	/** The part of the counter with the jobs. */
	function board(progress: Progress): ReadonlyArray<Deal> {
		return countersFor("guild", progress).find(({ id }) => id === "jobs")!.offers;
	}

	/** Progress with the first job of the day taken, and some of it done. */
	function working(done: "nothing" | "all"): Progress {
		let progress = progressWith({ coins: 10 });
		board(progress)[0]!.run(progress);
		if (done === "all") progress.jobs.taken!.done = 999;
		return progress;
	}

	test("asks before taking one, and promises the pay without giving it", () => {
		let progress = progressWith({ coins: 10 });
		let [first] = board(progress);

		expect(first!.reason).toBeNull();
		expect(first!.ask?.note).toContain(`${first!.pays} coins`);
		expect(isSuccess(first!.run(progress))).toBe(true);
		expect(progress).toMatchObject({ coins: 10, jobs: { taken: { pay: first!.pays, done: 0 } } });
	});

	test("shows the one taken first, and refuses the others while it lasts", () => {
		let [taken, giveUp, ...others] = board(working("nothing"));

		expect(taken).toMatchObject({ id: "hand-in", reason: "It isn't finished yet." });
		expect(taken!.progress).toMatch(/^0\/\d+$/);
		expect(giveUp).toMatchObject({ id: "give-up", reason: null });
		expect(giveUp!.ask).toBeDefined();
		expect(others).toHaveLength(2);
		for (let { reason } of others) expect(reason).toBe("You already have a job.");
	});

	test("pays the one that is done", () => {
		let progress = working("all");
		let [taken] = board(progress);

		expect(taken).toMatchObject({ reason: null, progress: "Done" });
		taken!.run(progress);

		expect(progress.coins).toBe(10 + taken!.price!);
		expect(progress.jobs.taken).toBeNull();
	});

	test("are refused with their own reason instead of the scale's", () => {
		expect(refusalOf(t, "guild", "unfinished")).toBe("It isn't finished yet.");
		expect(refusalOf(t, "guild", "nothing")).toMatch(/scale/);
	});
});

test("reputation is told in words, and by the shops only when it moves their prices", () => {
	let texts = (["guild", "smith", "shop"] as const).flatMap((building) =>
		[0, 30, 70, 100].map((reputation) => standingText(t, building, progressWith({ reputation }))),
	);

	expect(texts.join(" ")).not.toMatch(/\d/);
	expect(standingText(t, "smith", progressWith({ reputation: 30 }))).toBeNull();
	expect(standingText(t, "shop", progressWith({ reputation: 0 }))).toMatch(/^Prices up/);
	expect(standingText(t, "shop", progressWith({ reputation: 70 }))).toMatch(/^Prices down/);
});

test("the smith keeps orichalcum for people with a good name, and says so", () => {
	let rich = { coins: 20_000 };
	let refused = find("smith", progressWith({ ...rich, reputation: 30 }), "sword:orichalcum");

	expect(refused.reason).toBe("Only for people with a good name in town.");
	expect(
		find("smith", progressWith({ ...rich, reputation: 70 }), "sword:orichalcum").reason,
	).toBeNull();
});
