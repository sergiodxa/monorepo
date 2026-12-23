/**
 * Street litter on the page: a street's colour by its band, the road card's row with the cause on
 * the dirtiest street, the dirtiest street's facts in the engine's figures, and the tile that
 * frames it on the map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { DistrictCoverage, LitterReport } from "~/app/services/simulation/litter";

import { Simulation } from "~/app/services/simulation/engine";
import { segmentTiles } from "~/app/services/simulation/road-graph";

import { localeFor } from "./language";
import {
	LITTER_BANDS,
	dirtiestFacts,
	dirtiestTile,
	litterColor,
	litterDistricts,
	litterRows,
	readLitterLevelCommand,
} from "./litter-view";
import { applyChanges, createView } from "./view";

const SPANISH = localeFor("es");

/** A city with one street the player built, and its view with that street's segment. */
function streetCity() {
	let simulation = Simulation.create({ seed: "litter-test", width: 48, height: 32 });
	let view = createView(simulation.snapshot());
	simulation.execute({
		type: "build-road",
		actor: view.player,
		from: { x: 20, y: 6 },
		to: { x: 20, y: 12 },
	});
	applyChanges(view, simulation.takeChanges());
	let segment = Object.values(view.roads.segments).find((entry) => entry.owner !== "")!;
	return { view, segment };
}

/** A litter report with `segment` the dirtiest street at `dirt`, short of sweepers. */
function report(segment: string, dirt: number): LitterReport {
	return {
		sweeping: "basic",
		bins: "few",
		campaign: false,
		habit: 0.5,
		habitTarget: 0.45,
		schooled: 0,
		costs: { sweeping: 1_200, bins: 80, campaign: 0 },
		levelCosts: {
			sweeping: { none: 0, basic: 1_200, standard: 2_400, intensive: 3_360 },
			bins: {
				few: { monthly: 80, install: 0 },
				enough: { monthly: 160, install: 9_600 },
				many: { monthly: 240, install: 19_200 },
			},
			campaign: 300,
		},
		campaignPaysIn: null,
		share: 0.18,
		dirt: { "4": dirt },
		segments: { [segment]: dirt },
		coverage: {},
		dirtiest: {
			segment,
			street: "NS20",
			district: 4,
			neighbourhood: "",
			dirt,
			cause: "under-swept",
			shops: 6,
			busStop: true,
			sweptEveryDays: 3,
			binsShare: 0.5,
			habit: 0.5,
		},
	};
}

test("colours a street by the band its litter falls in", () => {
	expect(litterColor(0.05)).toBe(LITTER_BANDS[0]!.color);
	expect(litterColor(0.2)).toBe(LITTER_BANDS[1]!.color);
	expect(litterColor(0.55)).toBe(LITTER_BANDS[2]!.color);
});

test("tells the road card how littered the street is, and why on the dirtiest", () => {
	let { segment, view } = streetCity();
	let tile = segmentTiles(view.roads, segment)[0]!;
	expect(litterRows(SPANISH, view, tile)).toEqual([]);

	view.diagnostics = { ...view.diagnostics, litter: report(segment.id, 0.46) };
	expect(litterRows(SPANISH, view, tile)).toEqual([
		["Basura en la calle", "muy sucia (46%)"],
		["La más sucia de la ciudad", "los barrenderos no dan abasto"],
	]);
	expect(litterRows(SPANISH, view, { x: 2, y: 2 })).toEqual([]);
});

test("lists what makes the dirtiest street dirty, and the tile that frames it", () => {
	let { segment, view } = streetCity();
	let dirtiest = report(segment.id, 0.46).dirtiest!;

	expect(dirtiestFacts(SPANISH, dirtiest)).toBe(
		"barrida cada 3 días · 50% de los cestos que necesita · 6 comercios en el distrito · parada de colectivo",
	);
	expect(dirtiestFacts(SPANISH, { ...dirtiest, sweptEveryDays: null, busStop: false })).toBe(
		"nadie la barre · 50% de los cestos que necesita · 6 comercios en el distrito",
	);
	expect(segmentTiles(view.roads, segment)).toContainEqual(dirtiestTile(view, dirtiest));
});

/** A district's coverage named `neighbourhood`, set apart from the city when `own`. */
function coverage(neighbourhood: string, own = false): DistrictCoverage {
	return {
		neighbourhood,
		sweeping: { have: 1.5, need: 3, level: own ? "standard" : "basic", own },
		bins: { have: 20, need: 40, level: "few", own: false },
		costs: {
			sweeping: { none: 0, basic: 300, standard: 600, intensive: 840 },
			bins: {
				few: { monthly: 20, install: 0 },
				enough: { monthly: 40, install: 8_000 },
				many: { monthly: 60, install: 16_000 },
			},
		},
	};
}

test("lists districts set apart first, then the most littered, named by neighbourhood", () => {
	let litter = {
		...report("s-1", 0.3),
		dirt: { "3": 0.1, "7": 0.42, "9": 0.05 },
		coverage: { "3": coverage("Palermo"), "7": coverage(""), "9": coverage("Belgrano", true) },
	};

	expect(litterDistricts(SPANISH, litter).map((row) => [row.district, row.name])).toEqual([
		[9, "Belgrano"],
		[7, "Distrito 7"],
		[3, "Palermo"],
	]);
});

test("reads a district's levels, an empty choice following the city", () => {
	let data = new FormData();
	data.set("district", "7");
	data.set("sweeping", "intensive");
	data.set("bins", "");

	expect(readLitterLevelCommand(data, "set-litter-level", "g-1")).toEqual({
		type: "set-litter-level",
		actor: "g-1",
		district: 7,
		sweeping: "intensive",
		bins: null,
	});
	data.set("bins", "plenty");
	expect(readLitterLevelCommand(data, "set-litter-level", "g-1")).toBeNull();
	expect(readLitterLevelCommand(data, "set-tax", "g-1")).toBeNull();
});
