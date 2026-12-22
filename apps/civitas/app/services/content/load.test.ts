/**
 * The loader's rules: core first and a fixed order whatever the input order, requirements met by
 * version, prefixed ids that never collide, overrides only of required packs, capabilities merged
 * key by key, and conflicting overrides refused unless one pack builds on the other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { ContentPack } from "./schema";

import { corePack } from "./core";
import { loadContent, satisfies } from "./load";
import { parsePack } from "./schema";

/** A pack built on core with the given fields. */
function pack(id: string, fields: Partial<ContentPack> = {}): ContentPack {
	return {
		id,
		version: "1.0.0",
		format: 1,
		name: id,
		requires: [{ id: "core", version: "^1.0.0" }],
		...fields,
	};
}

/** A small building a pack can add, with `id`. */
function building(id: string) {
	let house = corePack().buildings?.house;
	if (house === undefined) throw new Error("The core pack lost its house");
	return { ...structuredClone(house), id, name: id };
}

/** The error code of a refused load, or null when it loaded. */
function codeOf(packs: ContentPack[]) {
	let loaded = loadContent(packs);
	return isFailure(loaded) ? loaded.error.code : null;
}

describe("loadContent", () => {
	test("loads core alone into the catalog's content", () => {
		let loaded = loadContent([corePack()]);
		if (isFailure(loaded)) throw loaded.error;

		expect(loaded.data.packs).toEqual([{ id: "core", version: "1.0.0" }]);
		expect(loaded.data.buildings.house?.name).toBe("Detached house");
		expect(Object.isFrozen(loaded.data.buildings.house)).toBe(true);
	});

	test("loads in the same order whatever order the packs come in", () => {
		let base = pack("base", { buildings: { "base/hut": building("base/hut") } });
		let addon = pack("addon", {
			requires: [{ id: "base", version: "^1.0.0" }],
			overrides: { buildings: { "base/hut": { width: 3 } } },
		});
		let other = pack("aardvark");
		let orders = [
			[corePack(), base, addon, other],
			[other, addon, base, corePack()],
		].map((packs) => {
			let loaded = loadContent(packs);
			if (isFailure(loaded)) throw loaded.error;
			return loaded.data;
		});

		expect(orders[0]?.packs.map((each) => each.id)).toEqual(["core", "aardvark", "base", "addon"]);
		expect(orders[1]).toEqual(orders[0]);
		expect(orders[0]?.buildings["base/hut"]?.width).toBe(3);
	});

	test("refuses a missing core, a missing requirement, a version out of range and a cycle", () => {
		let needsBase = pack("addon", { requires: [{ id: "base", version: "^2.0.0" }] });
		let a = pack("a", { requires: [{ id: "b", version: "*" }] });
		let b = pack("b", { requires: [{ id: "a", version: "*" }] });

		expect(codeOf([pack("lonely")])).toBe("missing-requirement");
		expect(codeOf([corePack(), needsBase])).toBe("missing-requirement");
		expect(codeOf([corePack(), pack("base"), needsBase])).toBe("missing-requirement");
		expect(codeOf([corePack(), a, b])).toBe("requirement-cycle");
		expect(codeOf([corePack(), pack("twin"), pack("twin")])).toBe("duplicate-pack");
	});

	test("refuses posts that name an unknown qualification or more than all the jobs", () => {
		let posts = (shares: Record<string, number>) =>
			pack("posts", { overrides: { buildings: { shop: { posts: shares } } } });

		expect(codeOf([corePack(), posts({ juggler: 0.1 })])).toBe("invalid-posts");
		expect(codeOf([corePack(), posts({ secondary: 0.7, technician: 0.4 })])).toBe("invalid-posts");
		expect(codeOf([corePack(), posts({ secondary: 0.7, technician: 0.3 })])).toBeNull();
	});

	test("an override reaches only a required pack's entry, and merges capabilities by key", () => {
		let tweak = pack("tweak", {
			overrides: {
				buildings: { house: { capabilities: { jobs: 2 }, site: null, constructionDays: 5 } },
			},
		});
		let loaded = loadContent([corePack(), tweak]);
		if (isFailure(loaded)) throw loaded.error;
		let house = loaded.data.buildings.house;

		expect(house?.capabilities.jobs).toBe(2);
		expect(house?.capabilities.housing).toBe(corePack().buildings?.house?.capabilities.housing);
		expect(house?.site).toBeUndefined();
		expect(house?.constructionDays).toBe(5);

		let base = pack("base", { buildings: { "base/hut": building("base/hut") } });
		let stranger = pack("stranger", { overrides: { buildings: { "base/hut": { width: 3 } } } });
		expect(codeOf([corePack(), base, stranger])).toBe("override-without-requirement");
		expect(
			codeOf([corePack(), pack("x", { overrides: { buildings: { nope: { width: 1 } } } })]),
		).toBe("unknown-entry");
	});

	test("two packs changing one field conflict unless one requires the other", () => {
		let cheap = pack("cheap", { overrides: { buildings: { house: { constructionCost: 1 } } } });
		let dear = pack("dear", { overrides: { buildings: { house: { constructionCost: 9 } } } });
		let dearer = pack("dearer", {
			requires: [
				{ id: "core", version: "^1.0.0" },
				{ id: "cheap", version: "*" },
			],
			overrides: { buildings: { house: { constructionCost: 9 } } },
		});

		expect(codeOf([corePack(), cheap, dear])).toBe("override-conflict");
		let loaded = loadContent([dearer, corePack(), cheap]);
		if (isFailure(loaded)) throw loaded.error;
		expect(loaded.data.buildings.house?.constructionCost).toBe(9);
	});

	test("maps a renamed entry's old ids to it", () => {
		let renamed = { ...building("base/cabin"), aliases: ["base/hut"] };
		let loaded = loadContent([corePack(), pack("base", { buildings: { "base/cabin": renamed } })]);
		if (isFailure(loaded)) throw loaded.error;

		expect(loaded.data.aliases.buildings["base/hut"]).toBe("base/cabin");
	});
});

