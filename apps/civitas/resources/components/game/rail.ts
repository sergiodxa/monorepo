/**
 * The tool categories the HUD's rail opens, so the rail and its flyouts read one list. Networks
 * come from the engine's network list and services from catalog categories, so new content
 * appears with no change here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { iife } from "@sdxc/iife";

import type { BuildingCategory, BuildingType } from "~/app/services/simulation/catalog";
import type { PowerTerms } from "~/app/services/simulation/power-offers";
import type { CityRunningCost } from "~/app/services/simulation/protocol";
import type { GameSettings } from "~/app/services/simulation/settings";
import type { MonthlyRecord } from "~/app/services/simulation/types";
import type { NetworkListing } from "~/app/services/simulation/utility-networks";

import { coreContent } from "~/app/services/content/core";
import { BUILDING_TYPES } from "~/app/services/simulation/catalog";
import { programmeOf } from "~/app/services/simulation/higher-education";
import { toUnits } from "~/app/services/simulation/money";
import {
	INSTITUTE_FUNDED_FROM,
	UNIVERSITY_FUNDED_FROM,
} from "~/app/services/simulation/systems/higher-education";
import { networkListings } from "~/app/services/simulation/utility-networks";
import { TRUCK_TONNES_PER_DAY } from "~/app/services/simulation/waste";

import type { Locale } from "./language";
import type { Overlays } from "./renderer";
import type { Tool } from "./tools";

import { PLACEABLE_TYPES, ZONE_TOOLS } from "./tools";

/** A rail button that opens a flyout of tools; its label lives in the bundles under `rail`. */
export type RailCategory = "land" | "zones" | "transport" | "networks" | "services";

/**
 * The `purposes.*` line each building tool shows while it is picked, saying what it is for before
 * the player places it; tools without one show only the preview's price line.
 */
const TOOL_PURPOSES: Readonly<
	Record<
		string,
		| "purposes.outfall"
		| "purposes.sewageWorks"
		| "purposes.wasteDepot"
		| "purposes.wasteDepotLarge"
		| "purposes.openDump"
		| "purposes.landfill"
		| "purposes.recyclingPlant"
		| "purposes.incinerator"
	>
> = {
	sewageOutfall: "purposes.outfall",
	sewageLagoons: "purposes.sewageWorks",
	treatmentPlantSmall: "purposes.sewageWorks",
	treatmentPlant: "purposes.sewageWorks",
	treatmentPlantLarge: "purposes.sewageWorks",
	pretreatmentWorks: "purposes.sewageWorks",
	wasteDepot: "purposes.wasteDepot",
	wasteDepotLarge: "purposes.wasteDepotLarge",
	openDump: "purposes.openDump",
	landfill: "purposes.landfill",
	recyclingPlant: "purposes.recyclingPlant",
	incinerator: "purposes.incinerator",
};

/** What the picked building tool is for, in a sentence or two; undefined for any other tool. */
export function toolPurpose(locale: Locale, tool: Tool): string | undefined {
	if (tool === "dredge") return locale.t("dredge.purpose");
	if (!tool.startsWith("build:")) return undefined;
	let key = TOOL_PURPOSES[tool.slice(6)];
	return key === undefined ? undefined : locale.t(key);
}

/** Residents whose sewage a cubic metre a day of treatment serves, at 0.25 m³ each. */
const RESIDENTS_PER_CUBIC_METRE = 4;

/** The catalog categories the services flyout lists, each under its own heading. */
export type ServiceCategory = "education" | "health" | "park" | "port" | "waste" | "transport";

const SERVICE_CATEGORIES: ReadonlyArray<ServiceCategory> = [
	"education",
	"health",
	"park",
	"port",
	"waste",
	"transport",
];

/**
 * Every network the engine models, in its solving order, with the placeable buildings that
 * produce it; a network with no producer yet still lists its lines.
 */
export function networkMenu(): NetworkListing[] {
	let placeable = new Set(PLACEABLE_TYPES.map((type) => type.id));
	return networkListings(coreContent()).map((listing) => ({
		...listing,
		producers: listing.producers.filter((id) => placeable.has(id)),
	}));
}

/** The rail's flyouts, top to bottom, each with the tools it lists in order. */
export const RAIL_CATEGORIES: ReadonlyArray<{ id: RailCategory; tools: Tool[] }> = [
	{ id: "land", tools: ["grade", "demolish", "buy-land", ...buildTools(["industrial"])] },
	{ id: "zones", tools: ZONE_TOOLS.map((zone): Tool => `zone:${zone.zone}`) },
	{ id: "transport", tools: ["road"] },
	{
		id: "networks",
		tools: networkMenu().flatMap(networkTools),
	},
	{ id: "services", tools: serviceGroups().flatMap((group) => group.tools) },
];

