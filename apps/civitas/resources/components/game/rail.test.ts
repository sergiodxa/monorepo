/**
 * The rail's categories: every placeable building lands in one flyout, and the networks flyout
 * lists every network the engine models.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { MonthlyRecord } from "~/app/services/simulation/types";

import { localeFor } from "./language";
import {
	byScale,
	categoryOf,
	networkMenu,
	networkTools,
	overlaysForTool,
	runningLine,
	serviceGroups,
	toolDetail,
	toolPurpose,
} from "./rail";
import { PLACEABLE_TYPES } from "./tools";

test("files every placeable building under a flyout", () => {
	for (let type of PLACEABLE_TYPES) {
		expect(categoryOf(`build:${type.id}`), type.id).not.toBeNull();
	}
	expect(categoryOf("build:well")).toBe("networks");
	expect(categoryOf("build:generator")).toBe("networks");
	expect(categoryOf("build:school")).toBe("services");
	expect(categoryOf("inspect")).toBeNull();
});

test("lists every network the engine models, with its producers", () => {
	let networks = networkMenu();
	expect(networks.map((network) => network.id)).toEqual([
		"electricity",
		"water",
		"sewer",
		"drain",
		"internet",
		"gas",
	]);
	expect(networks.find((network) => network.id === "electricity")?.producers).toContain(
		"generator",
	);
	expect(networks.find((network) => network.id === "water")?.producers).toContain("well");
});

test("hides a type reached only by growing, and lists its first stage", () => {
	let water = networkMenu().find((network) => network.id === "water")!;
	expect(PLACEABLE_TYPES.map((type) => type.id)).not.toContain("estuaryWorks");
	expect(water.producers).toContain("estuaryWorksFirstStage");
	expect(water.producers).not.toContain("estuaryWorks");
});

test("splits large works from everyday buildings, each in its given order", () => {
	let { everyday, major } = byScale([
		"build:well",
		"build:estuaryPlantLarge",
		"inspect",
		"build:estuaryWorksFirstStage",
	]);
	expect(everyday).toEqual(["build:well", "inspect"]);
	expect(major).toEqual(["build:estuaryPlantLarge", "build:estuaryWorksFirstStage"]);
});

test("lists the river reservoir among the networks' major works", () => {
	expect(categoryOf("reservoir")).toBe("networks");
	expect(byScale(["reservoir"]).major).toEqual(["reservoir"]);
	expect(networkTools({ id: "water", producers: [] })).toEqual(["reservoir"]);
	expect(networkTools({ id: "electricity", producers: ["generator"] })).toEqual([
		"build:generator",
	]);
});

test("tells sewage works apart by what they treat, and an outfall by treating nothing", () => {
	let locale = localeFor("es");
	expect(toolDetail(locale, "build:sewageLagoons")).toBe("Trata 1.250 m³ por día · 5.000 vecinos");
	expect(toolDetail(locale, "build:treatmentPlantLarge")).toBe(
		"Trata 250.000 m³ por día · 1.000.000 vecinos",
	);
	expect(toolDetail(locale, "build:sewageOutfall")).toBe(
		"Vuelca sin tratar, hasta que una planta lo trate",
	);
});

test("tells power producers apart by capacity, and contracts by their price a kWh", () => {
	let locale = localeFor("es");
	expect(toolDetail(locale, "build:gridContractSmall")).toMatch(/^10 MW · .*0,14\/kWh$/);
	expect(toolDetail(locale, "build:gridContractLarge")).toMatch(/^1 GW · /);
	expect(toolDetail(locale, "build:generator")).toBe("400 kW");
	expect(toolDetail(locale, "build:well")).toBeUndefined();
	expect(toolDetail(locale, "road")).toBeUndefined();
});

test("quotes the engine's cost a kWh and payback once it has them", () => {
	let english = localeFor("en");
	let terms = { costPerKWh: 9.4, paybackMonths: 95 };
	expect(toolDetail(english, "build:generator", terms)).toMatch(
		/^400 kW · \$0\.09\/kWh · repays in 8 years$/,
	);
	expect(toolDetail(english, "build:generator", { costPerKWh: 12, paybackMonths: 0.4 })).toContain(
		"repays in 1 month",
	);
	expect(toolDetail(english, "build:generator", { costPerKWh: 30, paybackMonths: null })).toContain(
		"never repays",
	);
});

test("names who pays a public college to run, and leaves private and other buildings alone", () => {
	let locale = localeFor("es");
	expect(toolDetail(locale, "build:university", undefined, "nation")).toBe(
		"La paga la ciudad hasta los 30.000 habitantes",
	);
	expect(toolDetail(locale, "build:university", undefined, "city")).toBe(
		"La paga siempre la ciudad",
	);
	expect(toolDetail(locale, "build:institute", undefined, "city")).toBe(
		"La paga la ciudad hasta los 5.000 habitantes",
	);
	expect(toolDetail(locale, "build:privateUniversity", undefined, "nation")).toBeUndefined();
	expect(toolDetail(locale, "build:generator", undefined, "nation")).toBe("400 kW");
});

/** A closed month whose treasury took `income` and spent `expenses`, in centavos. */
function monthWith(income: number, expenses: number): MonthlyRecord {
	let empty = { income: 0, expenses: 0 };
	return {
		accounts: { treasury: { income, expenses }, households: empty, businesses: empty },
	} as MonthlyRecord;
}

