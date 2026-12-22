/**
 * Tests for the technology catalog: which technologies an era table makes available in a year,
 * which a new building records, how their effects change a type's figures, and that the
 * shipped content refers only to ids it defines.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { BuildingType } from "./catalog";
import type { EraTableEntry, Technology } from "./technology";

import { YEAR } from "./calendar";
import { BUILDING_TYPES } from "./catalog";
import {
	applyTechnologies,
	capabilitiesOf,
	constructionFigures,
	figuresOf,
	yearAt,
	availableTechnologies,
	BUENOS_AIRES_ERA_TABLE,
	catalogProblems,
	ERAS,
	isBuildable,
	technologiesFor,
	TECHNOLOGIES,
} from "./technology";

/** Looks up a shipped building type, failing the test when it is missing. */
function typeOf(id: string): BuildingType {
	let type = BUILDING_TYPES[id];
	if (type === undefined) throw new Error(`no building type ${id}`);
	return type;
}

describe("availableTechnologies", () => {
	test("before the first era nothing is available", () => {
		expect(availableTechnologies(BUENOS_AIRES_ERA_TABLE, 1990)).toEqual([]);
	});

	test("an era's technologies arrive in its first year, sorted by id", () => {
		expect(availableTechnologies(BUENOS_AIRES_ERA_TABLE, 2025)).toEqual([
			"crystalline-pv",
			"diesel-generation",
			"fixed-speed-pumping",
			"variable-speed-drives",
		]);
		expect(availableTechnologies(BUENOS_AIRES_ERA_TABLE, 2030)).toContain("tracking-bifacial-pv");
		expect(availableTechnologies(BUENOS_AIRES_ERA_TABLE, 2029)).not.toContain(
			"tracking-bifacial-pv",
		);
	});

	test("a later era retires what it names", () => {
		expect(availableTechnologies(BUENOS_AIRES_ERA_TABLE, 2044)).toContain("diesel-generation");
		expect(availableTechnologies(BUENOS_AIRES_ERA_TABLE, 2045)).not.toContain("diesel-generation");
	});

	test("with retirement off, a retired technology stays available", () => {
		expect(availableTechnologies(BUENOS_AIRES_ERA_TABLE, 2050, { retire: false })).toContain(
			"diesel-generation",
		);
	});

	test("a technology a later era introduces again comes back", () => {
		let table: EraTableEntry[] = [
			{ era: "present", from: 2015 },
			{ era: "late", from: 2045 },
			{ era: "revival", from: 2060 },
		];
		let eras = {
			...ERAS,
			revival: { id: "revival", name: "Revival", introduces: ["diesel-generation"], retires: [] },
		};
		expect(availableTechnologies(table, 2050, { eras })).not.toContain("diesel-generation");
		expect(availableTechnologies(table, 2060, { eras })).toContain("diesel-generation");
	});
});

describe("isBuildable", () => {
	test("a type is buildable when every technology it requires is available", () => {
		let available = availableTechnologies(BUENOS_AIRES_ERA_TABLE, 2025);
		expect(isBuildable(typeOf("generator"), available)).toBe(true);
		expect(isBuildable(typeOf("solar"), available)).toBe(true);
	});

	test("a type whose technology is retired is not", () => {
		expect(
			isBuildable(typeOf("generator"), availableTechnologies(BUENOS_AIRES_ERA_TABLE, 2045)),
		).toBe(false);
	});

	test("a type that requires nothing is always buildable", () => {
		expect(isBuildable(typeOf("house"), [])).toBe(true);
	});
});

describe("technologiesFor", () => {
	test("records the type's required technologies and every matching improvement, sorted", () => {
		let available = availableTechnologies(BUENOS_AIRES_ERA_TABLE, 2025);
		expect(technologiesFor(typeOf("waterPump"), available)).toEqual([
			"fixed-speed-pumping",
			"variable-speed-drives",
		]);
	});

	test("an improvement for another type is not recorded", () => {
		let available = availableTechnologies(BUENOS_AIRES_ERA_TABLE, 2030);
		expect(technologiesFor(typeOf("generator"), available)).toEqual(["diesel-generation"]);
	});

	test("an improvement targeting a category reaches every type in it", () => {
		let available = availableTechnologies(BUENOS_AIRES_ERA_TABLE, 2030);
		expect(technologiesFor(typeOf("house"), available)).toEqual(["efficient-appliances"]);
		expect(technologiesFor(typeOf("mixedUse"), available)).toEqual(["efficient-appliances"]);
	});

	test("an enabling technology of another type is never recorded", () => {
		let available = availableTechnologies(BUENOS_AIRES_ERA_TABLE, 2030);
		expect(technologiesFor(typeOf("solar"), available)).not.toContain("diesel-generation");
	});
});

