/**
 * Tests for the sanitation solve: every m³ of wastewater ends in exactly one disposal, cesspits
 * fail near the water table, a component without an outfall backs up, and treatment removes its
 * share of each load, so the utilities built on it can trust its flows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { SanitationBuilding, SanitationComponent } from "./sanitation";

import { SEPTIC_MIN_DEPTH, solveSanitation } from "./sanitation";

/** A secondary plant's removal shares. */
const SECONDARY = { bod: 0.9, nitrogen: 0.3 };

/** A building with domestic loads for `wastewater` m³ a day. */
function building(id: string, overrides: Partial<SanitationBuilding> = {}): SanitationBuilding {
	return {
		id,
		wastewater: 10,
		loads: { bod: 2, nitrogen: 0.4 },
		sewered: true,
		onSiteAbsorption: 0,
		waterTableDepth: 8,
		...overrides,
	};
}

/** A component with an outfall, ample treatment and a gravity network. */
function component(
	buildings: SanitationBuilding[],
	overrides: Partial<SanitationComponent> = {},
): SanitationComponent {
	return {
		buildings,
		treatmentCapacity: 1_000,
		removal: SECONDARY,
		outfall: true,
		liftEnergy: 0,
		...overrides,
	};
}

describe("solveSanitation", () => {
	test("conserves wastewater across varied components", () => {
		let random = createRandom("sanitation-balance");
		for (let run = 0; run < 200; run++) {
			let buildings: SanitationBuilding[] = [];
			let count = random.int(0, 12);
			for (let index = 0; index < count; index++) {
				buildings.push(
					building(`b${index}`, {
						wastewater: random.float(0, 50),
						sewered: random.bool(0.5),
						onSiteAbsorption: random.float(0, 40),
						waterTableDepth: random.float(0, 6),
					}),
				);
			}
			let result = solveSanitation(
				component(buildings, {
					treatmentCapacity: random.float(0, 300),
					outfall: random.bool(0.8),
					liftEnergy: random.float(0, 0.3),
				}),
			);
			let disposed = result.treated + result.untreated + result.absorbed + result.overflow;
			expect(disposed).toBeCloseTo(result.generated, 9);
			for (let served of result.buildings) {
				expect(served.service).toBeGreaterThanOrEqual(0);
				expect(served.service).toBeLessThanOrEqual(1);
			}
		}
	});

	test("shares short treatment in proportion and discharges the rest untreated", () => {
		let result = solveSanitation(
			component([building("a", { wastewater: 30 }), building("b", { wastewater: 10 })], {
				treatmentCapacity: 20,
			}),
		);
		expect(result.treated).toBe(20);
		expect(result.untreated).toBe(20);
		expect(result.buildings).toEqual([
			{ id: "a", service: 0.5, cause: "treatment-full" },
			{ id: "b", service: 0.5, cause: "treatment-full" },
		]);
	});

	test("applies the removal shares to treated flow only", () => {
		let treated = solveSanitation(component([building("a")]));
		expect(treated.outfallLoads.bod).toBeCloseTo(2 * (1 - SECONDARY.bod), 9);
		expect(treated.outfallLoads.nitrogen).toBeCloseTo(0.4 * (1 - SECONDARY.nitrogen), 9);
		let raw = solveSanitation(component([building("a")], { treatmentCapacity: 0 }));
		expect(raw.outfallLoads).toEqual({ bod: 2, nitrogen: 0.4 });
	});

	test("backs sewage up when the component has no outfall", () => {
		let result = solveSanitation(component([building("a")], { outfall: false, liftEnergy: 0.2 }));
		expect(result.overflow).toBe(10);
		expect(result.treated).toBe(0);
		expect(result.liftKWh).toBe(0);
		expect(result.buildings[0]).toEqual({ id: "a", service: 0, cause: "no-outfall" });
	});

	test("charges lift energy per collected m³", () => {
		let result = solveSanitation(component([building("a")], { liftEnergy: 0.2 }));
		expect(result.liftKWh).toBeCloseTo(2, 9);
	});

	test("soaks on-site wastewater into the aquifer on dry ground", () => {
		let result = solveSanitation(
			component([building("a", { sewered: false, onSiteAbsorption: 20 })]),
		);
		expect(result.absorbed).toBe(10);
		expect(result.aquiferNitrogen).toBeCloseTo(0.4, 9);
		expect(result.buildings[0]).toEqual({ id: "a", service: 1, cause: null });
	});

	test("overflows on-site wastewater the soil cannot take", () => {
		let result = solveSanitation(
			component([building("a", { sewered: false, onSiteAbsorption: 4 })]),
		);
		expect(result.absorbed).toBe(4);
		expect(result.overflow).toBe(6);
		expect(result.buildings[0]?.cause).toBe("septic-overflow");
	});

	test("fails a cesspit standing near the water table", () => {
		let result = solveSanitation(
			component([
				building("a", {
					sewered: false,
					onSiteAbsorption: 20,
					waterTableDepth: SEPTIC_MIN_DEPTH - 0.1,
				}),
			]),
		);
		expect(result.absorbed).toBe(0);
		expect(result.overflow).toBe(10);
		expect(result.aquiferNitrogen).toBe(0);
		expect(result.overflowLoads).toEqual({ bod: 2, nitrogen: 0.4 });
		expect(result.buildings[0]).toEqual({ id: "a", service: 0, cause: "septic-overflow" });
	});

	test("serves a building with no wastewater fully", () => {
		let result = solveSanitation(component([building("a", { wastewater: 0 })], { outfall: false }));
		expect(result.buildings[0]).toEqual({ id: "a", service: 1, cause: null });
	});
});
