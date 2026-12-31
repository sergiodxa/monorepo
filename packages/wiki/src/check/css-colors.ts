/**
 * Works out the colors a theme's variables end up with, in light and in dark, the way a browser would. It
 * knows what themes are written with, and answers nothing for the rest rather than a guess.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Color } from "@sdxc/color";
import { isFailure } from "@sdxc/result";

import { withoutComments } from "./css-comments.js";

/** The two sets of colors a reader may ask for. */
export type Scheme = "light" | "dark";

/** A variable's declaration, with what decides which of several wins. */
interface Declaration {
	name: string;
	value: string;
	/** `0` for the root, `1` for the body and `2` for the wiki, each inheriting from the one before. */
	depth: number;
	/** `null` when it applies to both. */
	scheme: Scheme | null;
	/** Orders declarations of one element: outside a layer, then specificity, then place. */
	priority: [layered: number, specificity: number, order: number];
}

/** A stretch of a stylesheet: a declaration, or a rule with what is inside its braces. */
interface Statement {
	head: string;
	body: string | null;
}

/** The values of a stylesheet's variables. */
export interface ThemeColors {
	/** The schemes the theme draws, which is one for a theme that fixes it. */
	schemes: Scheme[];
	/**
	 * @param name - A variable, such as `--wiki-ink`
	 * @param scheme - The scheme it is read in
	 * @returns Its color where text is shown; `null` for one that is not declared or cannot be worked out
	 */
	color(name: string, scheme: Scheme): Color | null;
}

/**
 * @param stylesheet - Everything a screen is styled with
 * @param classes - The classes of the wiki's outermost element, which a look declares its variables on
 */
export function themeColors(stylesheet: string, classes: readonly string[]): ThemeColors {
	let declarations = declarationsIn(withoutComments(stylesheet), classes);

	/** Replaces every `var()` of a declaration; `null` when one has no value and no fallback. */
	function substitute(
		{ value: text, depth }: Pick<Declaration, "value" | "depth">,
		scheme: Scheme,
		seen: ReadonlySet<string>,
	): string | null {
		let start = text.indexOf("var(");
		if (start === -1) return text;
		let end = closingOf(text, start + 3);
		if (end === -1) return null;
		let [name = "", ...fallback] = split(text.slice(start + 4, end), ",");
		if (seen.has(name)) return null;

		let found = read(name, depth, scheme, new Set([...seen, name]));
		if (found === null && fallback.length > 0) {
			found = substitute({ value: fallback.join(","), depth }, scheme, seen);
		}
		if (found === null) return null;
		let rest = { value: text.slice(end + 1), depth };
		let after = substitute(rest, scheme, seen);
		return after === null ? null : text.slice(0, start) + found + after;
	}

	/** What an element sees of a variable, evaluated where it is declared as inheritance does. */
	function read(
		name: string,
		depth: number,
		scheme: Scheme,
		seen: ReadonlySet<string> = new Set([name]),
	): string | null {
		let [winner] = declarations
			.filter((each) => each.name === name && each.depth <= depth)
			.filter((each) => each.scheme === null || each.scheme === scheme)
			.sort((a, b) => b.depth - a.depth || comparePriority(b, a));
		return winner === undefined ? null : substitute(winner, scheme, seen);
	}

	let fixed = read("color-scheme", 2, "light")?.match(/light|dark/g) ?? [];
	return {
		schemes: fixed.length === 1 ? (fixed as Scheme[]) : ["light", "dark"],
		color(name, scheme) {
			let text = read(name, 2, scheme);
			return text === null ? null : evaluate(text.trim(), scheme);
		},
	};
}

/** Orders two declarations of one element, the one that wins last. */
function comparePriority(a: Declaration, b: Declaration): number {
	for (let [index, part] of a.priority.entries()) {
		let difference = part - b.priority[index]!;
		if (difference !== 0) return difference;
	}
	return 0;
}

