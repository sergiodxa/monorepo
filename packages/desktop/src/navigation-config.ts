/**
 * Turns the config's `window.navigation` into what the Swift host and the page script read:
 * each path rule compiled to one regular expression source both run, tabs in declared order
 * and the idle time in milliseconds, after checking every rule names a tab or page that exists.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { toMs } from "@sdxc/duration";
import { failure, isFailure, success } from "@sdxc/result";

import type { AppConfig, NavigationRule, NavigationSpec, NavigationTarget } from "./config.js";

/** A background tab's idle time before it unloads, when the config names none. */
const DEFAULT_UNLOAD_AFTER = "10 minutes";

/** The targets a rule may name besides `tab:<key>`. */
const PLAIN_TARGETS = new Set(["push", "replace", "sheet", "settings", "window"]);

/** Characters a regular expression reads as syntax, escaped wherever a pattern has text. */
const REGEX_SYNTAX = /[.*+?^${}()|[\]\\/]/g;

/** A tab as `app.json` carries it, in the order the config declares tabs. */
export interface CompiledTab {
	key: string;
	label: string;
	symbol: string;
	href: string;
}

/** A path rule as `app.json` carries it: `pattern` matches a pathname in JavaScript and Swift alike. */
export interface CompiledRule {
	pattern: string;
	open: NavigationTarget;
	width?: number;
	height?: number;
}

/** `window.navigation` as the host reads it; `unloadAfter` is `0` when tabs never unload. */
export interface CompiledNavigation {
	style: "sidebar" | "tabs";
	unloadAfter: number;
	tabs: CompiledTab[];
	paths: CompiledRule[];
}

/**
 * The regular expression source matching the pathnames `match` names: `:name` is one segment,
 * `*` (or `*name`) the rest of the path, `(…)` an optional part and `\` escapes a character.
 * A trailing slash matches with or without it. Fails with an error naming anything else.
 *
 * @example compilePattern("/notes/:id/edit"); // success("^\\/notes\\/[^/]+\\/edit\\/?$")
 */
