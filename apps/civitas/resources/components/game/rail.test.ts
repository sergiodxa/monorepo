/**
 * The rail's categories: every placeable building lands in one flyout, and the networks flyout
 * lists every network the engine models.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { localeFor } from "./language";
import { byScale, categoryOf, networkMenu, networkTools, toolDetail } from "./rail";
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
