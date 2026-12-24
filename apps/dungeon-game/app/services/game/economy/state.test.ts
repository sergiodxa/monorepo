/**
 * What the economy saves comes back as it was, whatever is going on in it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import * as s from "remix/data-schema";
import { expect, test } from "vitest";

import { SPECIES } from "../types";

import type { EconomyProgress } from "./state";

import { ECONOMY, keep, newEconomy } from "./state";
import { accountWith } from "./test-accounts";

/** An economy with something in every list. */
const BUSY: EconomyProgress = {
	...newEconomy(),
	savings: 900,
	guildDebt: 12,
	home: "large-house",
	isRested: true,
	blessing: "ward",
	loans: [
		{ purpose: { kind: "home" }, owed: 90, installment: 30, next: 12, late: 30, missed: 1 },
		{
			purpose: { kind: "equipment", item: "found-3" },
			owed: 9,
			installment: 3,
			next: 12,
			late: 0,
			missed: 0,
		},
	],
	artisans: {
		smith: {
			received: 3,
			order: {
				id: "smith-order-3",
				ready: 14,
				request: {
					piece: { type: "weapon", weapon: "bow" },
					material: "wood",
					level: 4,
					properties: 2,
					chosen: ["chase"],
				},
			},
		},
		armorer: { received: 1, order: null },
		jeweler: { received: 0, order: null },
	},
	stirrings: [
		{
			id: "rare-9",
			kind: "rare",
			floor: 4,
			species: "bat",
			since: 9,
			isKnown: true,
			isPosted: false,
		},
	],
	letters: [
		{
			id: "letter-rare-9",
			from: "adventurer-1",
			day: 9,
			about: "rare",
			floor: 4,
			species: "bat",
			isRead: false,
		},
	],
};

test.each([
	["new", newEconomy()],
	["busy", BUSY],
])("reads a %s economy back", async (_, economy) => {
	let read = await validate(
		JSON.parse(JSON.stringify(economy)) as Record<string, unknown>,
		ECONOMY,
	);
	if (isFailure(read)) throw read.error;
	expect(read.data).toEqual(economy);
});

test("a save from before the economy gets a new one", async () => {
	let read = await validate({}, s.object({ economy: s.defaulted(ECONOMY, newEconomy) }));
	if (isFailure(read)) throw read.error;
	expect(read.data.economy).toEqual(accountWith().economy);
});

test("keeps a deal in the playthrough without touching what the economy does not own", () => {
	let progress = { ...accountWith(), crystals: 3 };
	keep(progress, {
		...accountWith({ coins: 9, reputation: 50, economy: { savings: 4 } }),
		day: 99,
	});

	expect(progress).toMatchObject({ coins: 9, reputation: 50, day: 10, crystals: 3 });
	expect(progress.economy.savings).toBe(4);
});

test.each(SPECIES)("reads back an outbreak of %s", async (species) => {
	let [stirring] = BUSY.stirrings;
	let economy = { ...BUSY, stirrings: [{ ...stirring!, species }] };
	let read = await validate(economy, ECONOMY);
	if (isFailure(read)) throw read.error;
	expect(read.data.stirrings[0]!.species).toBe(species);
});
