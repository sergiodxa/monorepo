/**
 * Tests for the land owner: leasing a site to a developer for the premium it pays the nation,
 * refusing land already leased, and settling expired leases by renewal or by returning the
 * land and its buildings to the government.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { Parcel } from "./land";
import type { World } from "./world";

import { YEAR } from "./calendar";
import { capitalAccountOf } from "./capital-fund";
import { ZONE } from "./catalog";
import { rectContains, rectTiles } from "./geometry";
import { instalmentFor, land, landAccount, parcelsOf } from "./land";
import { GROUND_RENT_SHARE } from "./leases";
import { DEFAULT_SETTINGS } from "./settings";

const SITE = { x: 4, y: 4, width: 2, height: 2 };

/** Zones the site residential and leases it to the businesses for `premium` centavos. */
function leased(world: World, premium = 10_000): Parcel {
	for (let tile of rectTiles(SITE)) world.layers.zoning.set(tile, ZONE.residential);
	let answer = land.resolve(world, {
		kind: "lease-site",
		footprint: SITE,
		use: "residential",
		holder: world.data.city.businesses,
		premium,
	});
	if (!isSuccess(answer) || Array.isArray(answer.data)) throw new Error("The lease failed");
	return answer.data;
}

/** A world whose premiums are paid when a lease starts, with no ground rent on top. */
function upfront() {
	return createSmallWorld({
		settings: { ...DEFAULT_SETTINGS, premiumPayment: "upfront", groundRent: "none" },
	});
}

describe("lease-site", () => {
	test("a game paying premiums monthly spreads them into instalments over the term", () => {
		let { world } = createSmallWorld({
			settings: { ...DEFAULT_SETTINGS, premiumPayment: "monthly", groundRent: "none" },
		});
		let before = world.balance(world.data.city.businesses);
		let parcel = leased(world, 1_000_000);
		expect(world.balance(world.data.city.businesses)).toBe(before);
		expect(parcel.lease?.instalment).toBe(instalmentFor(1_000_000, 99 * 12));
		land.resolve(world, { kind: "close-month" });
		expect(before - world.balance(world.data.city.businesses)).toBe(parcel.lease?.instalment);
	});

	test("charges an up-front premium into the nation's capital fund and leases the site for the use's term", () => {
		let { world } = upfront();
		let nation = landAccount(world.data);
		let before = world.balance(capitalAccountOf(nation));
		let treasury = world.balance(nation);
		let parcel = leased(world);
		expect(world.balance(capitalAccountOf(nation)) - before).toBe(10_000);
		expect(world.balance(nation)).toBe(treasury);
		expect(parcel).toMatchObject({ ...SITE, use: "residential" });
		expect(parcel.lease?.expiresAt).toBe(world.data.time + 99 * YEAR);
		expect(parcelsOf(world.data)[parcel.id]).toEqual(parcel);
	});

	test("reaches the page as a parcel change", () => {
		let { world } = createSmallWorld();
		let parcel = leased(world);
		expect(world.changes.flush()).toContainEqual({ type: "parcel", parcel });
	});

	test("land already leased is refused", () => {
		let { world } = createSmallWorld();
		leased(world);
		let again = land.resolve(world, {
			kind: "lease-site",
			footprint: { ...SITE, x: SITE.x + 1 },
			use: "residential",
			holder: world.data.city.businesses,
			premium: 0,
		});
		expect(isFailure(again) && again.error.code).toBe("occupied-parcel");
	});

	test("freehold land never expires", () => {
		let sim = createSmallWorld({ settings: { ...DEFAULT_SETTINGS, landTenure: "freehold" } });
		expect(leased(sim.world).lease?.expiresAt).toBeNull();
	});
});

