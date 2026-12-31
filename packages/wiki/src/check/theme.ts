/**
 * Checks a theme's files without drawing a screen: that every template parses, that what it reads, places and
 * calls exists, and that its stylesheet uses variables somebody declares.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { LiquidComponentDefinition } from "@sdxc/liquid/remix";

import { Liquid } from "@sdxc/liquid";
import { check } from "@sdxc/liquid/plugin/check";
import { isFailure } from "@sdxc/result";

import type { Theme } from "../contracts.js";

import { parse } from "../theme/render-screen.js";
import { hasMessage, templateFilters } from "../theme/template-data.js";

import type { WikiProblem } from "./problems.js";

import { withoutComments } from "./css-comments.js";
import { problem } from "./problems.js";
import { SAMPLE_SCREENS } from "./sample-screens.js";
import { checkVariables } from "./template-variables.js";

/** The templates every theme has. */
const REQUIRED = ["layout.liquid", "home.liquid", "article.liquid", "not-found.liquid"];

/**
 * @param theme - The theme the wiki is drawn with
 * @param components - The app's components, by the element name templates write
 * @returns Everything to correct in its files
 */
export function checkTheme(
	theme: Theme,
	components: Record<string, LiquidComponentDefinition>,
): WikiProblem[] {
	let missing = REQUIRED.filter((file) => !Object.hasOwn(theme.templates, file)).map((file) =>
		problem("invalid-theme", `${file}: The theme has no such template`, { subject: file }),
	);
	let mistakes = Object.entries(theme.templates).flatMap(([file, source]) =>
		checkTemplate(file, source, components).map((message) =>
			problem("invalid-theme", message, { subject: file }),
		),
	);
	let undeclared = undeclaredProperties(theme.stylesheet).map((name) =>
		problem(
			"invalid-theme",
			`theme.css: Nothing declares ${name}, which var(${name}) reads; correct its name or give it a fallback`,
			{ subject: name },
		),
	);
	return [...missing, ...mistakes, ...undeclared];
}

/** The mistakes of a template, in the order they are written. */
function checkTemplate(
	file: string,
	source: string,
	components: Record<string, LiquidComponentDefinition>,
): string[] {
	let template = parse(file, source);
	if (isFailure(template)) return [template.error.message];

	let mistakes = [
		...check(template.data, {
			filters: templateFilters(SAMPLE_SCREENS[0]),
			partials: [],
			tags: [],
			components,
		}),
		...checkMessages(template.data),
		...checkVariables(template.data),
	];
	return mistakes
		.sort((a, b) => a.position.start.offset - b.position.start.offset)
		.map(
			({ message, position: { start } }) =>
				`${file}, line ${start.line}, column ${start.column}: ${message}`,
		);
}

/** The messages of the interface a template asks for by a key that does not exist. */
function checkMessages(
	template: Liquid.Template,
): { message: string; position: Liquid.Position }[] {
	let mistakes: { message: string; position: Liquid.Position }[] = [];

	function look({
		value,
		position,
	}: {
		value: Liquid.Filtered;
		position: Liquid.Position;
	}): undefined {
		let { expression, filters } = value;
		if (filters[0]?.name !== "t" || expression.type !== "literal") return undefined;
		let key = String(expression.value);
		if (!hasMessage(key)) {
			mistakes.push({ message: `The interface has no message '${key}'`, position });
		}
		return undefined;
	}

	Liquid.walk(template, { output: look, assign: look });
	return mistakes;
}

/**
 * The wiki's custom properties a stylesheet reads with no fallback and never declares. The colon of a
 * declaration is optional in the pattern, so each name is matched once, whole, and the search stays linear.
 */
function undeclaredProperties(stylesheet: string): string[] {
	let css = withoutComments(stylesheet);
	let names = Array.from(css.matchAll(/(--wiki-[\w-]+)(\s*:)?/g));
	let declared = new Set(names.filter((match) => match[2]).map((match) => match[1]!));
	let read = Array.from(css.matchAll(/var\(\s*(--wiki-[\w-]+)\s*\)/g), (match) => match[1]!);
	return [...new Set(read)].filter((name) => !declared.has(name));
}
