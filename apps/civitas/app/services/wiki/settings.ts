/**
 * The page of each group of rules a new city may change, and the table of what each preset chooses for them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { markdownTable } from "@sdxc/wiki";

import type { PresetId, SettingDefinition, SettingGroup } from "~/app/services/simulation/settings";

import { PRESETS, SETTINGS } from "~/app/services/simulation/settings";

import type { EntryOf } from "./entry";
import type { Writing } from "./words";

import { grouped, nameIn } from "./words";

/** The rules of each group. */
const GROUPS = grouped(SETTINGS, ({ group }) => group);

/** The presets, from the one with most surprises to the one with none. */
const PRESET_IDS = Object.keys(PRESETS) as PresetId[];

/** What a preset chooses for a rule. */
function chosen(setting: SettingDefinition, preset: PresetId, writing: Writing): string {
	let { game, locale, wiki } = writing;
	let value = PRESETS[preset][setting.key];
	if (setting.kind === "choice") {
		return nameIn(namesIn(game.options, setting.key), String(value));
	}
	if (setting.unit === "share") return locale.rate(Number(value));
	if (setting.unit === "year") return String(value);
	return wiki.settings.years.replace("{$years}", locale.integer(Number(value)));
}

/** The names under one key of a list of names; none while the key has no list. */
function namesIn(lists: object, key: string): object {
	let list = Object.hasOwn(lists, key) ? (lists as Record<string, unknown>)[key] : undefined;
	return typeof list === "object" && list !== null ? list : {};
}

/** The rules of a group and what each preset chooses. */
function rulesTable(settings: readonly SettingDefinition[], writing: Writing): string {
	let { game, wiki } = writing;
	return markdownTable(
		[wiki.settings.rule, ...PRESET_IDS.map((id) => game.presets[id].name)],
		settings.map((setting) => [
			`**${nameIn(game.settings, setting.key)}**`,
			...PRESET_IDS.map((id) => chosen(setting, id, writing)),
		]),
	);
}

/** The table of each group, as a text asks for it: `{{table settings.land}}`. */
export const SETTING_TABLES: Readonly<Record<string, (writing: Writing) => string>> =
	Object.fromEntries(
		Array.from(GROUPS, ([group, settings]) => [
			`settings.${group}`,
			(writing) => rulesTable(settings, writing),
		]),
	);

/** The page of every group, by its address. */
export const SETTING_ENTRIES: ReadonlyArray<readonly [string, EntryOf]> = Array.from(
	GROUPS,
	([group]: [SettingGroup, unknown]) => [
		`settings/${group}`,
		({ game, wiki }) => ({
			title: wiki.settings.title.replace("{$group}", game.settingGroups[group].toLowerCase()),
		}),
	],
);
