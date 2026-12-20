/**
 * Tests for the developer's choice among appraised sites: the best surplus over the ask it can
 * afford, a stated reason for every site it passes over, and the rotating window of offered
 * parcels it appraises each day.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Candidate } from "./bids";

import { appraisalWindow, chooseSite } from "./bids";

/** A candidate with a bid, a cost and an ask, the rest filled in. */
function candidate(
	parcel: string,
	type: string,
	bid: number,
	cost: number,
	ask: number,
): Candidate {
	return { parcel, type, bid, cost, ask };
}

describe("chooseSite", () => {
	test("takes the largest surplus of bid over ask", () => {
		let choice = chooseSite(
			[
				candidate("p-1", "house", 50_000, 100_000, 40_000),
				candidate("p-2", "house", 90_000, 100_000, 60_000),
				candidate("p-3", "apartments", 80_000, 300_000, 20_000),
			],
			1_000_000,
		);
		expect(choice.chosen?.parcel).toBe("p-3");
		expect(choice.rejections).toEqual([]);
	});

	test("ties go to the parcel id, then the type id, that sorts first", () => {
		let choice = chooseSite(
			[
				candidate("p-9", "house", 50, 10, 0),
				candidate("p-2", "shop", 50, 10, 0),
				candidate("p-2", "house", 50, 10, 0),
			],
			1_000,
		);
		expect(choice.chosen).toMatchObject({ parcel: "p-2", type: "house" });
	});

	test("a site worth less than it costs is passed over as unprofitable", () => {
		let choice = chooseSite([candidate("p-1", "house", -5_000, 100_000, 0)], 1_000_000);
		expect(choice.chosen).toBeNull();
		expect(choice.rejections).toEqual([
			{ parcel: "p-1", type: "house", cause: "worth-less-than-cost" },
		]);
	});

	test("a bid under the ask is passed over with that reason", () => {
		let choice = chooseSite([candidate("p-1", "house", 30_000, 100_000, 40_000)], 1_000_000);
		expect(choice.rejections).toEqual([
			{ parcel: "p-1", type: "house", cause: "bid-below-reserve" },
		]);
	});

	test("a site the developer cannot pay for, land and building together, is passed over", () => {
		let choice = chooseSite(
			[
				candidate("p-1", "apartments", 200_000, 300_000, 100_000),
				candidate("p-2", "house", 20_000, 100_000, 10_000),
			],
			300_000,
		);
		expect(choice.chosen?.parcel).toBe("p-2");
		expect(choice.rejections).toEqual([
			{ parcel: "p-1", type: "apartments", cause: "insufficient-funds" },
		]);
	});

	test("the order candidates arrive in changes nothing", () => {
		let list = [
			candidate("p-1", "house", 50_000, 100_000, 40_000),
			candidate("p-2", "house", 90_000, 100_000, 60_000),
			candidate("p-3", "shop", 10_000, 100_000, 50_000),
		];
		expect(chooseSite([...list].reverse(), 1_000_000)).toEqual(chooseSite(list, 1_000_000));
	});

	test("no candidates, no choice", () => {
		expect(chooseSite([], 1_000)).toEqual({ chosen: null, rejections: [] });
	});
});

describe("appraisalWindow", () => {
	let offered = ["p-1", "p-2", "p-3", "p-4", "p-5"];

	test("takes the next parcels after the cursor, in id order", () => {
		expect(appraisalWindow(offered, null, 2)).toEqual({ parcels: ["p-1", "p-2"], cursor: "p-2" });
		expect(appraisalWindow(offered, "p-2", 2)).toEqual({ parcels: ["p-3", "p-4"], cursor: "p-4" });
	});

	test("wraps around to the start", () => {
		expect(appraisalWindow(offered, "p-4", 3)).toEqual({
			parcels: ["p-5", "p-1", "p-2"],
			cursor: "p-2",
		});
	});

	test("never takes a parcel twice in one window", () => {
		expect(appraisalWindow(offered, "p-3", 10).parcels).toEqual([
			"p-4",
			"p-5",
			"p-1",
			"p-2",
			"p-3",
		]);
	});

	test("a cursor no longer on offer resumes after where it would sort", () => {
		expect(appraisalWindow(["p-1", "p-3", "p-5"], "p-2", 1)).toEqual({
			parcels: ["p-3"],
			cursor: "p-3",
		});
	});

	test("nothing on offer gives an empty window and keeps the cursor", () => {
		expect(appraisalWindow([], "p-2", 3)).toEqual({ parcels: [], cursor: "p-2" });
	});
});
