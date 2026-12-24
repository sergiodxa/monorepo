/**
 * Checks that text can be read on what is behind it, for the theme's accent and for the color of every page,
 * in light and in dark.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Theme } from "../contracts.js";
import type { Page } from "../types.js";

import { safeColor } from "../theme/color.js";
import { stylesheet } from "../theme/stylesheet.js";

import type { WikiProblem } from "./problems.js";

import { themeColors } from "./css-colors.js";
import { problem } from "./problems.js";

/** What WCAG asks of text of a normal size. */
const READABLE = 4.5;

/** The variables text is written in, by the ones it is shown on. */
const PAIRS: Record<string, string[]> = {
	"--wiki-page": ["--wiki-ink", "--wiki-muted", "--wiki-link", "--wiki-missing"],
	"--wiki-panel": ["--wiki-ink", "--wiki-muted", "--wiki-link", "--wiki-missing"],
	"--wiki-column": ["--wiki-ink", "--wiki-muted"],
	"--wiki-stage": ["--wiki-ink", "--wiki-muted", "--wiki-link", "--wiki-missing"],
	"--wiki-chrome": ["--wiki-on-chrome"],
	"--wiki-fill": ["--wiki-on-fill"],
};

/**
 * @param theme - The theme the wiki is drawn with
 * @param pages - Every page, whose colors replace the theme's accent
 * @returns A problem per pair of colors that is hard to read, and one per color no stylesheet can use
 */
export function checkContrast(theme: Theme, pages: readonly Page[]): WikiProblem[] {
	let classes = wikiClasses(theme.templates["layout.liquid"] ?? "");
	let problems = lowPairs(stylesheet(theme), classes).map(({ message, pair }) =>
		problem("low-contrast", `${message} in the theme`, { subject: pair }),
	);
	let known = new Set(problems.map((each) => each.subject));

	for (let [color, colored] of pagesByColor(pages)) {
		if (safeColor(color) === undefined) {
			problems.push(
				problem(
					"low-contrast",
					`"${color}" is not a plain CSS color, so the page goes without it`,
					{
						subject: color,
						pages: colored,
					},
				),
			);
			continue;
		}
		for (let { message, pair } of lowPairs(stylesheet(theme, color), classes)) {
			if (known.has(pair)) continue;
			problems.push(
				problem("low-contrast", `${message} with the color "${color}"`, {
					subject: color,
					pages: colored,
				}),
			);
		}
	}
	return problems;
}

/** The pages of each color, so that a color many share is worked out and reported once. */
function pagesByColor(pages: readonly Page[]): Map<string, Page[]> {
	let colors = new Map<string, Page[]>();
	for (let page of pages) {
		if (page.color === undefined) continue;
		colors.set(page.color, [...(colors.get(page.color) ?? []), page]);
	}
	return colors;
}

/** The pairs under the ratio, with the scheme and the ratio each has. */
function lowPairs(css: string, classes: string[]): { message: string; pair: string }[] {
	let colors = themeColors(css, classes);
	return colors.schemes.flatMap((scheme) =>
		Object.entries(PAIRS).flatMap(([behind, texts]) => {
			let background = colors.color(behind, scheme);
			if (background === null || background.alpha < 1) return [];
			return texts.flatMap((name) => {
				let text = colors.color(name, scheme);
				if (text === null) return [];
				let { ratio } = text.toGamut().over(background.toGamut()).contrast(background.toGamut());
				if (ratio >= READABLE) return [];
				let shown = (Math.floor(ratio * 100) / 100).toFixed(2);
				return [
					{
						message: `${name} on ${behind} has a contrast of ${shown}, under ${READABLE}, in the ${scheme} colors`,
						pair: `${name} on ${behind} (${scheme})`,
					},
				];
			});
		}),
	);
}

/** The classes of the element the layout wraps every screen in. */
function wikiClasses(layout: string): string[] {
	for (let [, names = ""] of layout.matchAll(/\sclass="([^"{]*)"/g)) {
		let classes = names.split(/\s+/);
		if (classes.includes("wiki")) return classes;
	}
	return ["wiki"];
}
