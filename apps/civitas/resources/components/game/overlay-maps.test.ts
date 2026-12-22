/**
 * The maps a city's overlays need when it arrives: a resumed city whose saved view had the flood
 * or land value overlay on asks for its own map, and an engine that cannot answer is left alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { overlayMaps } from "./overlay-maps";

const OFF = { electricity: false, water: false, zoning: false };

describe("overlayMaps", () => {
	test("a city resumed with the flood and land value views on asks for both maps", () => {
		let features = new Set(["flood-risk", "land-value"]);
		expect(overlayMaps({ ...OFF, flood: true, landValue: true }, features)).toEqual([
			"flood-risk",
			"land-value",
		]);
	});

	test("views left off, or an engine without the feature, ask for nothing", () => {
		expect(overlayMaps(OFF, new Set(["flood-risk", "land-value"]))).toEqual([]);
		expect(overlayMaps({ ...OFF, landValue: true }, new Set(["flood-risk"]))).toEqual([]);
	});
});