/**
 * The tools a network's group lists: a build tool per placeable producer, for water the river
 * reservoir, which is marked out by dragging instead of placed, and for sewers the aeration barge
 * that cleans what the outfalls leave in the river.
 */
export function networkTools(network: { id: string; producers: ReadonlyArray<string> }): Tool[] {
	let tools = network.producers.map((id): Tool => `build:${id}`);
	if (network.id === "water") return [...tools, "reservoir"];
	if (network.id === "sewer")
		return [...tools, "build:riverAerator", "build:riverBarrier", "dredge"];
	return tools;
}

/** A services flyout group: one catalog category under its own heading, with its build tools. */
export interface ServiceGroup {
	category: ServiceCategory;
	tools: Tool[];
}

/** The services flyout's groups in rail order, leaving out categories with nothing to place. */
export function serviceGroups(): ServiceGroup[] {
	return SERVICE_CATEGORIES.map((category) => ({ category, tools: groupTools(category) })).filter(
		(group) => group.tools.length > 0,
	);
}

/** A services group's tools: its build tools, and for transport the bus line drawn after its depot. */
function groupTools(category: ServiceCategory): Tool[] {
	let tools = buildTools([category]);
	return category === "transport" && tools.length > 0 ? [...tools, "bus-line"] : tools;
}

/** The build tools for every placeable type in `categories`, in catalog order. */
function buildTools(categories: ReadonlyArray<BuildingCategory>): Tool[] {
	return PLACEABLE_TYPES.filter((type) => categories.includes(type.category)).map(
		(type): Tool => `build:${type.id}`,
	);
}

/** The flyout a tool lives in; the inspector, which has its own rail button, lives in none. */
export function categoryOf(tool: Tool): RailCategory | null {
	return RAIL_CATEGORIES.find((category) => category.tools.includes(tool))?.id ?? null;
}

/**
 * A flyout's tools split into everyday buildings and the large works the catalog marks `major`,
 * each in its given order, so a list shows the big plants apart instead of among the small.
 */
export function byScale(tools: ReadonlyArray<Tool>): { everyday: Tool[]; major: Tool[] } {
	let everyday: Tool[] = [];
	let major: Tool[] = [];
	for (let tool of tools) {
		let type = tool.startsWith("build:") ? BUILDING_TYPES[tool.slice(6)] : undefined;
		(type?.scale === "major" || tool === "reservoir" ? major : everyday).push(tool);
	}
	return { everyday, major };
}

/**
 * Who pays a public college to run, for its build card: the city until the size at which a
 * higher government takes it over, institutes by the province and universities by whoever
 * `funding` names, or the city at any size when the city funds its universities itself.
 */
export function fundingLine(
	locale: Locale,
	type: BuildingType,
	funding: GameSettings["universityFunding"],
): string | undefined {
	let teaches = type.teaches ?? [];
	if (type.developer !== "government" || teaches.length === 0) return undefined;
	let university = teaches.every((id) => programmeOf(id)?.tier === "university");
	if (university && funding === "city") return locale.t("toolCard.cityPaysAlways");
	return locale.t("toolCard.cityPaysUntil", {
		residents: locale.integer(university ? UNIVERSITY_FUNDED_FROM : INSTITUTE_FUNDED_FROM),
	});
}

/** A card's monthly cost line, and whether it would take more than the city has left each month. */
export interface RunningLine {
	text: string;
	over: boolean;
}

/**
 * What a building costs the city a month, upkeep and staff together, then the staff's share;
 * `over` when it exceeds what the treasury had left last month, so an unaffordable service shows
 * before it is built. A building another government pays names it and costs the city nothing.
 * Null for a type that costs nothing to run.
 */
export function runningLine(
	locale: Locale,
	cost: CityRunningCost | undefined,
	last: MonthlyRecord | undefined,
	payerName?: string,
): RunningLine | null {
	if (cost === undefined) return null;
	let total = cost.upkeep + cost.wages;
	if (total <= 0) return null;
	if (cost.payer !== undefined) {
		let payer = payerName ?? cost.payer;
		return {
			text: locale.t("toolCard.runningPaidBy", { payer, total: locale.money(total) }),
			over: false,
		};
	}
	let text =
		cost.wages > 0
			? locale.t("toolCard.runningWithWages", {
					total: locale.money(total),
					wages: locale.money(cost.wages),
				})
			: locale.t("toolCard.running", { total: locale.money(total) });
	if (last === undefined) return { text, over: false };
	let { income, expenses } = last.accounts.treasury;
	return { text, over: total > toUnits(income - expenses) };
}

