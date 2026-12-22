/**
 * The new-city screen's words and form reading: each preset, setting and option named in the
 * player's language, and how the submitted form becomes game settings the engine validates. The
 * engine owns the settings and their ranges; this module only names them and reads the form.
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

import type { Locale } from "./language";

import { messageOr } from "./names";

/** The presets in the order the screen offers them. */
export const PRESET_ORDER: ReadonlyArray<PresetId> = ["realistic", "relaxed", "sandbox"];

/** How a new city starts: on an empty map, or as a core scenario's developed city. */
export type CityStart = "empty" | "buenos-aires";

/** The starts in the order the screen offers them, the empty map first as the default. */
export const START_ORDER: ReadonlyArray<CityStart> = ["empty", "buenos-aires"];

/**
 * The core scenario a submitted new-city form asks the engine to found, or undefined for the
 * empty map, which the engine founds by default; an unknown value also means the empty map.
 */
export function readStart(form: FormData): string | undefined {
	let start = form.get("start");
	if (start === "empty" || typeof start !== "string") return undefined;
	return (START_ORDER as ReadonlyArray<string>).includes(start) ? start : undefined;
}

/** A setting group's heading in the advanced panel. */
export function groupName(locale: Locale, group: SettingGroup): string {
	return messageOr(locale, `settingGroups.${group}`, group);
}

/** A setting's label, or its key until a bundle names it. */
export function settingLabel(locale: Locale, key: string): string {
	return messageOr(locale, `settings.${key}`, key);
}

/** The settings of each group, in the engine's display order. */
export function settingGroups(): Array<{ group: SettingGroup; settings: SettingDefinition[] }> {
	let groups = new Map<SettingGroup, SettingDefinition[]>();
	for (let setting of SETTINGS) {
		groups.set(setting.group, [...(groups.get(setting.group) ?? []), setting]);
	}
	return [...groups].map(([group, settings]) => ({ group, settings }));
}

/** An option's label, or its value until a bundle names it. */
export function optionLabel(locale: Locale, key: SettingKey, value: string): string {
	return messageOr(locale, `options.${key}.${value}`, value);
}

/**
 * A number setting as its field shows it: shares in percent, everything else as stored. The
 * field's bounds and step use the same scale, so the browser's own checks match the engine's.
 */
export function fieldScale(setting: NumberSetting): number {
	return setting.unit === "share" ? 100 : 1;
}

/** The unit after a number field. */
export function fieldUnit(locale: Locale, setting: NumberSetting): string {
	if (setting.unit === "share") return "%";
	if (setting.unit === "years") return locale.t("newCity.years");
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
export function rulesLabel(locale: Locale, settings: GameSettings): string {
	let name = locale.t(`presets.${settings.preset}.name`);
	return modifiedKeys(settings).length === 0
		? name
		: locale.t("newCity.modified", { preset: name });
}

/** A submitted preset, falling back to the default for anything the form should not send. */
function presetOf(value: FormDataEntryValue | null): PresetId {
	return value === "relaxed" || value === "sandbox" ? value : "realistic";
}
