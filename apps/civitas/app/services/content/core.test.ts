/**
 * The core pack's contract: it passes the schema every imported pack meets, and its ids never
 * change, since saves hold them. Removing or renaming a core id fails here first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { BUILDING_TYPES } from "~/app/services/simulation/catalog";

import { coreContent, corePack } from "./core";
import { parsePack } from "./schema";

/** Every core building id a save may hold; ids are only ever added to this list. */
const CORE_BUILDING_IDS = [
	"house",
	"apartments",
	"shop",
	"offices",
	"mixedUse",
	"workshop",
	"factory",
	"school",
	"clinic",
	"generator",
	"solar",
	"waterPump",
	"park",
	"port",
];

describe("the core pack", () => {
	test("passes the schema every pack meets, after a trip through JSON", async () => {
		let parsed = await parsePack(JSON.parse(JSON.stringify(corePack())));

		expect(isSuccess(parsed)).toBe(true);
	});

	test("keeps every id a save may hold", () => {
		let ids = Object.keys(corePack().buildings ?? {});

		expect(ids).toEqual(expect.arrayContaining(CORE_BUILDING_IDS));
		expect(Object.keys(corePack().scenarios ?? {})).toContain("argentina");
	});

	test("holds the catalog's building types unchanged", () => {
		for (let [id, type] of Object.entries(BUILDING_TYPES)) {
			expect(corePack().buildings?.[id]).toEqual({
				...type,
				...(type.zones && { zones: [...type.zones] }),
			});
		}
	});

	test("loads alone, and every world shares the one frozen set", () => {
		expect(coreContent()).toBe(coreContent());
		expect(coreContent().buildings).toEqual(BUILDING_TYPES);
	});
});
