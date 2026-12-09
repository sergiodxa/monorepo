/**
 * Standalone (non-session) cookies used by the HTTP layer: `returnTo`, a short-lived
 * cookie remembering the page an unauthenticated visitor was trying to reach so the
 * auth callback can send them back after signing in (kept out of the URL, which wou
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createCookie } from "remix/cookie";

/**
 * Remembers the path to return to after a successful sign-in. Left unsigned: the
 * value is narrowed to a same-origin relative path before use, so tampering can
 * only redirect within the app.
 */
export const returnTo = createCookie("uptime:return-to", {
	path: "/",
	maxAge: 60 * 5,
	httpOnly: true,
	sameSite: "Lax",
	secure: import.meta.env.PROD,
});

/**
 * Remembers the visitor's chosen UI language for a year, for signed-out visitors and
 * signed-in ones without an explicit account preference.
 */
export const language = createCookie("uptime:language", {
	path: "/",
	maxAge: 60 * 60 * 24 * 365,
	httpOnly: true,
	sameSite: "Lax",
	secure: import.meta.env.PROD,
});

/** Remembers the dashboard's last-selected monitor-type tab for a year. */
export const dashboardTab = createCookie("uptime:dashboard-tab", {
	path: "/",
	maxAge: 60 * 60 * 24 * 365,
	httpOnly: true,
	sameSite: "Lax",
	secure: import.meta.env.PROD,
});

/** The font sizes the theme editor offers, in pixels. */
export const THEME_EDITOR_FONT_SIZES = [13, 14, 15, 16] as const;

/** A font size the theme editor offers. */
export type ThemeEditorFontSize = (typeof THEME_EDITOR_FONT_SIZES)[number];

/** The theme editor's font size when no choice is stored. */
export const DEFAULT_THEME_EDITOR_FONT_SIZE: ThemeEditorFontSize = 15;

/**
 * Remembers the theme editor's font size for a year. The editor's own script writes it as the
 * picker changes, so it is readable by script; it holds a size and nothing secret.
 */
export const themeEditorFontSize = createCookie("uptime:theme-editor-font-size", {
	path: "/app",
	maxAge: 60 * 60 * 24 * 365,
	httpOnly: false,
	sameSite: "Lax",
	secure: import.meta.env.PROD,
});

/**
 * The theme editor's font size on this request, from its cookie; a missing cookie, or one
 * holding a size the editor no longer offers, reads as the default.
 */
export async function readThemeEditorFontSize(request: Request): Promise<ThemeEditorFontSize> {
	let stored = Number(await themeEditorFontSize.parse(request.headers.get("Cookie")));
	return THEME_EDITOR_FONT_SIZES.find((size) => size === stored) ?? DEFAULT_THEME_EDITOR_FONT_SIZE;
}
