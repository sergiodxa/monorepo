/**
 * The app's settings, stored in macOS user defaults and edited in the native Settings
 * window. Reads answer the config's default until a value is set; every change, from the
 * window or from `set()`, also arrives as a `setting` event through `on("setting", …)`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { AppConfig, SettingSpec, SettingValue } from "../config.js";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** What any setting holds: a toggle's boolean, a number, or a text or select string. */
export type SettingPrimitive = boolean | number | string;

/** The settings a config declares, or none when it declares no `settings`. */
export type SettingsOf<Config extends AppConfig> = Config extends {
	settings: infer Settings extends Record<string, SettingSpec>;
}
	? Settings
	: Record<never, SettingSpec>;

/** Every setting's value, typed from its declaration. */
export type SettingValues<Settings extends Record<string, SettingSpec>> = {
	[Key in keyof Settings]: SettingValue<Settings[Key]>;
};

/** `get`, `set`, `all` and `reset` with keys and values checked against the app's config. */
export interface TypedSettings<Settings extends Record<string, SettingSpec>> {
	get<Key extends keyof Settings & string>(
		key: Key,
	): Promise<Result<SettingValue<Settings[Key]>, NativeError>>;
	set<Key extends keyof Settings & string>(
		key: Key,
		value: SettingValue<Settings[Key]>,
	): Promise<Result<void, NativeError>>;
	all(): Promise<Result<SettingValues<Settings>, NativeError>>;
	reset(key?: keyof Settings & string): Promise<Result<void, NativeError>>;
}

/** The value of `key`, or its default. Fails with `not-found` when the config declares no such setting. */
export async function get<Value extends SettingPrimitive = SettingPrimitive>(
	key: string,
): Promise<Result<Value, NativeError>> {
	return call<Value>("settings", "get", { key });
}

/** Every declared setting's current value, by key. */
export async function all(): Promise<Result<Record<string, SettingPrimitive>, NativeError>> {
	return call<Record<string, SettingPrimitive>>("settings", "all");
}

/**
 * Stores `value` under `key` and sends a `setting` event. Fails with `not-found` for an
 * undeclared key and `invalid` for a value of the wrong type, outside a number's
 * `min`/`max`, or not among a select's options.
 */
export async function set(
	key: string,
	value: SettingPrimitive,
): Promise<Result<void, NativeError>> {
	return call("settings", "set", { key, value });
}

/**
 * Returns `key` to its default, or every setting without a key, sending a `setting`
 * event for each. Fails with `not-found` for an undeclared key.
 */
export async function reset(key?: string): Promise<Result<void, NativeError>> {
	return call("settings", "reset", key === undefined ? {} : { key });
}

/** Brings the Settings window forward. Fails with `not-found` when the config declares no settings. */
export async function open(): Promise<Result<void, NativeError>> {
	return call("settings", "open");
}

/**
 * The settings functions typed from the app's config, so a misspelled key or a value
 * of the wrong kind fails type checking.
 *
 * @template Config The type of the app's `defineApp()` result.
 * @example let settings = typedSettings<typeof app>(); await settings.set("theme", "dark");
 */
export function typedSettings<Config extends AppConfig>(): TypedSettings<SettingsOf<Config>> {
	return {
		get: (key) => get(key),
		set: (key, value) => set(key, value),
		all: () => all() as Promise<Result<SettingValues<SettingsOf<Config>>, NativeError>>,
		reset: (key) => reset(key),
	};
}
