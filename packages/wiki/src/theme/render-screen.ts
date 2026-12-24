/**
 * Draws a screen: picks its template from the theme, evaluates it and surrounds it with
 * the layout. Anything a template gets wrong is returned as an error an author can act on, so a
 * mistake is found on the first request instead of shown to readers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";
import type { LiquidParseError, LiquidRenderError } from "@sdxc/liquid";
import type { LiquidComponentDefinition } from "@sdxc/liquid/remix";
import type { Result } from "@sdxc/result";

import { Liquid } from "@sdxc/liquid";
import { toRemix } from "@sdxc/liquid/remix";
import { failure, isFailure, success } from "@sdxc/result";

import type { RenderScreen, Screen, Theme } from "../contracts.js";

import { WikiThemeError } from "../errors.js";

import type { TemplateElement, TemplateVariables } from "./template-data.js";

import { LIST_TEMPLATES } from "./list-templates.js";
import { templateElements, templateFilters, templateVariables } from "./template-data.js";

/** The template around every screen. */
const LAYOUT = "layout.liquid";

/** The elements any template may place. */
const PAGE_ELEMENTS: TemplateElement[] = [
	"wiki-content",
	"wiki-infobox",
	"wiki-see",
	"wiki-nav-boxes",
	"wiki-spoilers",
	"wiki-reading",
];

/** The elements the layout may place. */
const LAYOUT_ELEMENTS: TemplateElement[] = ["wiki-screen", ...PAGE_ELEMENTS];

/** Characters that would end the declaration a setting is written in. */
const UNSAFE_COLOR = /[;{}<>]/;

/** A template ready to run, or why it cannot. */
type Parsed = Result<Liquid.Template, WikiThemeError>;

/**
 * Parsed templates by the set they belong to, filled on demand: a Worker does no work before its first
 * request, a mistake affects only the screens using that file, and a theme no longer used is collected.
 */
const PARSED = new WeakMap<Record<string, string>, Map<string, Parsed>>();

/** What evaluating one template needs. */
interface Run {
	file: string;
	template: Liquid.Template;
	variables: TemplateVariables;
	filters: Record<string, Liquid.Filter>;
	components: Record<string, LiquidComponentDefinition>;
}

/** Where in a file a problem is, as `article.liquid, line 3, column 5`. */
function locate(file: string, position?: Liquid.Position): string {
	if (!position) return file;
	return `${file}, line ${position.start.line}, column ${position.start.column}`;
}

/** What exists where an undefined variable was looked for, which is the list its author needs. */
function suggest(name: string, variables: TemplateVariables): string {
	let scope: unknown = variables;
	let path: string[] = [];
	for (let part of name.split(".")) {
		let known = typeof scope === "object" && scope !== null && !Array.isArray(scope);
		if (!known || !Object.hasOwn(scope as object, part)) break;
		scope = (scope as Record<string, unknown>)[part];
		path.push(part);
	}
	let owner = path.join(".");
	if (scope === null) return `'${owner}' is empty on this screen, so test it with 'if' first`;
	if (typeof scope !== "object" || Array.isArray(scope)) return `'${owner}' has no such field`;
	let names = Object.keys(scope).join(", ");
	return owner ? `'${owner}' has ${names}` : `templates receive ${names}`;
}

/** Names the file, the place and the fix for something Liquid reported. */
function describe(
	file: string,
	error: LiquidParseError | LiquidRenderError,
	variables?: TemplateVariables,
): WikiThemeError {
	let message = `${locate(file, error.position)}: ${error.message}`;
	if (variables && error.code === "undefined-variable") {
		message += `; ${suggest((error.details as { name: string }).name, variables)}`;
	}
	if ("issues" in error && error.issues.length > 0) {
		message += `: ${error.issues.map((issue) => issue.message).join("; ")}`;
	}
	return new WikiThemeError(message, { cause: error });
}

/** Reports a `wiki-*` element the template misspells, and a layout that never shows its screen. */
function checkElements(file: string, template: Liquid.Template): WikiThemeError | null {
	let known: string[] = file === LAYOUT ? LAYOUT_ELEMENTS : PAGE_ELEMENTS;
	let placed = new Set<string>();
	let problem: WikiThemeError | null = null;
	Liquid.walk(template, {
		text(node) {
			for (let match of node.value.matchAll(/<(wiki-[^\s/>]*)/gi)) {
				let name = match[1]!.toLowerCase();
				placed.add(name);
				if (known.includes(name)) continue;
				problem ??= new WikiThemeError(
					name === "wiki-screen"
						? `${locate(file, node.position)}: <wiki-screen /> goes in ${LAYOUT} only`
						: `${locate(file, node.position)}: Unknown element <${name}>; use ${known
								.map((element) => `<${element} />`)
								.join(", ")}`,
				);
			}
		},
	});
	if (!problem && file === LAYOUT && !placed.has("wiki-screen")) {
		return new WikiThemeError(`${file}: Add <wiki-screen /> where the screen goes`);
	}
	return problem;
}

