/**
 * Status page themes: a `layout` Liquid template and named partials a team writes for its
 * public page. Saving compiles and checks the set once; a request only evaluates the stored
 * templates against the page's data and renders them through the registered components.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type {
	LiquidParseErrorCode,
	LiquidProblemCode,
	LiquidRenderError,
	LiquidRenderErrorCode,
} from "@sdxc/liquid";
import type { LiquidComponentDefinition } from "@sdxc/liquid/remix";
import type { Result } from "@sdxc/result";
import type { RemixNode } from "remix/component";

import { Liquid } from "@sdxc/liquid";
import { check } from "@sdxc/liquid/plugin/check";
import { toRemix } from "@sdxc/liquid/remix";
import { failure, isFailure, success } from "@sdxc/result";
import { createElement } from "remix/component";

import type { ThemeVariables } from "~/app/services/status-page-theme-variables";
import type { StatusPageThemeSource, StatusPageThemeTemplates } from "~/database/schema";

import { sampleThemeVariables } from "~/app/services/status-page-theme-variables";

/** The template every theme has, which the page renders; every other template is a partial. */
export const LAYOUT_TEMPLATE = "layout";

/** How a partial may be named: what `render 'name'` reads without quoting trouble. */
export const PARTIAL_NAME_PATTERN = /^[a-z0-9][a-z0-9_-]{0,39}$/;

/** The most partials one theme may hold. */
export const MAX_PARTIALS = 20;

/** The most characters one template's source may hold. */
export const MAX_TEMPLATE_LENGTH = 65_536;

/**
 * The ceilings a theme runs under on every public request, well below the engine's defaults:
 * a page of a hundred services with full histories stays inside them, a runaway loop or a
 * partial rendering itself does not.
 */
export const THEME_LIMITS: Liquid.Limits = {
	renderScore: 50_000,
	assignScore: 100_000,
	outputBytes: 512_000,
	depth: 25,
};

/** Elements a theme's markup may not carry onto the page: script hosts, embeds and forms. */
export const BLOCKED_ELEMENTS: ReadonlySet<string> = new Set([
	"applet",
	"base",
	"button",
	"embed",
	"form",
	"frame",
	"frameset",
	"iframe",
	"input",
	"link",
	"math",
	"meta",
	"noscript",
	"object",
	"portal",
	"script",
	"select",
	"svg",
	"template",
	"textarea",
]);

/**
 * Attributes a theme's element loses beyond what the Liquid renderer already drops (event
 * handlers, renderer instructions, raw HTML and script URLs): a form submission target.
 */
export const BLOCKED_PROPS: ReadonlySet<string> = new Set(["formaction"]);

/** Attributes whose value the browser follows as a URL. */
const URL_PROPS = new Set(["action", "background", "cite", "href", "poster", "src", "xlink:href"]);

/** How an attribute name must be spelled to reach the page: lowercase, as HTML writes it. */
const ATTRIBUTE_NAME = /^[a-z][a-z0-9_.:-]*$/;

/** URL schemes a theme may link to; a relative URL, which has none, is allowed too. */
export const LINK_SCHEMES = ["http", "https", "mailto", "tel", "webcal"] as const;

/** A URL with one of {@link LINK_SCHEMES}, or a relative one: no scheme before its first `/`, `?` or `#`. */
const SAFE_URL = new RegExp(
	`^(?:(?:${LINK_SCHEMES.join("|")}):|[^a-z]|[a-z][a-z0-9+.-]*(?:[/?#]|$))`,
	"i",
);

/** Signals a theme that cannot be saved, carrying every problem found rather than the first. */
export class ThemeError extends Error {
	override name = "ThemeError";

	/** Each problem, in the order the templates were read. */
	problems: ThemeProblem[];

	/** @param problems - Every problem found */
	constructor(problems: ThemeProblem[]) {
		super(problems.map((problem) => problem.message).join("; "));
		this.problems = problems;
	}
}

/** What a save found wrong with the theme's shape, before any template is read. */
export type ThemeShapeProblemCode =
	| "too-many-partials"
	| "partial-name"
	| "too-long"
	| "unnamed-partial"
	| "duplicate-partial";

/**
 * Why a theme was refused: a shape problem, a Liquid parse error, a problem `check` found, or
 * the error that stopped the trial render. Liquid's codes are stable across its releases.
 */
export type ThemeProblemCode =
	| ThemeShapeProblemCode
	| LiquidParseErrorCode
	| LiquidProblemCode
	| LiquidRenderErrorCode;

/** One thing wrong with a theme, pointing at the template and the spot to fix. */
export interface ThemeProblem {
	/** `layout`, a partial's name, or `null` for the theme as a whole. */
	template: string | null;
	code: ThemeProblemCode;
	/** The problem in the reader's language. */
	message: string;
	line: number | null;
	column: number | null;
}

