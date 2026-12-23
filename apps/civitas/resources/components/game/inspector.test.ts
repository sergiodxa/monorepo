/**
 * The inspector names what stands on a tile the way a player reads it: the building first, by
 * its kind, with the bare tile's street and trees listed only where no building stands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { DAY } from "~/app/services/simulation/calendar";
import { TERRAIN } from "~/app/services/simulation/catalog";
import { Simulation } from "~/app/services/simulation/engine";

import { inspect, intakeRows, riverRows, wasteRows, wellRows } from "./inspector";
import { localeFor } from "./language";
import { createView } from "./view";

const ENGLISH = localeFor("en");

/** A fresh view with one operating house on tiles 10–11, 4–5. */
function viewWithHouse() {
	let view = createView(
		Simulation.create({ seed: "inspector-test", width: 48, height: 32 }).snapshot(),
	);
	view.buildings.clear();
	view.buildings.set("b-347", {
		id: "b-347",
		type: "house",
		x: 10,
		y: 4,
		width: 2,
		height: 2,
		owner: "a-city",
		status: "operating",
		network: null,
		connected: true,
		service: { electricity: 1, water: 1 },
		residents: 3,
		workers: 0,
	});
	return view;
}

describe("inspect", () => {
	test("names the property tax band a home's families pay in, at the city's rate", () => {
		let view = viewWithHouse();
		view.buildings.get("b-347")!.taxBand = "property3";
		let { facts } = inspect(ENGLISH, view, { x: 10, y: 4 });

		expect(facts).toContainEqual([
			ENGLISH.t("inspector.taxBand"),
			`${ENGLISH.t("bills.taxes.property3")} · ${ENGLISH.rate(0.07)}`,
		]);
	});

	test("leads with the building, its residents, power and water and state, and keeps the ground apart", () => {
		let view = viewWithHouse();
		let { facts, ground } = inspect(ENGLISH, view, { x: 10, y: 4 });

		expect(facts.slice(0, 5).map(([label]) => label)).toEqual([
			ENGLISH.t("inspector.building"),
			ENGLISH.t("inspector.residents"),
			ENGLISH.t("inspector.electricity"),
			ENGLISH.t("inspector.water"),
			ENGLISH.t("inspector.status"),
		]);
		expect(facts[0]).toEqual([ENGLISH.t("inspector.building"), "Detached house"]);
		expect(facts.some(([, value]) => value.includes("b-347"))).toBe(false);
		expect(facts.map(([label]) => label)).not.toContain(ENGLISH.t("inspector.road"));
		expect(ground.map(([label]) => label)).toContain(ENGLISH.t("inspector.terrain"));
	});

	test("tells a place by its area in square metres, never by tile coordinates", () => {
		let view = viewWithHouse();
		let { facts, ground } = inspect(ENGLISH, view, { x: 10, y: 4 });
		let values = [...facts, ...ground].map(([, value]) => value);

		expect(facts).toContainEqual([
			ENGLISH.t("inspector.area"),
			`${ENGLISH.integer(4 * view.tileSizeMeters ** 2)} m²`,
		]);
		expect(values.some((value) => /\b10, 4\b|\b4, 10\b/.test(value))).toBe(false);
	});

	test("lists the street and trees of a tile where nothing stands", () => {
		let { facts, ground } = inspect(ENGLISH, viewWithHouse(), { x: 30, y: 20 });
		let labels = facts.map(([label]) => label);

		expect(labels).toContain(ENGLISH.t("inspector.road"));
		expect(labels).toContain(ENGLISH.t("inspector.trees"));
		expect(labels).not.toContain(ENGLISH.t("inspector.building"));
		expect(ground).toEqual([]);
	});

	test("says when a private campus will close and why, once it has announced it", () => {
		let view = viewWithHouse();
		let house = view.buildings.get("b-347")!;
		view.buildings.set("b-347", { ...house, type: "privateUniversity" });
		let row = () =>
			inspect(ENGLISH, view, { x: 10, y: 4 }).facts.find(
				([label]) => label === ENGLISH.t("inspector.closing"),
			);
		expect(row()).toBeUndefined();
		view.stats = {
			...view.stats,
			higherEducation: { ...view.stats.higherEducation!, closing: [{ building: "b-347", at: 0 }] },
		};
		expect(row()?.[1]).toMatch(/^Closes .*: too few families can pay\./);
	});

	test("tells a ward's inspector how the city's residency trains its specialists", () => {
		let view = viewWithHouse();
		let house = view.buildings.get("b-347")!;
		view.buildings.set("b-347", { ...house, type: "ward" });
		view.stats = {
			...view.stats,
			higherEducation: {
				...view.stats.higherEducation!,
				residency: {
					places: 130,
					residents: 96,
					entrants: 30,
					specialists: 40,
					needed: 75,
					teaching: 4,
				},
			},
		};
		let facts = inspect(ENGLISH, view, { x: 10, y: 4 }).facts;
		let value = (label: string) => facts.find(([each]) => each === label)?.[1];

		expect(value(ENGLISH.t("inspector.residency"))).toBe("In the city, 96 residents in 130 places");
		expect(value(ENGLISH.t("inspector.specialistsRow"))).toBe("40 working of 75 needed");
		view.buildings.set("b-347", { ...house, type: "clinic" });
		expect(
			inspect(ENGLISH, view, { x: 10, y: 4 }).facts.some(
				([label]) => label === ENGLISH.t("inspector.residency"),
			),
		).toBe(false);
	});
});

