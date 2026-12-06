/**
 * Compiles an app's own Swift into the host. The build reads `native.sources`, finds each
 * class adopting `NativeModule`, and writes `AppNativeModules.swift`, whose `appNativeModules()`
 * hands those classes to the host's registry, so no file of the package changes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readFile, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";

import type { Result } from "@sdxc/result";

import { failure, isFailure, success, wrap } from "@sdxc/result";

import type { AppConfig } from "./config.js";

/** The condition that swaps the host's empty `appNativeModules()` for the generated one. */
export const APP_MODULES_CONDITION = "DESKTOP_APP_MODULES";

/** The generated registration's file name, distinct from every host file's. */
const GENERATED_FILE = "AppNativeModules.swift";

/** A class declaration: its modifiers, its name and its inheritance clause. */
const CLASS_DECLARATION = /((?:\b\w+\s+)*)class\s+([A-Za-z_]\w*)\s*:\s*([^{]+)\{/g;

/** Swift comments, removed before the scan so a commented-out class stays out. */
const COMMENTS = /\/\*[\s\S]*?\*\/|\/\/[^\n]*/g;

/** The app's Swift files and the module classes found in them. */
export interface NativeSources {
	/** Absolute paths, in the config's order. */
	files: string[];
	/** Each class adopting `NativeModule`, in file order, created by its `init()`. */
	classes: string[];
}

/**
 * The app's Swift, read from `config.native.sources` relative to `configDir`, or `null`
 * when the config lists none. `swiftc` takes each file name once, so a name the host's
 * `hostFiles` or another source already uses fails, as does a file that cannot be read
 * or a list with no class adopting `NativeModule`, since nothing would register.
 */
export async function readNativeSources(
	config: Pick<AppConfig, "native"> | null,
	configDir: string,
	hostFiles: readonly string[],
): Promise<Result<NativeSources | null, Error>> {
	let sources = config?.native?.sources ?? [];
	if (sources.length === 0) return success(null);
	let files = sources.map((source) => resolve(configDir, source));
	let taken = new Set([...hostFiles, GENERATED_FILE]);
	let classes: string[] = [];
	for (let file of files) {
		let name = basename(file);
		if (taken.has(name)) {
			return failure(
				new Error(`${file} shares the name ${name} with another host source; rename it`),
			);
		}
		taken.add(name);
		let text = await wrap(() => readFile(file, "utf8"));
		if (isFailure(text)) return failure(new Error(`Cannot read ${file}`));
		classes.push(...moduleClasses(text.data));
	}
	if (classes.length === 0) {
		return failure(
			new Error(
				`native.sources declare no class adopting NativeModule; add one, such as final class TempoModule: NativeModule { … }`,
			),
		);
	}
	return success({ files, classes });
}

/**
 * The classes in `source` that adopt `NativeModule` and are visible to another file:
 * `private` and `fileprivate` classes stay out, since the registry cannot create them.
 */
export function moduleClasses(source: string): string[] {
	let found: string[] = [];
	for (let match of source.replaceAll(COMMENTS, "").matchAll(CLASS_DECLARATION)) {
		let [, modifiers = "", name = "", inherits = ""] = match;
		if (/\b(?:private|fileprivate)\b/.test(modifiers)) continue;
		let adopted = inherits.split(",").map((type) => type.trim());
		if (adopted.includes("NativeModule")) found.push(name);
	}
	return found;
}

/** The Swift file that registers `classes`, compiled under {@link APP_MODULES_CONDITION}. */
export function appModulesSource(classes: readonly string[]): string {
	let created = classes.map((name) => `\t\t${name}(),`).join("\n");
	return [
		"/// The app's own modules, found in `native.sources` by `sdxc-desktop build`.",
		"@MainActor",
		"func appNativeModules() -> [NativeModule] {",
		"\t[",
		created,
		"\t]",
		"}",
		"",
	].join("\n");
}

/**
 * Writes the generated registration into `scratch` and answers the files and flags `swiftc` adds:
 * the app's sources, the generated file, and the condition that compiles it in.
 */
export async function writeAppModules(
	native: NativeSources,
	scratch: string,
): Promise<Result<{ sources: string[]; flags: string[] }, Error>> {
	let generated = join(scratch, GENERATED_FILE);
	let written = await wrap(() => writeFile(generated, appModulesSource(native.classes)));
	if (isFailure(written)) return failure(written.error);
	return success({
		sources: [...native.files, generated],
		flags: ["-D", APP_MODULES_CONDITION],
	});
}
