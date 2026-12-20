/**
 * The new-city screen's words and form reading: what each preset, setting and option means to a
 * player, and how the submitted form becomes game settings the engine validates. The engine
 * owns the settings and their ranges; this module only names them and reads the form.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type {
	GameSettings,
	InvalidSettings,
	NumberSetting,
	PresetId,
	SettingDefinition,
	SettingGroup,
	SettingKey,
} from "~/app/services/simulation/settings";

import { PRESETS, SETTINGS, settingsFor } from "~/app/services/simulation/settings";

/** Each preset as the screen offers it. */
export const PRESET_COPY: Readonly<Record<PresetId, { name: string; description: string }>> = {
	realistic: {
		name: "Realistic",
		description:
			"You run the city council. Land is leased by tender, old technology retires with each era, and infrastructure wears out and breaks.",
	},
	relaxed: {
		name: "Relaxed",
		description:
			"The same city with fewer surprises: posted land prices, free lease renewals, rare breakdowns and steady weather.",
	},
	sandbox: {
		name: "Sandbox",
		description:
			"Build without pressure: act as any government, nothing breaks or wears, repairs are instant and hazards are off.",
	},
};

/** The advanced panel's sections, in order. */
export const GROUP_NAMES: Readonly<Record<SettingGroup, string>> = {
	government: "Government",
	land: "Land",
	technology: "Technology",
	infrastructure: "Infrastructure",
	transport: "Transport",
	environment: "Environment",
	services: "Schools and clinics",
};

/** What each setting is called on the screen. */
export const SETTING_LABELS: Readonly<Record<SettingKey, string>> = {
	mode: "Who you play",
	landTenure: "Land tenure",
	leaseYearsResidential: "Residential lease",
	leaseYearsCommercial: "Commercial lease",
	leaseYearsIndustrial: "Industrial lease",
	leaseRenewal: "When a lease ends",
	renewalPrice: "Renewing a lease",
	leaseResale: "Selling a lease",
	leaseTransferDuty: "Transfer duty",
	groundRent: "Ground rent",
	landPricing: "Land sales",
	reservePrice: "Minimum price",
	startYear: "Start year",
	retireTechnology: "Old technology",
	privateRenovation: "Private renovation",
	failures: "Breakdowns",
	wear: "Wear",
	repairs: "Repairs",
	busOperation: "Buses",
	weather: "Weather",
	climateTrend: "Climate",
	hazards: "Natural hazards",
	hazardFrequency: "Hazard frequency",
	resourceDiscovery: "Natural resources",
	sewerRequirement: "Sewers needed",
	staffing: "Staff schools and clinics with",
	taxAssignment: "Taxes",
};

/** What each choice's options are called, by setting and option value. */
export const OPTION_LABELS: Readonly<Record<string, string>> = {
	"mode.municipal": "The city council",
	"mode.sandbox": "Any government",
	"landTenure.leasehold": "Leasehold: the city owns the land",
	"landTenure.freehold": "Freehold: owners hold land outright",
	"leaseRenewal.unless-planned": "Renewed unless the city has plans for it",
	"leaseRenewal.always-revert": "Always returns to the city",
	"renewalPrice.premium": "Holder pays a new premium",
	"renewalPrice.free": "Free",
	"leaseResale.free": "Freely",
	"leaseResale.transfer-duty": "With a transfer duty",
	"leaseResale.forbidden": "Not allowed",
	"groundRent.none": "None",
	"groundRent.share-of-premium": "A yearly share of the premium",
	"landPricing.tender": "Tender to the highest bid",
	"landPricing.posted": "Posted prices",
	"retireTechnology.by-era": "Retires with each era",
	"retireTechnology.never": "Never retires",
	"privateRenovation.when-it-pays": "Owners renovate when it pays",
	"privateRenovation.on-order": "Only when the city orders it",
	"failures.off": "Off",
	"failures.rare": "Rare",
	"failures.normal": "Normal",
	"failures.frequent": "Frequent",
	"wear.on": "On",
	"wear.off": "Off",
	"repairs.crews-and-depots": "Crews from depots",
	"repairs.instant": "Instant",
	"busOperation.public": "Run by the city",
	"busOperation.contracted": "Contracted out",
	"weather.normal": "Varies",
	"weather.steady": "Steady",
	"climateTrend.none": "Stable",
	"climateTrend.warming": "Warming",
	"hazards.on": "On",
	"hazards.off": "Off",
	"hazardFrequency.rare": "Rare",
	"hazardFrequency.frequent": "Frequent",
	"resourceDiscovery.survey": "Found by surveying",
	"resourceDiscovery.revealed": "Shown on the map",
	"sewerRequirement.dense": "Above 150 residents per hectare",
	"sewerRequirement.everywhere": "Everywhere",
	"sewerRequirement.nowhere": "Nowhere",
	"staffing.qualified": "Qualified residents",
	"staffing.any": "Anyone",
	"taxAssignment.shared": "The nation levies income tax and shares part back",
	"taxAssignment.local": "The city levies every tax",
};

/** The settings of each group, in the engine's display order. */
export function settingGroups(): Array<{ group: SettingGroup; settings: SettingDefinition[] }> {
	let groups = new Map<SettingGroup, SettingDefinition[]>();
	for (let setting of SETTINGS) {
		groups.set(setting.group, [...(groups.get(setting.group) ?? []), setting]);
	}
	return [...groups].map(([group, settings]) => ({ group, settings }));
}

/** An option's label, or its value where none is written. */
export function optionLabel(key: SettingKey, value: string): string {
	return OPTION_LABELS[`${key}.${value}`] ?? value;
}

/**
 * A number setting as its field shows it: shares in percent, everything else as stored. The
 * field's bounds and step use the same scale, so the browser's own checks match the engine's.
 */
export function fieldScale(setting: NumberSetting): number {
	return setting.unit === "share" ? 100 : 1;
}

/** The unit after a number field. */
export function fieldUnit(setting: NumberSetting): string {
	if (setting.unit === "share") return "%";
	if (setting.unit === "years") return "years";
	return "";
}

/**
 * The settings a submitted new-city form chose: its preset, changed by every field it carries,
 * checked by the engine. A field the form leaves out keeps the preset's value.
 */
export function readSettings(form: FormData): Result<GameSettings, InvalidSettings> {
	let preset = presetOf(form.get("preset"));
	let overrides: Record<string, unknown> = {};
	for (let setting of SETTINGS) {
		let raw = form.get(setting.key);
		if (typeof raw !== "string" || raw === "") continue;
		overrides[setting.key] = setting.kind === "number" ? Number(raw) / fieldScale(setting) : raw;
	}
	return settingsFor(preset, overrides as Partial<Omit<GameSettings, "preset">>);
}

/** The settings that differ from the preset they started from. */
export function modifiedKeys(settings: GameSettings): SettingKey[] {
	let preset = PRESETS[settings.preset];
	return SETTINGS.map((setting) => setting.key).filter((key) => settings[key] !== preset[key]);
}

/** The rules a city runs under, as the side panel names them: "Realistic, modified". */
export function rulesLabel(settings: GameSettings): string {
	let name = PRESET_COPY[settings.preset].name;
	return modifiedKeys(settings).length === 0 ? name : `${name}, modified`;
}

/** A submitted preset, falling back to the default for anything the form should not send. */
function presetOf(value: FormDataEntryValue | null): PresetId {
	return value === "relaxed" || value === "sandbox" ? value : "realistic";
}