describe("wasteRows", () => {
	/** The waste report the engine sends, with a landfill filling, an idle dump and a depot. */
	function report() {
		return {
			made: 40,
			collected: 30,
			regional: 10,
			backlog: 0,
			districts: [],
			depots: [{ building: "b-depot", use: 0.75 }],
			sites: [
				{
					building: "b-fill",
					type: "landfill",
					fill: 0.25,
					yearsLeft: 6.4,
					received: 40,
					monthly: 3_500_000,
				},
				{
					building: "b-dump",
					type: "openDump",
					fill: 0,
					yearsLeft: null,
					received: 0,
					monthly: 0,
				},
			],
			capacity: 48,
			quote: { regional: 9_000, own: 12_000 },
			regionalService: true,
			plants: [
				{
					building: "b-plant",
					use: 0.4,
					received: 80,
					capacity: 200,
					monthly: 9_000_000,
					diverted: 24,
					earned: 2_500_000,
				},
				{
					building: "b-burn",
					use: 0.5,
					received: 150,
					capacity: 300,
					monthly: 30_000_000,
					diverted: 120,
					smoke: { pm25: 4.5, nox: 210 },
					electricity: 4_600,
				},
			],
			sorted: 0,
			burned: 0,
			dirt: {},
			dirtShare: 0,
		};
	}

	test("tells how full a landfill is and how many years of room it has left", () => {
		let view = viewWithHouse();
		view.diagnostics = { ...view.diagnostics, waste: report() };
		expect(wasteRows(ENGLISH, view, "b-fill").slice(0, 2)).toEqual([
			["Filled", "25%"],
			["Room left", "Full in 6 years at this rate"],
		]);
		expect(wasteRows(ENGLISH, view, "b-dump")[1]).toEqual(["Room left", "Takes no waste"]);
		expect(wasteRows(ENGLISH, view, "b-depot")).toEqual([["Trucks in use", "75%"]]);
	});

	test("says what each waste building takes in and costs this month", () => {
		let view = viewWithHouse();
		view.diagnostics = { ...view.diagnostics, waste: report() };
		let site = new Map(wasteRows(ENGLISH, view, "b-fill"));
		expect(site.get("Takes in")).toBe("40 t a day");
		expect(site.get("Costs")).toMatch(/35,000 a month$/);
		let plant = new Map(wasteRows(ENGLISH, view, "b-plant"));
		expect(plant.get("Takes in")).toBe("80 of 200 t a day");
		expect(plant.get("Sells materials")).toMatch(/25,000 a month$/);
		expect(plant.get("Kept out of landfill")).toBe("24 t a day");
		expect(plant.has("Smoke")).toBe(false);
	});

	test("weighs an incinerator's landfill saved against its smoke, and says when it pays", () => {
		let view = viewWithHouse();
		view.diagnostics = { ...view.diagnostics, waste: report() };
		let burner = new Map(wasteRows(ENGLISH, view, "b-burn"));
		expect(burner.get("Kept out of landfill")).toBe("120 t a day");
		expect(burner.get("Electricity")).toBe("5 MW");
		expect(burner.get("Smoke")).toBe("4.5 kg of particulates and 210 kg of nitrogen oxides a day");
		expect(burner.get("When it pays")).toContain("large city short of landfill space");
		expect(burner.has("Sells materials")).toBe(false);
	});

	test("adds nothing for other buildings or a game without waste", () => {
		let view = viewWithHouse();
		view.diagnostics = { ...view.diagnostics, waste: report() };
		expect(wasteRows(ENGLISH, view, "b-347")).toEqual([]);
		view.diagnostics = { ...view.diagnostics, waste: null };
		expect(wasteRows(ENGLISH, view, "b-fill")).toEqual([]);
	});
});