describe("close-month", () => {
	test("renews an expired lease for its premium while the zoning still permits the use", () => {
		let { world } = upfront();
		let parcel = leased(world);
		let expiry = parcel.lease?.expiresAt ?? 0;
		world.data.time = expiry;
		let before = world.balance(world.data.city.businesses);
		let answer = land.resolve(world, { kind: "close-month" });
		expect(isSuccess(answer) && answer.data).toEqual([
			{ parcel: parcel.id, holder: world.data.city.businesses, result: "renewed" },
		]);
		expect(before - world.balance(world.data.city.businesses)).toBe(10_000);
		expect(parcelsOf(world.data)[parcel.id]?.lease?.expiresAt).toBe(expiry + 99 * YEAR);
	});

	test("returns the land and its buildings to the government once the use is no longer zoned", () => {
		let { world } = createSmallWorld();
		let parcel = leased(world);
		world.data.buildings.b = {
			id: "b",
			type: "house",
			...SITE,
			owner: world.data.city.businesses,
			status: "operating",
			network: null,
			connected: false,
			service: { electricity: 0, water: 0 },
			residents: 0,
			workers: 0,
		};
		world.layers.zoning.set(SITE, ZONE.commercial);
		world.data.time = parcel.lease?.expiresAt ?? 0;
		let answer = land.resolve(world, { kind: "close-month" });
		expect(isSuccess(answer) && answer.data).toEqual([
			{ parcel: parcel.id, holder: world.data.city.businesses, result: "use-not-permitted" },
		]);
		expect(parcelsOf(world.data)[parcel.id]?.lease).toBeNull();
		expect(world.data.buildings.b?.owner).toBe(landAccount(world.data));
	});

	test("charges ground rent each month under the share-of-premium setting", () => {
		let sim = createSmallWorld({
			settings: { ...DEFAULT_SETTINGS, premiumPayment: "upfront", groundRent: "share-of-premium" },
		});
		leased(sim.world, 100_000);
		let before = sim.world.balance(sim.world.data.city.businesses);
		land.resolve(sim.world, { kind: "close-month" });
		expect(before - sim.world.balance(sim.world.data.city.businesses)).toBe(
			Math.round(100_000 * GROUND_RENT_SHARE),
		);
	});
});

describe("platting", () => {
	test("zoning cuts a block into lots back from its streets, none on roads or other parcels", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let layout = layoutStarterCity(sim);
		let lots = Object.values(parcelsOf(sim.world.data));
		let block = layout.blocks[0]!.area;
		let inBlock = lots.filter((lot) => rectContains(block, lot));
		expect(inBlock.length).toBeGreaterThan(1);
		for (let lot of inBlock) {
			expect(lot.lease).toBeNull();
			expect(lot.use).toBe("residential");
			for (let tile of rectTiles(lot)) {
				expect(sim.world.layers.zoning.get(tile)).toBe(ZONE.residential);
			}
		}
		let tiles = lots.flatMap((lot) => [...rectTiles(lot)].map((tile) => `${tile.x},${tile.y}`));
		expect(new Set(tiles).size).toBe(tiles.length);
	});

	test("dezoning removes the unleased lots it covers", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let block = layoutStarterCity(sim).blocks[0]!.area;
		sim.execute({ type: "zone", actor: sim.player, zone: "none", area: block });
		let lots = Object.values(parcelsOf(sim.world.data));
		expect(lots.some((lot) => rectContains(block, lot))).toBe(false);
	});

	test("the plat command re-plats unleased lots of one zone with the lot size it names", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let block = layoutStarterCity(sim).blocks[0]!.area;
		let platted = sim.execute({
			type: "plat",
			actor: sim.player,
			area: block,
			frontage: 10,
			depth: 30,
		});
		expect(isSuccess(platted)).toBe(true);
		let lots = Object.values(parcelsOf(sim.world.data)).filter((lot) => rectContains(block, lot));
		expect(lots.filter((lot) => lot.y === block.y).every((lot) => lot.width === 1)).toBe(true);

		let tiny = sim.execute({
			type: "plat",
			actor: sim.player,
			area: block,
			frontage: 1,
			depth: 30,
		});
		expect(isFailure(tiny) && tiny.error.code).toBe("invalid-parameter");
	});

	test("a lease takes its footprint out of the lots it overlaps and keeps the rest platted", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let block = layoutStarterCity(sim).blocks[0]!.area;
		let before = Object.values(parcelsOf(sim.world.data)).filter((lot) => rectContains(block, lot));
		let area = before.reduce((sum, lot) => sum + lot.width * lot.height, 0);
		let footprint = { x: block.x, y: block.y, width: 1, height: 1 };
		let answer = land.resolve(sim.world, {
			kind: "lease-site",
			footprint,
			use: "residential",
			holder: sim.world.data.city.businesses,
			premium: 0,
		});
		expect(isSuccess(answer)).toBe(true);
		let after = Object.values(parcelsOf(sim.world.data)).filter((lot) => rectContains(block, lot));
		expect(after.reduce((sum, lot) => sum + lot.width * lot.height, 0)).toBe(area);
		let tiles = after.flatMap((lot) => [...rectTiles(lot)].map((tile) => `${tile.x},${tile.y}`));
		expect(new Set(tiles).size).toBe(tiles.length);
	});
});