describe("applyTechnologies", () => {
	test("with no technology the figures are the type's own", () => {
		let pump = typeOf("waterPump");
		expect(applyTechnologies(pump, [])).toEqual({
			capabilities: pump.capabilities,
			constructionCost: pump.constructionCost,
			monthlyUpkeep: pump.monthlyUpkeep,
		});
	});

	test("an improvement multiplies the field it names", () => {
		let pump = typeOf("waterPump");
		let figures = applyTechnologies(pump, ["fixed-speed-pumping", "variable-speed-drives"]);
		expect(figures.capabilities.electricityDemand).toBeCloseTo(
			(pump.capabilities.electricityDemand ?? 0) * 0.7,
			12,
		);
		expect(figures.capabilities.waterProduction).toBe(pump.capabilities.waterProduction);
	});

	test("effects on cost and on output apply together", () => {
		let solar = typeOf("solar");
		let figures = applyTechnologies(solar, ["crystalline-pv", "tracking-bifacial-pv"]);
		expect(figures.constructionCost).toBeCloseTo(solar.constructionCost * 1.1, 6);
		expect(figures.capabilities.electricityProduction).toBeCloseTo(
			(solar.capabilities.electricityProduction ?? 0) * 1.2,
			9,
		);
	});

	test("counts of people and places stay whole", () => {
		let custom: Record<string, Technology> = {
			crowding: {
				id: "crowding",
				name: "Crowding",
				kind: "improving",
				effects: [{ target: { type: "house" }, field: "housing", factor: 1.3 }],
				renovationShare: 0.2,
			},
		};
		let figures = applyTechnologies(typeOf("house"), ["crowding"], custom);
		expect(Number.isInteger(figures.capabilities.housing)).toBe(true);
	});

	test("the type's own figures are left untouched", () => {
		let pump = typeOf("waterPump");
		let before = structuredClone(pump);
		applyTechnologies(pump, ["variable-speed-drives"]);
		expect(pump).toEqual(before);
	});
});

describe("the shipped content", () => {
	test("refers only to technologies, eras and types it defines", () => {
		expect(catalogProblems()).toEqual([]);
	});

	test("every technology's id is its key", () => {
		for (let [key, technology] of Object.entries(TECHNOLOGIES)) expect(technology.id).toBe(key);
	});

	test("every era's id is its key", () => {
		for (let [key, era] of Object.entries(ERAS)) expect(era.id).toBe(key);
	});

	test("the utility types require their generation's technology", () => {
		expect(typeOf("generator").requires).toEqual(["diesel-generation"]);
		expect(typeOf("solar").requires).toEqual(["crystalline-pv"]);
		expect(typeOf("waterPump").requires).toEqual(["fixed-speed-pumping"]);
	});

	test("reports an unknown era or technology, and a type requiring an improvement", () => {
		let problems = catalogProblems({
			eraTable: [{ era: "missing-era", from: 2000 }],
			types: {
				...BUILDING_TYPES,
				odd: { ...typeOf("house"), id: "odd", requires: ["missing-tech", "variable-speed-drives"] },
			},
		});
		expect(problems).toEqual([
			"era table names unknown era missing-era",
			"type odd requires unknown technology missing-tech",
			"type odd requires improving technology variable-speed-drives",
		]);
	});
});

describe("capabilitiesOf", () => {
	test("a building with no technology record reads its type's capabilities", () => {
		expect(capabilitiesOf({ type: "solar" })).toEqual(BUILDING_TYPES.solar?.capabilities);
	});

	test("a building reads the capabilities of the technologies it was built with", () => {
		let tracked = capabilitiesOf({
			type: "solar",
			technology: ["crystalline-pv", "tracking-bifacial-pv"],
		});
		expect(tracked.electricityProduction).toBeCloseTo(
			(BUILDING_TYPES.solar?.capabilities.electricityProduction ?? 0) * 1.2,
			9,
		);
	});

	test("tracking bifacial panels raise a large solar farm's output by a quarter", () => {
		let tracked = capabilitiesOf({
			type: "solarPark",
			technology: ["crystalline-pv", "tracking-bifacial-pv"],
		});
		expect(tracked.electricityProduction).toBeCloseTo(125_000, 6);
	});

	test("an unknown type has no capabilities", () => {
		expect(capabilitiesOf({ type: "missing" })).toEqual({});
	});
});

describe("figuresOf", () => {
	test("equal technology lists share one figures object", () => {
		let first = figuresOf({ type: "solar", technology: ["crystalline-pv"] });
		let second = figuresOf({ type: "solar", technology: ["crystalline-pv"] });

		expect(second).toBe(first);
	});

	test("one technology list read for two types gives each type's figures", () => {
		let technology = ["crystalline-pv"];

		expect(figuresOf({ type: "solar", technology })).toEqual(
			applyTechnologies(typeOf("solar"), technology),
		);
		expect(figuresOf({ type: "house", technology })).toEqual(
			applyTechnologies(typeOf("house"), technology),
		);
	});

	test("a building that renovates reads its new list's figures", () => {
		let building = { type: "solar", technology: ["crystalline-pv"] };
		let before = figuresOf(building).capabilities.electricityProduction ?? 0;

		building.technology = ["crystalline-pv", "tracking-bifacial-pv"];

		expect(figuresOf(building).capabilities.electricityProduction).toBeCloseTo(before * 1.2, 9);
	});
});

describe("constructionFigures", () => {
	let settings = { startYear: 2025, retireTechnology: "by-era" } as const;

	test("the year advances with the game from its start year", () => {
		expect(yearAt(2025, 0)).toBe(2025);
		expect(yearAt(2025, 5 * YEAR + 1)).toBe(2030);
	});

	test("records the type's requirements and the improvements its era offers", () => {
		expect(constructionFigures(typeOf("waterPump"), settings, 0)?.technology).toEqual([
			"fixed-speed-pumping",
			"variable-speed-drives",
		]);
	});

	test("prices construction with the recorded technologies", () => {
		let solar = constructionFigures(typeOf("solar"), settings, 5 * YEAR);
		expect(solar?.technology).toEqual(["crystalline-pv", "tracking-bifacial-pv"]);
		expect(solar?.figures.constructionCost).toBeCloseTo(typeOf("solar").constructionCost * 1.1, 6);
	});

	test("refuses a type once its era retires a technology it requires", () => {
		expect(constructionFigures(typeOf("generator"), settings, 20 * YEAR)).toBeNull();
		expect(
			constructionFigures(
				typeOf("generator"),
				{ ...settings, retireTechnology: "never" },
				20 * YEAR,
			),
		).not.toBeNull();
	});
});