describe("intakeRows", () => {
	test("names what a dirty river adds to a pump's treatment, and a clean one adds nothing", () => {
		let view = viewWithHouse();
		view.diagnostics = {
			...view.diagnostics,
			riverQuality: {
				profile: { start: 0, bod: [2, 9] },
				reaches: [],
				intakes: {
					"b-dirty": { treatment: 1.4, grade: "poor" },
					"b-clean": { treatment: 1, grade: "good" },
				},
				upstream: { bod: 2, agreedBod: 2, residents: 0, treated: 0.5, cost: 0 },
			},
		};
		let spanish = localeFor("es");

		expect(intakeRows(spanish, view, "b-dirty")).toEqual([
			["Tratamiento del agua", "+40% de costo: el río acá está malo"],
		]);
		expect(intakeRows(ENGLISH, view, "b-clean")).toEqual([
			["Water treatment", "No extra cost: the river here is clean"],
		]);
		expect(intakeRows(ENGLISH, view, "b-sea-pump")).toEqual([]);
	});
});

describe("wellRows", () => {
	test("names what fouled or salted water adds to a well, and where the nitrate comes from", () => {
		let view = viewWithHouse();
		view.diagnostics = {
			...view.diagnostics,
			groundwaterQuality: {
				nitrate: 50,
				sources: { cesspits: 30, dumps: 5 },
				wells: {
					"b-fouled": { treatment: 1.4, nitrate: 50, salt: 0, source: "cesspits" },
					"b-coast": { treatment: 2.2, nitrate: 12, salt: 0.6, source: null },
				},
			},
		};

		expect(wellRows(localeFor("es"), view, "b-fouled")).toEqual([
			["Tratamiento del agua", "+40% de costo para limpiar el agua"],
			["Nitratos", "50 mg/L, sobre todo de pozos ciegos"],
		]);
		expect(wellRows(ENGLISH, view, "b-coast")).toEqual([
			["Water treatment", "+120% cost to clean its water"],
			["Nitrate", "12 mg/L"],
			["Salt", "Estuary water seeping in: 60% of the way to brackish"],
		]);
		expect(wellRows(ENGLISH, view, "b-river-pump")).toEqual([]);
	});
});

describe("riverRows", () => {
	test("names the grade, organic matter and rubbish of the river's stretch, and nothing on land", () => {
		let view = viewWithHouse();
		let river = { x: 20, y: 20 };
		view.layers.terrain.set(river, TERRAIN.water);
		view.layers.elevation.set(river, 5);
		view.diagnostics = {
			...view.diagnostics,
			riverQuality: {
				profile: { start: 10, bod: [] },
				reaches: [{ from: 10, to: 29, bod: 8.6, grade: "poor", rubbish: 1_240 }],
				intakes: {},
				upstream: { bod: 2, agreedBod: 2, residents: 0, treated: 0.5, cost: 0 },
			},
		};

		expect(riverRows(localeFor("es"), view, river)).toEqual([
			["Agua del río", "malo: 9 mg/L de materia orgánica"],
			["Basura en las orillas", "llenas de basura (1.240 kg)"],
		]);
		expect(riverRows(ENGLISH, view, { x: 2, y: 2 })).toEqual([]);
	});

	test("says when a dredge working the stretch is done, even before the river is measured", () => {
		let view = viewWithHouse();
		let river = { x: 20, y: 20 };
		view.layers.terrain.set(river, TERRAIN.water);
		view.layers.elevation.set(river, 5);
		view.riverDredging = [{ from: 1, to: 1, done: 90 * DAY, columns: { from: 15, to: 24 } }];

		expect(riverRows(ENGLISH, view, river)).toEqual([
			[
				ENGLISH.t("inspector.dredging"),
				ENGLISH.t("inspector.dredgingUntil", { date: ENGLISH.date(90 * DAY) }),
			],
		]);
		view.riverDredging = [{ from: 3, to: 3, done: 90 * DAY, columns: { from: 25, to: 34 } }];
		expect(riverRows(ENGLISH, view, river)).toEqual([]);
	});
});
