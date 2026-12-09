/**
 * Tests the status page theme service: the default theme compiles, a save refuses syntax
 * errors, unknown partials, bad component attributes, bad partial names and runaway loops
 * with their positions, and rendering keeps scripts and handlers off the public page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MessageKey } from "@sdxc/i18n";

import { createTranslator } from "@sdxc/i18n";
import { isFailure, isSuccess, unwrap } from "@sdxc/result";
import { renderToString } from "remix/component/server";
import { describe, expect, expectTypeOf, test } from "vitest";

import type { LiquidMessageKey } from "~/app/services/status-page-theme";
import type { StatusPageThemeSource, StatusPageThemeTemplates } from "~/database/schema";

import { compileTheme, renderTheme } from "~/app/services/status-page-theme";
import { sampleThemeVariables } from "~/app/services/status-page-theme-variables";
import en from "~/resources/locales/en";
import esMessages from "~/resources/locales/es";
import { DEFAULT_THEME_SOURCE } from "~/resources/views/status-pages/default-theme";
import { themeComponents } from "~/resources/views/status-pages/theme-components";

let { intl } = createTranslator({
	resources: { en },
	supportedLanguages: ["en"],
	fallbackLanguage: "en",
})();

let THEME_COMPONENTS = themeComponents(intl.t);

/** Compiles a theme made of `layout` and, optionally, partials. */
function compile(layout: string, partials: Record<string, string> = {}) {
	let source: StatusPageThemeSource = { layout, partials };
	return compileTheme(source, THEME_COMPONENTS, intl.t);
}

/** Renders a theme's layout with the sample data to HTML, the way a request renders it. */
async function renderHTML(layout: string): Promise<string> {
	let templates = unwrap(compile(layout));
	let node = unwrap(renderTheme(templates, sampleThemeVariables(intl.t), THEME_COMPONENTS));
	return await renderToString(node);
}

describe("compileTheme", () => {
	test("compiles the default theme", () => {
		let result = compileTheme(DEFAULT_THEME_SOURCE, THEME_COMPONENTS, intl.t);
		expect(isSuccess(result)).toBe(true);
		if (isFailure(result)) return;
		expect(Object.keys(result.data.partials).sort()).toEqual([
			"cron-job",
			"maintenance-window",
			"service",
		]);
	});

	test("survives a JSON round trip, the way the templates are stored", () => {
		let templates = unwrap(compileTheme(DEFAULT_THEME_SOURCE, THEME_COMPONENTS, intl.t));
		let stored = JSON.parse(JSON.stringify(templates)) as StatusPageThemeTemplates;
		expect(isSuccess(renderTheme(stored, sampleThemeVariables(intl.t), THEME_COMPONENTS))).toBe(
			true,
		);
	});

	test("reports a syntax error with its template, line and column", () => {
		let result = compile("<h1>Hi</h1>\n{% if page.title %}\n<p>open</p>");
		expect(isFailure(result)).toBe(true);
		if (!isFailure(result)) return;
		expect(result.error.problems).toHaveLength(1);
		expect(result.error.problems[0]).toMatchObject({ template: "layout", line: 2 });
		expect(result.error.problems[0]?.column).toEqual(expect.any(Number));
	});

	test("names each problem by its code, in the reader's language and without its position", () => {
		let { intl: es } = createTranslator({
			resources: { en, es: esMessages },
			supportedLanguages: ["en", "es"],
			fallbackLanguage: "en",
		})("es");
		let result = compileTheme(
			{ layout: "<p>\n{% if page.title %}", partials: { card: "{{ x | nope }}" } },
			themeComponents(es.t),
			es.t,
		);
		expect(isFailure(result)).toBe(true);
		if (!isFailure(result)) return;
		expect(result.error.problems).toEqual([
			expect.objectContaining({
				template: "layout",
				code: "unclosed-tag",
				message: "La etiqueta if nunca se cierra con endif.",
				line: 2,
			}),
			expect.objectContaining({
				template: "card",
				code: "unknown-filter",
				message: "El filtro nope no existe.",
			}),
		]);
	});

	test("has a message for every Liquid error and problem code", () => {
		expectTypeOf<LiquidMessageKey>().toExtend<MessageKey<typeof en>>();
	});

	test("reports a partial the theme does not define, in the partial that renders it", () => {
		let result = compile("{% render 'card' %}", { card: "\n\n{% render 'missing' %}" });
		expect(isFailure(result)).toBe(true);
		if (!isFailure(result)) return;
		expect(result.error.problems).toEqual([
			expect.objectContaining({ template: "card", line: 3, column: 1 }),
		]);
		expect(result.error.problems[0]?.message).toContain("missing");
	});

	test("reports a literal component attribute its schema refuses", () => {
		let result = compile('<p>ok</p>\n  <status-badge status="sideways"></status-badge>');
		expect(isFailure(result)).toBe(true);
		if (!isFailure(result)) return;
		expect(result.error.problems[0]).toMatchObject({ template: "layout", line: 2 });
	});

	test("reports a printed component attribute of the wrong shape through the trial render", () => {
		let result = compile("<uptime-bar history={{ page.title }}></uptime-bar>");
		expect(isFailure(result)).toBe(true);
		if (!isFailure(result)) return;
		expect(result.error.problems[0]?.message).toContain("uptime-bar");
	});

	test("refuses a partial name a template cannot render by", () => {
		let result = compile("hi", { "Bad Name": "x" });
		expect(isFailure(result)).toBe(true);
		if (!isFailure(result)) return;
		expect(result.error.problems[0]).toMatchObject({ template: "Bad Name", line: null });
	});

	test("refuses a theme whose trial render runs past the limits", () => {
		let result = compile("{% for i in (1..200000) %}x{% endfor %}");
		expect(isFailure(result)).toBe(true);
	});

	test("refuses a partial that renders itself forever", () => {
		let result = compile("{% render 'loop' %}", { loop: "{% render 'loop' %}" });
		expect(isFailure(result)).toBe(true);
	});
});