describe("densities", () => {
	test("core lists its tiers lowest first, and industry stops below skyscrapers", () => {
		let loaded = loadContent([corePack()]);
		if (isFailure(loaded)) throw loaded.error;
		expect(loaded.data.densities.map((tier) => [tier.id, tier.maxFloors])).toEqual([
			["low", 3],
			["medium", 8],
			["high", 20],
			["skyscraper", null],
		]);
		expect(loaded.data.densities.at(-1)?.zones).not.toContain(3);
	});

	test("a later pack's tiers replace core's, and an unordered list is refused", () => {
		let tiers = (densities: ContentPack["densities"]): ContentPack => ({
			id: "towns",
			version: "1.0.0",
			format: corePack().format,
			name: "Towns",
			requires: [{ id: "core", version: "*" }],
			densities,
		});
		let low = { id: "village", maxFloors: 2, zones: [1, 2, 3, 4] as const, minLocationRent: 0 };
		let loaded = loadContent([corePack(), tiers([{ ...low, zones: [...low.zones] }])]);
		if (isFailure(loaded)) throw loaded.error;
		expect(loaded.data.densities.map((tier) => tier.id)).toEqual(["village"]);

		let unordered = [
			{ ...low, zones: [1, 2, 3, 4] as Array<1 | 2 | 3 | 4> },
			{ ...low, id: "lower", maxFloors: 1, zones: [1, 2, 3, 4] as Array<1 | 2 | 3 | 4> },
		];
		let refused = loadContent([corePack(), tiers(unordered)]);
		expect(isFailure(refused) && refused.error.code).toBe("invalid-densities");
		let zoneless = loadContent([corePack(), tiers([{ ...low, zones: [1, 2] }])]);
		expect(isFailure(zoneless) && zoneless.error.code).toBe("invalid-densities");
	});
});

describe("parsePack", () => {
	test("refuses an unknown capability, a bad id and a kind with no mechanic yet", async () => {
		let unknown = pack("odd", {
			buildings: { "odd/hut": { ...building("odd/hut"), capabilities: { magic: 1 } as never } },
		});
		let unprefixed = pack("odd", { buildings: { hut: building("hut") } });
		let reserved = { ...pack("odd"), technologies: {} };

		let codes = await Promise.all(
			[unknown, unprefixed, reserved].map(async (each) => {
				let parsed = await parsePack(JSON.parse(JSON.stringify(each)));
				return isFailure(parsed) ? parsed.error.code : null;
			}),
		);

		expect(codes).toEqual(["invalid-pack", "bad-id", "unsupported-kind"]);
		expect(isSuccess(await parsePack(pack("fine")))).toBe(true);
	});
});

describe("satisfies", () => {
	test("reads caret ranges, exact versions and any", () => {
		expect(satisfies("1.4.2", "^1.2.0")).toBe(true);
		expect(satisfies("2.0.0", "^1.2.0")).toBe(false);
		expect(satisfies("1.1.9", "^1.2.0")).toBe(false);
		expect(satisfies("0.3.1", "^0.3.0")).toBe(true);
		expect(satisfies("0.4.0", "^0.3.0")).toBe(false);
		expect(satisfies("1.0.0", "1.0.0")).toBe(true);
		expect(satisfies("9.9.9", "*")).toBe(true);
	});
});