test("a public building's card gives its monthly cost with staff, then the staff's share", () => {
	let locale = localeFor("es");
	let line = runningLine(locale, { upkeep: 4_000, wages: 27_000, staff: 30 }, undefined);

	expect(line?.text).toMatch(/^\$\s31\.000 por mes · \$\s27\.000 en sueldos$/);
	expect(line?.over).toBe(false);
	expect(runningLine(locale, { upkeep: 500, wages: 0, staff: 0 }, undefined)?.text).toMatch(
		/^\$\s500 por mes$/,
	);
	expect(runningLine(locale, { upkeep: 0, wages: 0, staff: 0 }, undefined)).toBeNull();
});

test("a monthly cost above what the treasury had left last month is marked", () => {
	let locale = localeFor("en");
	let cost = { upkeep: 4_000, wages: 27_000, staff: 30 };

	expect(runningLine(locale, cost, monthWith(5_000_000, 2_000_000))?.over).toBe(true);
	expect(runningLine(locale, cost, monthWith(9_000_000, 2_000_000))?.over).toBe(false);
	expect(runningLine(locale, cost, monthWith(1_000_000, 2_000_000))?.over).toBe(true);
});

test("a building another government pays names it and costs the city nothing", () => {
	let locale = localeFor("es");
	let cost = { upkeep: 38_000, wages: 294_000, staff: 200, payer: "g-ar" };
	let line = runningLine(locale, cost, monthWith(0, 1_000_000), "la Nación");

	expect(line?.text).toMatch(/^la Nación paga sus \$\s332\.000 por mes$/);
	expect(line?.over).toBe(false);
});

test("says what the sanitation works are for while one is picked, and nothing for other tools", () => {
	let locale = localeFor("es");
	expect(toolPurpose(locale, "build:sewageOutfall")).toMatch(/^Da a las cloacas/);
	expect(toolPurpose(locale, "build:treatmentPlant")).toBe(
		toolPurpose(locale, "build:sewageLagoons"),
	);
	expect(toolPurpose(locale, "build:treatmentPlant")).toMatch(/^Trata lo que llevan/);
	expect(toolPurpose(locale, "build:well")).toBeUndefined();
	expect(toolPurpose(locale, "road")).toBeUndefined();
});

test("files waste under its own services heading, with what each site holds or collects", () => {
	let locale = localeFor("es");
	let waste = serviceGroups().find((group) => group.category === "waste");
	expect(waste?.tools).toEqual([
		"build:wasteDepot",
		"build:wasteDepotLarge",
		"build:openDump",
		"build:recyclingPlant",
		"build:incinerator",
		"build:landfill",
	]);
	expect(toolDetail(locale, "build:wasteDepot")).toBe("Recoge 48 t por día");
	expect(toolDetail(locale, "build:landfill")).toBe("Entran 213.000 t");
	expect(toolDetail(locale, "build:recyclingPlant")).toBe("Separa 150 t por día");
	expect(toolPurpose(locale, "build:recyclingPlant")).toBe(locale.t("purposes.recyclingPlant"));
	expect(toolPurpose(locale, "build:openDump")).toBe(locale.t("purposes.openDump"));
});

test("closes the utility overlays a tool from another system has no use for", () => {
	let sewers = { electricity: false, water: false, sewerage: true, zoning: false };

	expect(overlaysForTool(sewers, "bus-line").sewerage).toBe(false);
	expect(overlaysForTool(sewers, "road").sewerage).toBe(false);
	expect(overlaysForTool(sewers, "build:treatmentPlant").sewerage).toBe(true);
	expect(overlaysForTool(sewers, "build:sewageOutfall").sewerage).toBe(true);
	expect(overlaysForTool(sewers, "inspect")).toBe(sewers);
	expect(overlaysForTool({ ...sewers, zoning: true }, "bus-line").zoning).toBe(true);
});
