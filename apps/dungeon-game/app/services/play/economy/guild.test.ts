/**
 * The Guild's board shows the outbreaks and the debt with everything else it has: a containment job is
 * offered once, and a debt is asked about before it is paid.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { expect, test } from "vitest";

import type { Progress } from "~/app/services/game/types";
import type { Deal } from "~/app/services/play/trade-offers";

import { newEconomy } from "~/app/services/game/economy/state";
import { DEFAULT_LOOK } from "~/app/services/game/look";
import { countersOf } from "~/app/services/play/trade-offers";
import { startGame } from "~/app/test/game";

import { translatorFor } from "../language";

/** A playthrough on floor 8 with an outbreak of spiders on floor 7 that nobody told of. */
function progressWithOutbreak(): Progress {
	let economy = newEconomy();
	let outbreak = {
		floor: 7,
		species: "spider",
		since: 4,
		isKnown: false,
		isPosted: false,
	} as const;
	economy.stirrings = [{ id: "outbreak-4", kind: "outbreak", ...outbreak }];
	return { ...startGame(7).progress, economy, deepest: 8, day: 5 };
}

/** Everything the Guild offers. */
function guild(progress: Progress): Deal[] {
	let customer = { t: translatorFor("en"), seed: 7, progress, look: DEFAULT_LOOK, color: null };
	return countersOf("guild", customer).flatMap(({ offers }) => offers);
}

test("the board offers to contain an outbreak, once, and tells of it", () => {
	let progress = progressWithOutbreak();
	let offer = guild(progress).find(({ id }) => id === "job:contain-outbreak-4")!;
	expect(offer.name).toContain("floor 7");
	expect(offer.ask).toBeDefined();
	expect(isSuccess(offer.run(progress))).toBe(true);
	expect(progress.jobs.taken).toMatchObject({ goal: { kind: "hunt", species: "spider" } });
	expect(progress.economy.stirrings[0]).toMatchObject({ isPosted: true, isKnown: true });
	expect(guild(progress).some(({ id }) => id === "job:contain-outbreak-4")).toBe(false);
});

test("the debt for a rescue is paid as far as the coins go, after a question", () => {
	let progress = progressWithOutbreak();
	expect(guild(progress).some(({ id }) => id === "pay-guild")).toBe(false);
	progress.economy.guildDebt = 100;
	progress.coins = 60;
	let offer = guild(progress).find(({ id }) => id === "pay-guild")!;
	expect(offer).toMatchObject({ price: 60, reason: null });
	expect(offer.ask).toBeDefined();
	expect(isSuccess(offer.run(progress))).toBe(true);
	expect(progress).toMatchObject({ coins: 0, economy: { guildDebt: 40 } });
});

test("the price of the crystals is what the sale really gives", () => {
	let progress = { ...progressWithOutbreak(), crystals: 10 };
	progress.economy.guildDebt = 1000;
	let offer = guild(progress).find(({ id }) => id === "sell")!;
	let before = progress.coins;
	offer.run(progress);
	expect(progress.coins - before).toBe(offer.price);
});

test.each([
	["the day before", 6, "Tomorrow"],
	["on its day", 7, "Today"],
])("the board tells of the wanderer %s, as a notice that is no job", (_, day, mark) => {
	let progress = { ...startGame(7).progress, day, deepest: 5 };
	let wanderer = {
		id: "wanderer-7",
		kind: "wanderer",
		floor: 4,
		species: "quarry-ram",
		since: 7,
		isKnown: false,
		isPosted: false,
	} as const;
	progress.economy = { ...newEconomy(), stirrings: [wanderer] };
	let customer = { t: translatorFor("en"), seed: 7, progress, look: DEFAULT_LOOK, color: null };
	let notice = countersOf("guild", customer)
		.flatMap(({ offers }) => offers)
		.find(({ id }) => id === "wanderer:wanderer-7")!;

	expect(notice).toMatchObject({
		name: "Notice: quarry ram, floor 4",
		mark,
		note: expect.stringContaining("This isn't a job"),
		price: null,
		reason: null,
	});
	let { coins } = progress;
	expect(isSuccess(notice.run(progress))).toBe(true);
	expect(progress.coins).toBe(coins);
	expect(progress.economy.stirrings).toEqual([{ ...wanderer, isKnown: true }]);
});