/** Parses and checks a file. */
export function parse(file: string, source: string): Parsed {
	let template = Liquid.parse(source);
	if (isFailure(template)) return failure(describe(file, template.error));
	let problem = checkElements(file, template.data);
	return problem ? failure(problem) : success(template.data);
}

/** The parsed template of a file, read once per set of templates. */
function load(templates: Record<string, string>, file: string): Parsed {
	let files = PARSED.get(templates);
	if (!files) PARSED.set(templates, (files = new Map()));
	let parsed = files.get(file);
	if (!parsed) files.set(file, (parsed = parse(file, templates[file]!)));
	return parsed;
}

/** The files that can draw a screen, the most specific first. */
function candidates(screen: Screen): string[] {
	let file = `${screen.template}.liquid`;
	if (screen.template !== "article" || !screen.page.template) return [file];
	return [`article.${screen.page.template}.liquid`, file];
}

/** Finds the first of the files the theme has, or the package's for a list the theme leaves to it. */
function find(theme: Theme, files: string[]): { file: string; parsed: Parsed } {
	for (let templates of [theme.templates, LIST_TEMPLATES]) {
		for (let file of files) {
			if (Object.hasOwn(templates, file)) return { file, parsed: load(templates, file) };
		}
	}
	let file = files.at(-1)!;
	return { file, parsed: failure(new WikiThemeError(`${file}: The theme has no such template`)) };
}

/** Runs a template into nodes, with every mistake Liquid tolerates treated as a failure. */
function run(options: Run): Result<RemixNode, WikiThemeError> {
	let { components, file, filters, template, variables } = options;
	let reported: LiquidRenderError | null = null;
	let segments = Liquid.evaluate(template, {
		variables: { ...variables },
		filters,
		strictVariables: true,
		strictFilters: true,
		onError(error) {
			reported ??= error;
		},
	});
	if (isFailure(segments)) return failure(describe(file, segments.error, variables));
	if (reported) return failure(describe(file, reported));
	let node = toRemix(segments.data, { components });
	return isFailure(node) ? failure(describe(file, node.error)) : node;
}

/** Reports a setting that would break the stylesheet, or an app's component under a reserved name. */
function checkOptions(
	theme: Theme,
	components: Record<string, LiquidComponentDefinition>,
): WikiThemeError | null {
	let { accent } = theme.settings;
	if (accent !== undefined && (!accent.trim() || UNSAFE_COLOR.test(accent))) {
		return new WikiThemeError(`The theme's accent "${accent}" is not a CSS color, such as #b45309`);
	}
	let reserved = Object.keys(components).find((name) => name.startsWith("wiki-"));
	if (!reserved) return null;
	return new WikiThemeError(
		`Rename the component '${reserved}': names starting with 'wiki-' are the package's`,
	);
}

/**
 * Draws a screen inside the theme's layout. Text from pages reaches a template only as values, which
 * print as text, so a page's title is shown as written whatever it holds.
 *
 * @param screen - What to draw
 * @param theme - The templates and settings to draw it with
 * @param components - The app's components, by the element name templates write
 * @returns What goes inside `<body>`, or an error naming the file and what to correct
 */
export const renderScreen: RenderScreen = (screen, theme, components) => {
	let invalid = checkOptions(theme, components);
	if (invalid) return failure(invalid);

	let variables = templateVariables(screen, theme.settings);
	let filters = templateFilters(screen);

	let inner = find(theme, candidates(screen));
	if (isFailure(inner.parsed)) return inner.parsed;
	let content = run({
		file: inner.file,
		template: inner.parsed.data,
		variables,
		filters,
		components: { ...components, ...templateElements(screen, null) },
	});
	if (isFailure(content)) return content;

	let layout = find(theme, [LAYOUT]);
	if (isFailure(layout.parsed)) return layout.parsed;
	return run({
		file: layout.file,
		template: layout.parsed.data,
		variables,
		filters,
		components: { ...components, ...templateElements(screen, content.data) },
	});
};