/** A power in kW as a card reads it: in kW, MW or GW, whichever keeps the number short. */
export function powerText(locale: Locale, kilowatts: number): string {
	if (kilowatts >= 1_000_000) {
		return locale.t("toolCard.gw", { amount: locale.integer(kilowatts / 1_000_000) });
	}
	if (kilowatts >= 1_000)
		return locale.t("toolCard.mw", { amount: locale.integer(kilowatts / 1_000) });
	return locale.t("toolCard.kw", { amount: locale.integer(kilowatts) });
}

/**
 * What sets a power producer apart in its flyout: its capacity, and with the engine's `terms` what a
 * kWh costs over its life and how long it takes to repay; before they arrive, a contract's price
 * from the catalog. Nothing for any other tool.
 */
export function toolDetail(
	locale: Locale,
	tool: Tool,
	terms?: PowerTerms,
	funding?: GameSettings["universityFunding"],
): string | undefined {
	if (!tool.startsWith("build:")) return undefined;
	let type = BUILDING_TYPES[tool.slice(6)];
	if (funding !== undefined && type !== undefined) {
		let payer = fundingLine(locale, type, funding);
		if (payer !== undefined) return payer;
	}
	let capabilities = type?.capabilities;
	let treats = capabilities?.wastewaterTreatment;
	if (treats !== undefined) {
		return locale.t("toolCard.treats", {
			volume: locale.integer(treats),
			residents: locale.integer(treats * RESIDENTS_PER_CUBIC_METRE),
		});
	}
	if (type?.outfall === true) return locale.t("toolCard.outfall");
	if (capabilities?.wasteTrucks !== undefined) {
		return locale.t("toolCard.collects", {
			tonnes: locale.integer(capabilities.wasteTrucks * TRUCK_TONNES_PER_DAY),
		});
	}
	if (capabilities?.wasteSorting !== undefined) {
		return locale.t("toolCard.sorts", { tonnes: locale.integer(capabilities.wasteSorting) });
	}
	if (capabilities?.wasteFill !== undefined) {
		return locale.t("toolCard.holds", { tonnes: locale.integer(capabilities.wasteFill) });
	}
	let kilowatts = capabilities?.electricityProduction;
	if (kilowatts === undefined) return undefined;
	let capacity = powerText(locale, kilowatts);
	if (terms !== undefined) {
		let quoted = locale.t("toolCard.contract", {
			capacity,
			price: locale.price(toUnits(terms.costPerKWh)),
		});
		let payback = iife(() => {
			if (terms.paybackMonths === null) return locale.t("toolCard.neverPays");
			if (terms.paybackMonths < 12) {
				return locale.t("toolCard.paybackMonths", {
					months: Math.max(1, Math.round(terms.paybackMonths)),
				});
			}
			return locale.t("toolCard.payback", {
				years: Math.max(1, Math.round(terms.paybackMonths / 12)),
			});
		});
		return `${quoted} · ${payback}`;
	}
	let price = capabilities?.electricityPrice;
	return price === undefined
		? capacity
		: locale.t("toolCard.contract", { capacity, price: locale.price(price) });
}

/** Each utility network's overlay, by network id. */
const NETWORK_OVERLAYS = {
	electricity: "electricity",
	water: "water",
	sewer: "sewerage",
} as const satisfies Record<string, keyof Overlays>;

/** The utility network a tool builds for, or null for a tool of another system. */
export function toolNetwork(tool: Tool): string | null {
	return networkMenu().find((network) => networkTools(network).includes(tool))?.id ?? null;
}

/**
 * The overlays once `tool` is picked: every utility network's overlay closes except the one the
 * tool builds for, so its legend leaves with it. Inspect keeps whatever the player was looking at.
 */
export function overlaysForTool(overlays: Overlays, tool: Tool): Overlays {
	if (tool === "inspect") return overlays;
	let network = toolNetwork(tool);
	let next = { ...overlays };
	for (let [id, overlay] of Object.entries(NETWORK_OVERLAYS)) {
		if (id !== network) next[overlay] = false;
	}
	return next;
}