/** Every variable declared where the whole wiki sees it, for a screen of any width. */
function declarationsIn(stylesheet: string, classes: readonly string[]): Declaration[] {
	let found: Declaration[] = [];

	function visit(css: string, layered: number, scheme: Scheme | null): void {
		for (let { head, body } of statements(css)) {
			if (body === null) continue;
			if (head.startsWith("@layer")) visit(body, 0, scheme);
			else if (head.startsWith("@supports")) visit(body, layered, scheme);
			else if (head.startsWith("@media")) {
				let query = /^@media\s*\(\s*prefers-color-scheme:\s*(light|dark)\s*\)$/.exec(head);
				if (query) visit(body, layered, query[1] as Scheme);
			} else if (!head.startsWith("@")) {
				declare(head, body, layered, scheme);
			}
		}
	}

	function declare(head: string, body: string, layered: number, scheme: Scheme | null): void {
		for (let selector of split(head, ",")) {
			let depth = depthOf(selector, classes);
			if (depth === null) continue;
			let specificity = (selector.match(/[.:[](?!has\(|is\(|where\()/g) ?? []).length;
			for (let { head: declaration, body: nested } of statements(body)) {
				let colon = declaration.indexOf(":");
				let name = declaration.slice(0, colon).trim();
				if (nested !== null || !/^(--[\w-]+|color-scheme)$/.test(name)) continue;
				let value = declaration.slice(colon + 1).trim();
				let priority: Declaration["priority"] = [layered, specificity, found.length];
				found.push({ name, value, depth, scheme, priority });
			}
		}
	}

	visit(stylesheet, 1, null);
	return found;
}

/** Which of the elements around every screen a selector styles; `null` for any other. */
function depthOf(selector: string, classes: readonly string[]): number | null {
	let plain = selector.trim().replace(/:has\([^()]*\)/g, "");
	let conditions = Array.from(selector.matchAll(/:has\(\s*\.([\w-]+)\s*\)/g), (match) => match[1]!);
	if (!conditions.every((name) => classes.includes(name))) return null;
	if (plain === ":root" || plain === "html") return 0;
	if (plain === "body") return 1;
	if (!/^(\.[\w-]+)+$/.test(plain)) return null;
	return plain
		.slice(1)
		.split(".")
		.every((name) => classes.includes(name))
		? 2
		: null;
}

/** Cuts a stylesheet, or the inside of a rule, at its own semicolons and braces. */
function statements(css: string): Statement[] {
	let found: Statement[] = [];
	let start = 0;
	for (let index = 0; index < css.length; index += 1) {
		let character = css[index];
		if (character === '"' || character === "'") {
			let end = css.indexOf(character, index + 1);
			if (end === -1) break;
			index = end;
		} else if (character === "(") {
			let end = closingOf(css, index);
			if (end === -1) break;
			index = end;
		} else if (character === ";") {
			found.push({ head: css.slice(start, index).trim(), body: null });
			start = index + 1;
		} else if (character === "{") {
			let end = closingOf(css, index);
			if (end === -1) break;
			found.push({ head: css.slice(start, index).trim(), body: css.slice(index + 1, end) });
			index = end;
			start = end + 1;
		}
	}
	let last = css.slice(start).trim();
	return last === "" ? found : [...found, { head: last, body: null }];
}

/** Where the bracket opened at an index closes, or `-1`. */
function closingOf(text: string, open: number): number {
	let depth = 0;
	for (let index = open; index < text.length; index += 1) {
		let character = text[index]!;
		if (character === '"' || character === "'") {
			let end = text.indexOf(character, index + 1);
			if (end === -1) return -1;
			index = end;
			continue;
		}
		if ("({".includes(character)) depth += 1;
		if (")}".includes(character)) depth -= 1;
		if (depth === 0) return index;
	}
	return -1;
}

/** Cuts at a character outside any parentheses, trimming each part. */
function split(text: string, separator: "," | " "): string[] {
	let parts: string[] = [];
	let start = 0;
	for (let index = 0; index < text.length; index += 1) {
		if (text[index] === "(") {
			let end = closingOf(text, index);
			if (end === -1) break;
			index = end;
		} else if (text[index] === separator) {
			parts.push(text.slice(start, index).trim());
			start = index + 1;
		}
	}
	parts.push(text.slice(start).trim());
	return separator === " " ? parts.filter((part) => part !== "") : parts;
}

/** The color a value with no variables left is; `null` for one this does not know. */
function evaluate(value: string, scheme: Scheme): Color | null {
	let call = /^([\w-]+)\(([\s\S]*)\)$/.exec(value);
	let [, name, inside = ""] = call ?? [];
	if (name === "light-dark") {
		let [light = "", dark = ""] = split(inside, ",");
		return evaluate(scheme === "light" ? light : dark, scheme);
	}
	if (name === "color-mix") return mix(inside, scheme);
	if (name === "oklch" && /^from\s/.test(inside)) return relative(inside, scheme);

	let parsed = Color.parse(value);
	return isFailure(parsed) ? null : parsed.data;
}

/** `color-mix(in oklab, red, blue 20%)`. */
function mix(inside: string, scheme: Scheme): Color | null {
	let [space, first = "", second = ""] = split(inside, ",");
	if (space !== "in oklab") return null;
	let [a, b] = [first, second].map((part) => {
		let share = /\s([\d.]+)%$/.exec(part);
		return {
			color: evaluate(share ? part.slice(0, share.index).trim() : part, scheme),
			share: share ? Number(share[1]) : null,
		};
	});
	if (!a?.color || !b?.color) return null;
	let shareOfA = a.share ?? 100 - (b.share ?? 50);
	let shareOfB = b.share ?? 100 - shareOfA;
	let total = shareOfA + shareOfB;
	if (total === 0) return null;
	let mixed = a.color.mix(b.color, shareOfB / total, { space: "oklab" });
	return total < 100 ? mixed.fade(total / 100) : mixed;
}

/** `oklch(from red min(l, 0.45) c h)`. */
function relative(inside: string, scheme: Scheme): Color | null {
	let [, origin = "", ...components] = split(inside.trim(), " ");
	let from = evaluate(origin, scheme);
	if (from === null || components.length !== 3) return null;
	let { l, c, h } = from.toOklch();
	let [lightness, chroma, hue] = components.map((component) => calculate(component, { l, c, h }));
	if (lightness == null || chroma == null || hue == null) return null;
	return Color.oklch(lightness, chroma, hue, from.alpha);
}

/** A number, a channel, or `min()`, `max()` and `clamp()` of them. */
function calculate(text: string, channels: Record<string, number>): number | null {
	if (Object.hasOwn(channels, text)) return channels[text]!;
	if (/^-?(\d+\.?\d*|\.\d+)$/.test(text)) return Number(text);
	let [, name, inside = ""] = /^(min|max|clamp)\(([\s\S]*)\)$/.exec(text) ?? [];
	if (name === undefined) return null;
	let values = split(inside, ",").map((part) => calculate(part, channels));
	if (!values.every((value) => value !== null)) return null;
	if (name === "min") return Math.min(...values);
	if (name === "max") return Math.max(...values);
	let [low = 0, middle = 0, high = 0] = values;
	return Math.max(low, Math.min(middle, high));
}