export function compilePattern(match: string): Result<string, Error> {
	if (!match.startsWith("/"))
		return failure(new Error(`${JSON.stringify(match)} must start with /`));
	if (/[?#]/.test(match)) {
		return failure(new Error(`${JSON.stringify(match)} may only match a path, without ? or #`));
	}
	let source = "";
	let depth = 0;
	let index = 0;
	while (index < match.length) {
		let char = match.charAt(index);
		if (char === "\\") {
			let next = match.charAt(index + 1);
			if (next === "") return failure(new Error(`${JSON.stringify(match)} ends with a lone \\`));
			source += next.replace(REGEX_SYNTAX, "\\$&");
			index += 2;
			continue;
		}
		if (char === "(") {
			depth += 1;
			source += "(?:";
		} else if (char === ")") {
			if (depth === 0) return failure(new Error(`${JSON.stringify(match)} has an unmatched )`));
			depth -= 1;
			source += ")?";
		} else if (char === ":") {
			let name = /^[a-zA-Z_$][a-zA-Z_$0-9]*/.exec(match.slice(index + 1))?.[0];
			if (name === undefined) {
				return failure(new Error(`${JSON.stringify(match)} has a : without a parameter name`));
			}
			source += "[^/]+";
			index += 1 + name.length;
			continue;
		} else if (char === "*") {
			let name = /^[a-zA-Z_$][a-zA-Z_$0-9]*/.exec(match.slice(index + 1))?.[0] ?? "";
			source += ".*";
			index += 1 + name.length;
			continue;
		} else {
			source += char.replace(REGEX_SYNTAX, "\\$&");
		}
		index += 1;
	}
	if (depth > 0) return failure(new Error(`${JSON.stringify(match)} has an unmatched (`));
	let trailing = source.endsWith("\\/") ? "" : "\\/?";
	return success(`^${source}${trailing}$`);
}

/**
 * Why `config.window.navigation` cannot be built, or `null`: tabs need a key without `:` and
 * an `href` starting with `/`, every rule a valid pattern and target, a `tab:` target an
 * existing tab, a `settings` target a settings page `href` it matches, and sizes in pairs.
 */
export function navigationProblem(config: AppConfig): string | null {
	let navigation = config.window?.navigation;
	if (navigation === undefined) return null;
	let tabs = Object.entries(navigation.tabs);
	if (tabs.length === 0) return "window.navigation.tabs needs at least one tab";
	for (let [key, tab] of tabs) {
		if (key === "" || key.includes(":")) {
			return `window.navigation.tabs.${key} needs a key without a colon`;
		}
		if (!tab.href.startsWith("/")) {
			return `window.navigation.tabs.${key}.href must start with /`;
		}
	}
	if (navigation.unloadAfter !== undefined && navigation.unloadAfter !== false) {
		let ms = toMs(navigation.unloadAfter);
		if (!Number.isFinite(ms) || ms < 0) {
			return `window.navigation.unloadAfter is not a duration: ${JSON.stringify(navigation.unloadAfter)}`;
		}
	}
	let settingsPages = settingsHrefs(config.settings ?? {});
	for (let [index, rule] of (navigation.paths ?? []).entries()) {
		let problem = ruleProblem(rule, navigation, settingsPages);
		if (problem !== null) return `window.navigation.paths.${index}: ${problem}`;
	}
	return null;
}

/** Why one rule cannot be built, or `null`. */
function ruleProblem(
	rule: NavigationRule,
	navigation: NavigationSpec,
	settingsPages: string[],
): string | null {
	let pattern = compilePattern(rule.match);
	if (isFailure(pattern)) return pattern.error.message;
	if (rule.open.startsWith("tab:")) {
		let key = rule.open.slice(4);
		if (navigation.tabs[key] === undefined) return `${rule.open} names no tab`;
	} else if (!PLAIN_TARGETS.has(rule.open)) {
		return `${JSON.stringify(rule.open)} is not a target`;
	}
	if ((rule.width === undefined) !== (rule.height === undefined)) {
		return "width and height go together";
	}
	if (
		(rule.width !== undefined && rule.width <= 0) ||
		(rule.height !== undefined && rule.height <= 0)
	) {
		return "width and height must be positive";
	}
	if (rule.open === "settings") {
		let matcher = new RegExp(pattern.data);
		if (!settingsPages.some((href) => matcher.test(new URL(href, "http://app").pathname))) {
			return `${rule.match} matches no settings page href`;
		}
	}
	return null;
}

/** A settings entry as {@link settingsHrefs} reads it. */
interface SettingsEntryShape {
	type?: string;
	href?: string;
	settings?: Record<string, SettingsEntryShape>;
}

/** The `href` of every settings page, at the top level or inside a tab or section. */
function settingsHrefs(entries: Record<string, SettingsEntryShape>): string[] {
	return Object.values(entries).flatMap((entry) => {
		if (entry.type === "page" && typeof entry.href === "string") return [entry.href];
		return entry.settings === undefined ? [] : settingsHrefs(entry.settings);
	});
}

/** `navigation` as the host reads it; call it only on a config {@link navigationProblem} accepts. */
export function compileNavigation(navigation: NavigationSpec): CompiledNavigation {
	let unloadAfter =
		navigation.unloadAfter === false ? 0 : toMs(navigation.unloadAfter ?? DEFAULT_UNLOAD_AFTER);
	return {
		style: navigation.style ?? "sidebar",
		unloadAfter,
		tabs: Object.entries(navigation.tabs).map(([key, tab]) => ({
			key,
			label: tab.label,
			symbol: tab.symbol,
			href: tab.href,
		})),
		paths: (navigation.paths ?? []).map((rule) => {
			let compiled: CompiledRule = { pattern: compiledSource(rule.match), open: rule.open };
			if (rule.width !== undefined) compiled.width = rule.width;
			if (rule.height !== undefined) compiled.height = rule.height;
			return compiled;
		}),
	};
}

/** The pattern of a rule {@link navigationProblem} already accepted. */
function compiledSource(match: string): string {
	let pattern = compilePattern(match);
	return isFailure(pattern) ? "^$" : pattern.data;
}

/**
 * The config `app.json` holds: `window.navigation` compiled, and window tabbing turned off for
 * toolbar tabs so a window never shows two rows of tabs.
 */
export function appJson(config: AppConfig): Record<string, unknown> {
	let navigation = config.window?.navigation;
	if (navigation === undefined || config.window === undefined) return { ...config };
	let compiled = compileNavigation(navigation);
	let window: Record<string, unknown> = { ...config.window, navigation: compiled };
	if (compiled.style === "tabs") window.tabbing = "disallowed";
	return { ...config, window };
}
