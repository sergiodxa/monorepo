/**
 * Tests for reading the theme editor's settings back from its cookie and the data-saver header,
 * the inputs the editor page renders its settings dialog and preview bar from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import { themeEditorSettings } from "~/app/initializers/cookies";
import {
	DEFAULT_THEME_EDITOR_SETTINGS,
	parseThemeEditorSettings,
	readThemeEditorSettings,
	savesData,
} from "~/app/services/theme-editor-settings";

describe("parseThemeEditorSettings", () => {
	test("starts from the defaults when nothing is stored", () => {
		expect(parseThemeEditorSettings(null)).toEqual(DEFAULT_THEME_EDITOR_SETTINGS);
		expect(DEFAULT_THEME_EDITOR_SETTINGS.indent).toBe("tab");
	});

	test("keeps each valid setting and the default for an invalid one", () => {
		let settings = parseThemeEditorSettings({
			fontSize: 18,
			indent: 3,
			wrap: true,
			lineNumbers: "no",
			checkDelay: 50,
			previewWidth: 768,
			previewScheme: "dark",
		});

		expect(settings).toEqual({
			...DEFAULT_THEME_EDITOR_SETTINGS,
			fontSize: 18,
			wrap: true,
			previewWidth: 768,
			previewScheme: "dark",
		});
	});

	test("keeps tabs or a space width the editor offers as the indentation", () => {
		expect(parseThemeEditorSettings({ indent: 2 }).indent).toBe(2);
		expect(parseThemeEditorSettings({ indent: "tab" }).indent).toBe("tab");
		expect(parseThemeEditorSettings({ indent: "spaces" }).indent).toBe("tab");
	});

	test("keeps a stored preview width of null as the pane's own width", () => {
		expect(parseThemeEditorSettings({ previewWidth: null }).previewWidth).toBeNull();
		expect(parseThemeEditorSettings({ previewWidth: 777 }).previewWidth).toBeNull();
	});
});

describe("readThemeEditorSettings", () => {
	test("reads the settings the editor's script stored as base64 JSON", async () => {
		let value = btoa(JSON.stringify({ fontSize: 13, liveCheck: false }));
		let request = new Request("https://uptime.com/app", {
			headers: { Cookie: `${themeEditorSettings.name}=${value}` },
		});

		let settings = await readThemeEditorSettings(request);

		expect(settings).toMatchObject({ fontSize: 13, liveCheck: false, autoRefresh: true });
	});

	test("starts from the defaults when the cookie holds no JSON", async () => {
		let request = new Request("https://uptime.com/app", {
			headers: { Cookie: `${themeEditorSettings.name}=${btoa("15")}x` },
		});

		expect(await readThemeEditorSettings(request)).toEqual(DEFAULT_THEME_EDITOR_SETTINGS);
	});
});

describe("savesData", () => {
	test("is on only when the browser sends Save-Data: on", () => {
		let request = (value?: string) =>
			new Request("https://uptime.com/app", { headers: value ? { "Save-Data": value } : {} });

		expect(savesData(request("on"))).toBe(true);
		expect(savesData(request("off"))).toBe(false);
		expect(savesData(request())).toBe(false);
	});
});