/**
 * Compiles a theme's source into the templates a request evaluates. Every template must
 * parse and pass the check against the theme's own partials and the registered components,
 * and the set must render sample data within {@link THEME_LIMITS}; any problem refuses all.
 *
 * @param source - The layout and partials as their author wrote them
 * @param components - The elements the theme may place
 * @param t - Translates the sample data's labels for the trial render
 * @returns The parsed templates, or every problem found with its position
 */
export function compileTheme(
	source: StatusPageThemeSource,
	components: Record<string, LiquidComponentDefinition>,
	t: Translate,
): Result<StatusPageThemeTemplates, ThemeError> {
	let problems = sourceProblems(source, t);
	if (problems.length > 0) return failure(new ThemeError(problems));

	let names = Object.keys(source.partials);
	let layout: Liquid.Template | null = null;
	let partials: Record<string, Liquid.Template> = {};
	for (let [name, text] of [
		[LAYOUT_TEMPLATE, source.layout] as const,
		...entries(source.partials),
	]) {
		let template = Liquid.parse(text);
		if (isFailure(template)) {
			let { start } = template.error.position;
			problems.push({
				template: name,
				code: template.error.code,
				message: liquidMessage(t, "parse", template.error.code, template.error.details),
				line: start.line,
				column: start.column,
			});
			continue;
		}
		for (let problem of check(template.data, { partials: names, tags: [], components })) {
			problems.push({
				template: name,
				code: problem.code,
				message: liquidMessage(t, "check", problem.code, problem.details),
				line: problem.position.start.line,
				column: problem.position.start.column,
			});
		}
		if (name === LAYOUT_TEMPLATE) layout = template.data;
		else partials[name] = template.data;
	}
	if (problems.length > 0 || !layout) return failure(new ThemeError(problems));

	let templates: StatusPageThemeTemplates = { layout, partials };
	let trial = renderTheme(templates, sampleThemeVariables(t), components);
	if (isFailure(trial)) {
		let position = trial.error.position?.start;
		return failure(
			new ThemeError([
				{
					template: null,
					code: trial.error.code,
					message: t("page.editStatusPage.theme.problems.trialRender", {
						message: liquidMessage(t, "render", trial.error.code, trial.error.details),
					}),
					line: position?.line ?? null,
					column: position?.column ?? null,
				},
			]),
		);
	}
	return success(templates);
}

/**
 * Evaluates a compiled theme and renders it as Remix nodes, keeping only markup a status
 * page may carry: no scripts, embeds or forms, no event handlers, and links only to web,
 * mail, phone and calendar addresses.
 *
 * @param templates - What {@link compileTheme} stored
 * @param variables - The page's data, from `themeVariables`
 * @param components - The elements the theme may place
 * @returns The page body, or the error that stopped the template, a reached limit included
 */
export function renderTheme(
	templates: StatusPageThemeTemplates,
	variables: ThemeVariables,
	components: Record<string, LiquidComponentDefinition>,
): Result<RemixNode, LiquidRenderError> {
	let { page, labels, ...rest } = variables;
	let segments = Liquid.evaluate(templates.layout, {
		variables: rest,
		globals: { page, labels },
		partials: templates.partials,
		limits: THEME_LIMITS,
	});
	if (isFailure(segments)) return segments;
	let node = toRemix(segments.data, { components });
	if (isFailure(node)) return node;
	return success(sanitize(node.data));
}

/**
 * The key of every Liquid code's message under the theme's problems. Every code of the three
 * kinds has a message in every bundle; a test holds the English bundle to this union.
 */
export type LiquidMessageKey =
	| `page.editStatusPage.theme.problems.parse.${LiquidParseErrorCode}`
	| `page.editStatusPage.theme.problems.check.${LiquidProblemCode}`
	| `page.editStatusPage.theme.problems.render.${LiquidRenderErrorCode}`;

/**
 * A Liquid error or `check` problem in the reader's language, built from its stable `code`
 * and the `details` it carries.
 *
 * @param t - Translates the message
 * @param kind - Which of Liquid's code tables the code comes from
 * @param code - The error's or problem's code
 * @param details - The values its message interpolates
 */
export function liquidMessage(
	t: Translate,
	kind: "parse" | "check" | "render",
	code: string,
	details: object,
): string {
	let translate = t as (key: string, values: object) => string;
	return translate(`page.editStatusPage.theme.problems.${kind}.${code}`, details);
}

/** Problems with the theme's shape, found before anything parses. */
function sourceProblems(source: StatusPageThemeSource, t: Translate): ThemeProblem[] {
	let problems: ThemeProblem[] = [];
	let names = Object.keys(source.partials);
	if (names.length > MAX_PARTIALS) {
		problems.push(
			wholeTheme(
				"too-many-partials",
				t("page.editStatusPage.theme.problems.tooManyPartials", { limit: MAX_PARTIALS }),
			),
		);
	}
	for (let name of names) {
		if (!PARTIAL_NAME_PATTERN.test(name) || name === LAYOUT_TEMPLATE) {
			problems.push({
				...wholeTheme("partial-name", t("page.editStatusPage.theme.problems.partialName")),
				template: name,
			});
		}
	}
	for (let [name, text] of [
		[LAYOUT_TEMPLATE, source.layout] as const,
		...entries(source.partials),
	]) {
		if (text.length > MAX_TEMPLATE_LENGTH) {
			problems.push({
				...wholeTheme(
					"too-long",
					t("page.editStatusPage.theme.problems.tooLong", { limit: MAX_TEMPLATE_LENGTH }),
				),
				template: name,
			});
		}
	}
	return problems;
}

