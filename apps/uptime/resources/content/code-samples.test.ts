/**
 * Tests the code the marketing pages show against the product it advertises: the status
 * page theme sample saves through the same checks the theme editor runs, so a visitor who
 * copies it gets a theme Uptime accepts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createTranslator } from "@sdxc/i18n";
import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { compileTheme } from "~/app/services/status-page-theme";
import { THEME_LAYOUT_LIQUID, THEME_SERVICE_LIQUID } from "~/resources/content/code-samples";
import en from "~/resources/locales/en";
import { themeComponents } from "~/resources/views/status-pages/theme-components";

let { intl } = createTranslator({
	resources: { en },
	supportedLanguages: ["en"],
	fallbackLanguage: "en",
})();

describe("status page theme sample", () => {
	test("saves through the theme editor's checks", () => {
		let result = compileTheme(
			{ layout: THEME_LAYOUT_LIQUID, partials: { service: THEME_SERVICE_LIQUID } },
			themeComponents(intl.t),
			intl.t,
		);
		expect(result).toSatisfy(isSuccess);
	});
});