describe("renderTheme", () => {
	test("renders the default theme's components with the visitor's copy", async () => {
		let html = await renderHTML(DEFAULT_THEME_SOURCE.layout.replace(/{% render[^%]*%}/g, ""));
		expect(html).toContain("Sample status");
		expect(html).toContain("Partial System Outage");
		expect(html).toContain("Scheduled maintenance");
	});

	test("keeps scripts, event handlers, raw HTML and script URLs off the page", async () => {
		let html = await renderHTML(
			[
				"<script>alert(1)</script>",
				'<p onclick="alert(2)" innerHTML="<b>raw</b>">kept</p>',
				'<a href="javascript:alert(3)">link</a>',
				'<a href="https://example.com/ok">fine</a>',
				'<iframe src="https://example.com"></iframe>',
				"<scr{% if true %}ipt{% endif %}>alert(4)</script>",
			].join("\n"),
		);
		expect(html).not.toContain("alert(1)");
		expect(html).not.toContain("onclick");
		expect(html).not.toContain("<b>raw</b>");
		expect(html).not.toContain("javascript:");
		expect(html).not.toContain("<iframe");
		expect(html).not.toContain("alert(4)");
		expect(html).toContain("kept");
		expect(html).toContain('href="https://example.com/ok"');
	});

	test("draws an uptime bar for a service with no history yet", async () => {
		let html = await renderHTML(
			"{% for monitor in monitors %}<uptime-bar history={{ monitor.history }}></uptime-bar>{% endfor %}",
		);
		expect(html.match(/90 days ago/g)).toHaveLength(4);
	});

	test("renders a monitor whose history is still empty", async () => {
		let templates = unwrap(
			compile(
				"{% for monitor in monitors %}<uptime-bar history={{ monitor.history }}></uptime-bar>{% endfor %}",
			),
		);
		let variables = sampleThemeVariables(intl.t);
		variables.monitors = variables.monitors.map((monitor) => ({ ...monitor, history: [] }));
		let node = unwrap(renderTheme(templates, variables, THEME_COMPONENTS));
		let html = await renderToString(node);
		expect(html.match(/90 days ago/g)).toHaveLength(4);
	});

	test("keeps calendar subscription links", async () => {
		let html = await renderHTML('<a href="{{ calendar.webcal_url }}">Subscribe</a>');
		expect(html).toContain('href="webcal://example.com/status/sample/maintenance.ics"');
	});

	test("prints data as text, never as markup", async () => {
		let templates = unwrap(compile("<h1>{{ page.title }}</h1>"));
		let variables = sampleThemeVariables(intl.t);
		variables.page.title = "<img src=x onerror=alert(1)>";
		let node = unwrap(renderTheme(templates, variables, THEME_COMPONENTS));
		let html = await renderToString(node);
		expect(html).toContain("&lt;img");
		expect(html).not.toContain("<img");
	});
});
