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
	litterNeighbourhoods,
	litterRows,
	readLitterLevelCommands,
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
function coverage(neighbourhood: string, own = false, need = 3): DistrictCoverage {
	return {
		neighbourhood,
		sweeping: { have: 1.5, need, level: own ? "standard" : "basic", own },
		bins: { have: 20, need: need === 0 ? 0 : 40, level: "few", own: false },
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

test("sums a neighbourhood's districts into one row, set apart first, then the most littered", () => {
	let litter = {
		...report("s-1", 0.3),
		dirt: { "3": 0.1, "4": 0.3, "7": 0.42, "8": 0, "9": 0.05 },
		coverage: {
			"3": coverage("Palermo"),
			"4": coverage("Palermo"),
			"7": coverage(""),
			"8": coverage("Núñez", false, 0),
			"9": coverage("Belgrano", true),
		},
	};

	let rows = litterNeighbourhoods(SPANISH, litter);
	expect(rows.map((row) => [row.name, row.districts])).toEqual([
		["Belgrano", [9]],
		["Sin barrio", [7]],
		["Palermo", [3, 4]],
	]);
	let palermo = rows[2]!;
	expect(palermo.dirt).toBe(0.3);
	expect(palermo.sweeping).toEqual({ have: 3, need: 6, level: "city" });
	expect(palermo.costs.sweeping.standard).toBe(1_200);
	expect(palermo.costs.bins.enough).toEqual({ monthly: 80, install: 16_000 });
	expect(rows[0]!.sweeping.level).toBe("standard");
});

test("calls a neighbourhood mixed when its districts sweep at different levels", () => {
	let litter = {
		...report("s-1", 0.3),
		coverage: { "3": coverage("Palermo"), "4": coverage("Palermo", true) },
	};

	expect(litterNeighbourhoods(SPANISH, litter)[0]!.sweeping.level).toBe("mixed");
});

test("sends one level command per district of the neighbourhood, keeping what stays mixed", () => {
	let data = new FormData();
	data.set("districts", "3,7");
	data.set("sweeping", "intensive");
	data.set("bins", "");

	expect(readLitterLevelCommands(data, "set-litter-level", "g-1")).toEqual([
		{ type: "set-litter-level", actor: "g-1", district: 3, sweeping: "intensive", bins: null },
		{ type: "set-litter-level", actor: "g-1", district: 7, sweeping: "intensive", bins: null },
	]);
	data.set("sweeping", "keep");
	expect(readLitterLevelCommands(data, "set-litter-level", "g-1")).toEqual([
		{ type: "set-litter-level", actor: "g-1", district: 3, bins: null },
		{ type: "set-litter-level", actor: "g-1", district: 7, bins: null },
	]);
	data.set("bins", "plenty");
	expect(readLitterLevelCommands(data, "set-litter-level", "g-1")).toEqual([]);
	expect(readLitterLevelCommands(data, "set-tax", "g-1")).toEqual([]);
});
