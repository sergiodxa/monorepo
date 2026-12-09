/**
 * Tests the status page theme reference against what a theme really receives and places:
 * every variable and field the sample data carries, every registered element, a description
 * in every language, and the customer docs page that prints the same lists.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { SUPPORTED_LANGUAGES, translate } from "~/app/initializers/i18n";
import { MAX_PARTIALS, MAX_TEMPLATE_LENGTH, THEME_LIMITS } from "~/app/services/status-page-theme";
import { themeReference } from "~/app/services/status-page-theme-reference";
import { sampleThemeVariables } from "~/app/services/status-page-theme-variables";
import doc from "~/resources/docs/concepts/status-page-themes.md?raw";
import { themeComponents } from "~/resources/views/status-pages/theme-components";

let { t } = translate("en");
let reference = themeReference(t);

/** The keys of an object, or of an array's first item, as the sample data holds them. */
function keysOf(value: unknown): string[] {
	let item = Array.isArray(value) ? value[0] : value;
	return typeof item === "object" && item !== null ? Object.keys(item) : [];
}

describe("themeReference", () => {
	test("lists every variable and field the sample data carries", () => {
		let sample = sampleThemeVariables(t);

		expect(reference.variables.map((variable) => variable.name).sort()).toEqual(
			Object.keys(sample).sort(),
		);
		for (let variable of reference.variables) {
			expect(variable.fields.map((field) => field.name).sort()).toEqual(
				keysOf(sample[variable.name as keyof typeof sample]).sort(),
			);
		}
	});

	test("lists every element a theme can place", () => {
		expect(reference.components.map((component) => component.name).sort()).toEqual(
			Object.keys(themeComponents(t)).sort(),
		);
	});

	test.each(SUPPORTED_LANGUAGES)("describes everything in %s", (language) => {
		let translated = themeReference(translate(language).t);
		let descriptions = [
			...translated.variables.map((variable) => variable.description),
			...translated.components.flatMap((component) => [
				component.description,
				...component.attributes.map((attribute) => attribute.description),
			]),
		];

		for (let description of descriptions) {
			expect(description).not.toMatch(/^page\.editStatusPage/);
			expect(description.trim()).not.toBe("");
		}
	});
});

describe("the status page themes docs page", () => {
	test("lists every variable with its type, description and fields", () => {
		for (let variable of reference.variables) {
			let row = doc.split("\n").find((line) => line.startsWith(`| \`${variable.name}\` `));
			expect(row, variable.name).toBeDefined();
			expect(row).toContain(` ${variable.type} `);
			expect(row?.toLowerCase()).toContain(variable.description.toLowerCase());
			if (variable.fields.length === 0) continue;
			let fields = doc.split("\n").find((line) => line.startsWith(`- \`${variable.name}\`: `));
			expect(fields).toBe(
				`- \`${variable.name}\`: ${variable.fields.map((field) => `\`${field.name}\``).join(", ")}`,
			);
		}
	});

	test("lists every element with its attributes and description", () => {
		for (let component of reference.components) {
			let row = doc.split("\n").find((line) => line.startsWith(`| \`<${component.name}>\` `));
			expect(row, component.name).toBeDefined();
			expect(row?.toLowerCase()).toContain(component.description.toLowerCase());
			for (let attribute of component.attributes) expect(row).toContain(`\`${attribute.name}\``);
		}
	});

	test("states the limits a save and a visit enforce", () => {
		let numbers = [
			MAX_PARTIALS,
			MAX_TEMPLATE_LENGTH,
			THEME_LIMITS.renderScore,
			THEME_LIMITS.assignScore,
			THEME_LIMITS.outputBytes,
			THEME_LIMITS.depth,
		];
		for (let number of numbers) expect(doc).toContain(number.toLocaleString("en"));
	});

	test("names everything the published page leaves out", () => {
		for (let element of reference.removed.elements) expect(doc).toContain(`\`<${element}>\``);
		for (let scheme of reference.removed.linkSchemes) expect(doc).toContain(`\`${scheme}\``);
	});
});