/**
 * Compiles a theme from the editor's fields: pairs them into a source, then compiles it.
 *
 * @returns The source and its templates, stored together, or every problem found
 */
export function compileThemeFields(
	fields: { layout: string; names: string[]; sources: string[] },
	components: Record<string, LiquidComponentDefinition>,
	t: Translate,
): Result<{ source: StatusPageThemeSource; templates: StatusPageThemeTemplates }, ThemeError> {
	let source = themeSourceFromFields(fields.layout, fields.names, fields.sources, t);
	if (isFailure(source)) return source;
	let templates = compileTheme(source.data, components, t);
	if (isFailure(templates)) return templates;
	return success({ source: source.data, templates: templates.data });
}

/**
 * Pairs the editor's partial fields into a theme's source. A row with neither a name nor a
 * source is the editor's blank row and is skipped; a source without a name, or a name used
 * twice, is a problem rather than a partial silently dropped.
 *
 * @param layout - The layout field
 * @param names - Every partial name field, in the order posted
 * @param sources - Every partial source field, in the same order
 * @param t - Translates the problems
 */
export function themeSourceFromFields(
	layout: string,
	names: string[],
	sources: string[],
	t: Translate,
): Result<StatusPageThemeSource, ThemeError> {
	let partials: Record<string, string> = {};
	let problems: ThemeProblem[] = [];
	for (let index = 0; index < Math.max(names.length, sources.length); index++) {
		let name = (names[index] ?? "").trim();
		let text = sources[index] ?? "";
		if (!name && !text.trim()) continue;
		if (!name) {
			problems.push(
				wholeTheme("unnamed-partial", t("page.editStatusPage.theme.problems.unnamedPartial")),
			);
			continue;
		}
		if (Object.hasOwn(partials, name)) {
			problems.push(
				wholeTheme(
					"duplicate-partial",
					t("page.editStatusPage.theme.problems.duplicatePartial", { name }),
				),
			);
			continue;
		}
		partials[name] = text;
	}
	if (problems.length > 0) return failure(new ThemeError(problems));
	return success({ layout, partials });
}

/** A problem about the theme rather than a spot in one template. */
function wholeTheme(code: ThemeShapeProblemCode, message: string): ThemeProblem {
	return { template: null, code, message, line: null, column: null };
}

/** A record's entries typed as name and source. */
function entries(partials: Record<string, string>): Array<readonly [string, string]> {
	return Object.entries(partials);
}

/**
 * Rebuilds a rendered node keeping only what a public page may carry, on top of what the Liquid
 * renderer drops. Registered components stay, with their children cleaned; host elements lose
 * blocked tags, uppercase or malformed attribute names, and links outside {@link LINK_SCHEMES}.
 */
function sanitize(node: RemixNode): RemixNode {
	if (Array.isArray(node)) return node.map((child: RemixNode) => sanitize(child));
	if (!isElement(node)) return node;
	let { children, ...props } = node.props as Record<string, unknown> & { children?: RemixNode };
	let cleaned = children === undefined ? [] : [sanitize(children)];
	if (typeof node.type !== "string") return createElement(node.type, props, ...cleaned);
	if (BLOCKED_ELEMENTS.has(node.type.toLowerCase())) return null;
	let allowed: Record<string, unknown> = {};
	for (let [name, value] of Object.entries(props)) {
		if (!isAllowedAttribute(name, value)) continue;
		allowed[name] = value;
	}
	return createElement(node.type, allowed, ...cleaned);
}

/** Whether a host element may keep an attribute as written. */
function isAllowedAttribute(name: string, value: unknown): boolean {
	if (!ATTRIBUTE_NAME.test(name) || BLOCKED_PROPS.has(name)) return false;
	if (!URL_PROPS.has(name)) return true;
	if (typeof value !== "string") return false;
	return SAFE_URL.test(visibleCharacters(value));
}

/** A URL as a browser reads it: whitespace and control characters dropped, as it ignores them. */
function visibleCharacters(value: string): string {
	let visible = "";
	for (let index = 0; index < value.length; index++) {
		if (value.charCodeAt(index) > 32) visible += value[index];
	}
	return visible;
}

/** Whether a node is an element the renderer built, which the sanitizer rebuilds. */
function isElement(
	node: RemixNode,
): node is RemixNode & { type: Parameters<typeof createElement>[0]; props: object } {
	return typeof node === "object" && node !== null && "$rmx" in node && "type" in node;
}
