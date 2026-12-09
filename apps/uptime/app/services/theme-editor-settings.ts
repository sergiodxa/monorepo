/**
 * The theme editor's own settings: how the code reads (font size, indentation, wrapping, line
 * numbers), when it is checked and previewed, and the preview's width and colours. Each one is
 * read from its cookie on its own, so a value the editor no longer takes falls back alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap, wrap } from "@sdxc/result";
import { boolean, enum_, literal, number, parseSafe, union } from "remix/data-schema";

import { themeEditorSettings } from "~/app/initializers/cookies";

/** The smallest font size the editor takes, in pixels. */
export const THEME_EDITOR_FONT_SIZE_MIN = 12;

/** The largest font size the editor takes, in pixels. */
export const THEME_EDITOR_FONT_SIZE_MAX = 20;

/** Every whole-pixel font size the editor takes, smallest first. */
export const THEME_EDITOR_FONT_SIZES = Array.from(
	{ length: THEME_EDITOR_FONT_SIZE_MAX - THEME_EDITOR_FONT_SIZE_MIN + 1 },
	(_, index) => THEME_EDITOR_FONT_SIZE_MIN + index,
);

/** The spaces one Tab may insert. */
export const THEME_EDITOR_INDENTS = ["tab", 2, 4] as const;

/** The shortest pause, in milliseconds, before the editor checks what was typed. */
export const THEME_EDITOR_CHECK_DELAY_MIN = 200;

/** The longest pause, in milliseconds, before the editor checks what was typed. */
export const THEME_EDITOR_CHECK_DELAY_MAX = 3000;

/** The widths the preview can draw the page at, in pixels, widest first; the frame's own width is `null`. */
export const THEME_PREVIEW_WIDTHS = [1536, 1280, 1024, 768, 640, 390] as const;

/** The colour schemes the preview can draw the page in; `system` follows the author's device. */
export const THEME_PREVIEW_SCHEMES = ["system", "light", "dark"] as const;

/** One width the preview can draw the page at. */
export type ThemePreviewWidth = (typeof THEME_PREVIEW_WIDTHS)[number];

/** One colour scheme the preview can draw the page in. */
export type ThemePreviewScheme = (typeof THEME_PREVIEW_SCHEMES)[number];

/** Every setting the editor keeps between visits. */
export interface ThemeEditorSettings {
	fontSize: number;
	indent: (typeof THEME_EDITOR_INDENTS)[number];
	wrap: boolean;
	lineNumbers: boolean;
	/** Checks the theme for problems whenever typing pauses. */
	liveCheck: boolean;
	/** How long typing pauses before the check and the preview run, in milliseconds. */
	checkDelay: number;
	/** Refreshes the preview whenever typing pauses while it shows. */
	autoRefresh: boolean;
	/** The width the preview draws the page at; `null` fills the preview pane. */
	previewWidth: ThemePreviewWidth | null;
	previewScheme: ThemePreviewScheme;
}

/** The settings of an author who has changed none. */
export const DEFAULT_THEME_EDITOR_SETTINGS: ThemeEditorSettings = {
	fontSize: 15,
	indent: "tab",
	wrap: false,
	lineNumbers: true,
	liveCheck: true,
	checkDelay: 500,
	autoRefresh: true,
	previewWidth: null,
	previewScheme: "system",
};

/** What each setting accepts; anything else reads as its default. */
const SCHEMAS = {
	fontSize: number().refine(
		(value) => THEME_EDITOR_FONT_SIZES.includes(value),
		"Not a font size the editor takes",
	),
	indent: union([
		literal("tab"),
		number().refine(
			(value) => THEME_EDITOR_INDENTS.some((indent) => indent === value),
			"Not an indentation the editor takes",
		),
	]),
	wrap: boolean(),
	lineNumbers: boolean(),
	liveCheck: boolean(),
	checkDelay: number().refine(
		(value) =>
			Number.isInteger(value) &&
			value >= THEME_EDITOR_CHECK_DELAY_MIN &&
			value <= THEME_EDITOR_CHECK_DELAY_MAX,
		"Not a delay the editor takes",
	),
	autoRefresh: boolean(),
	previewWidth: number().refine(
		(value) => THEME_PREVIEW_WIDTHS.some((width) => width === value),
		"Not a width the preview takes",
	),
	previewScheme: enum_(THEME_PREVIEW_SCHEMES),
};

/**
 * Keeps each setting the stored object holds that its schema accepts, and the default for
 * the rest; a stored `previewWidth` of `null` is the pane's own width.
 */
export function parseThemeEditorSettings(stored: unknown): ThemeEditorSettings {
	let settings = { ...DEFAULT_THEME_EDITOR_SETTINGS };
	if (typeof stored !== "object" || stored === null) return settings;
	let values = stored as Record<string, unknown>;
	for (let key of Object.keys(SCHEMAS) as Array<keyof typeof SCHEMAS>) {
		let schema: Parameters<typeof parseSafe>[0] = SCHEMAS[key];
		let result = parseSafe(schema, values[key]);
		if (result.success) Object.assign(settings, { [key]: result.value });
	}
	if (values.previewWidth === null) settings.previewWidth = null;
	return settings;
}

/**
 * The editor settings this request carries, with the default for any it lacks; the cookie
 * holds them as a JSON string, and one that does not parse counts as none stored.
 */
export async function readThemeEditorSettings(request: Request): Promise<ThemeEditorSettings> {
	let stored: unknown = await themeEditorSettings.parse(request.headers.get("Cookie"));
	if (typeof stored !== "string") return parseThemeEditorSettings(null);
	return parseThemeEditorSettings(
		unwrap(
			wrap((): unknown => JSON.parse(stored)),
			() => null,
		),
	);
}

/**
 * Whether the browser asks to save data, through the `Save-Data` header; while it does, the
 * editor checks and previews only when the author asks.
 */
export function savesData(request: Request): boolean {
	return request.headers.get("Save-Data")?.trim().toLowerCase() === "on";
}
