/**
 * What the wiki works out about the rules a city is founded with, the technologies and the guides.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { markdownTable } from "@sdxc/wiki";

import type { Speed } from "~/app/services/simulation/protocol";
import type { SettingDefinition } from "~/app/services/simulation/settings";

import { INTERCONNECTION_DEMAND } from "~/app/services/simulation/agreements";
import { DAY, HOUR, MONTH, YEAR } from "~/app/services/simulation/calendar";
import { MS_PER_HOUR_AT_SPEED_1, SPEED_MULTIPLIERS } from "~/app/services/simulation/host";
import { START_AREA_TILES } from "~/app/services/simulation/limits";
import { PRESETS, SETTINGS } from "~/app/services/simulation/settings";
import { VALUATION_FULL, VALUATION_START } from "~/app/services/simulation/systems/development";
import { FREQUENT_HAZARD_SCALE } from "~/app/services/simulation/systems/hazards";
import { UNIVERSITY_FUNDED_FROM } from "~/app/services/simulation/systems/higher-education";
import { REPAIR_DAYS, ROAD_REPAIR_DAYS } from "~/app/services/simulation/systems/reliability";
import { BUENOS_AIRES_ERA_TABLE, ERAS } from "~/app/services/simulation/technology";
import { DEFAULT_CONFIG } from "~/app/services/simulation/world";

import type { Writing } from "../words";

import { nameIn } from "../words";

import type { Area } from "./area";

/** The speeds a city runs at, slowest first; the pause is no speed to time. */
const SPEEDS: readonly Speed[] = [1, 2, 3, 4];

/** The presets, in the order the new-city screen offers them. */
const PRESET_IDS = ["realistic", "relaxed", "sandbox"] as const;

/** The rules the presets disagree on, which are all that tells them apart. */
const DISPUTED = SETTINGS.filter(
	({ key }) => new Set(PRESET_IDS.map((id) => PRESETS[id][key])).size > 1,
);

/** Real time in words, in seconds up to a minute and a half and in minutes from there. */
function duration(milliseconds: number, language: string): string {
	let seconds = milliseconds / 1000;
	let long = seconds >= 90;
	return new Intl.NumberFormat(language, {
		style: "unit",
		unit: long ? "minute" : "second",
		unitDisplay: "long",
		maximumFractionDigits: 1,
	}).format(long ? seconds / 60 : seconds);
}

/** How long a day, a month and a year take to pass at each speed. */
function speedTable({ language, wiki }: Writing): string {
	let { columns } = wiki.guides.time;
	return markdownTable(
		[columns.speed, columns.day, columns.month, columns.year],
		SPEEDS.map((speed) => [
			`**${speed}**`,
			...[DAY, MONTH, YEAR].map((minutes) =>
				duration(((minutes / HOUR) * MS_PER_HOUR_AT_SPEED_1) / SPEED_MULTIPLIERS[speed], language),
			),
		]),
	);
}

/** What a preset chooses for a rule, in the words of the new-city screen. */
function chosen(
	setting: SettingDefinition,
	preset: (typeof PRESET_IDS)[number],
	{ game, locale }: Writing,
): string {
	let value = PRESETS[preset][setting.key];
	if (typeof value === "number") return locale.rate(value);
	return nameIn((game.options as Record<string, object>)[setting.key] ?? {}, value);
}

/** Every rule the presets disagree on, each linked to the page of its group. */
function presetTable(writing: Writing): string {
	let { game, wiki } = writing;
	return markdownTable(
		[wiki.settings.rule, ...PRESET_IDS.map((id) => game.presets[id].name)],
		DISPUTED.map((setting) => [
			`[[${wiki.settings.title.replace("{$group}", game.settingGroups[setting.group].toLowerCase())}|${nameIn(game.settings, setting.key)}]]`,
			...PRESET_IDS.map((id) => chosen(setting, id, writing)),
		]),
	);
}

/** What each era brings and takes away, with the calendar year it begins and the date the presets show by then. */
function eraTable({ game, wiki }: Writing): string {
	let { columns, names } = wiki.guides.eras;
	let founded = PRESETS.realistic.startYear;
	let links = (ids: readonly string[] = []) =>
		ids.map((id) => `[[${nameIn(wiki.technologies, id)}]]`).join(", ") || "—";
	return markdownTable(
		[columns.era, columns.from, columns.reached, columns.brings, columns.retires],
		BUENOS_AIRES_ERA_TABLE.map(({ era, from }) => [
			`**${nameIn(names, era)}**`,
			String(from),
			game.calendar.month
				.replace("{$month}", game.calendar.months.m1)
				.replace("{$year}", String(Math.max(0, from - founded) + 1)),
			links(ERAS[era]?.introduces),
			links(ERAS[era]?.retires),
		]),
	);
}

/** The numbers and tables of these pages. */
export const GUIDES: Area = {
	numbers: {
		founding: {
			/** Kilometres along each side of a new city's land. */
			side: (START_AREA_TILES * DEFAULT_CONFIG.tileSizeMeters) / 1000,
		},
		rules: {
			repairDays: REPAIR_DAYS,
			roadRepairDays: ROAD_REPAIR_DAYS,
			frequentHazards: FREQUENT_HAZARD_SCALE,
			universityFrom: UNIVERSITY_FUNDED_FROM,
			/** The power the province asks a city to draw before it joins the grid early, in MW. */
			interconnectionMegawatts: INTERCONNECTION_DEMAND / 1000,
			valuationStart: VALUATION_START,
			valuationFull: VALUATION_FULL,
		},
	},
	tables: {
		"guides.speeds": speedTable,
		"guides.presets": presetTable,
		"guides.eras": eraTable,
	},
};
