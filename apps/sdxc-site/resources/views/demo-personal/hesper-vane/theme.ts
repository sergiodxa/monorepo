/**
 * Hesper Vane's palette, faces and reading preferences: warm paper, iron-gall ink and one
 * cinnabar rule, plus the reader's own choices of size, measure, paper and face, read from a
 * cookie (or the address that just set them) so every page draws them without a script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PaletteScale } from "~/resources/components/demo-theme";

/** Cinnabar at hue 32, the colour of a printer's second ink on a title page. */
export const BRAND: PaletteScale = [
	"oklch(0.975 0.012 40)",
	"oklch(0.94 0.03 38)",
	"oklch(0.88 0.06 36)",
	"oklch(0.79 0.1 34)",
	"oklch(0.68 0.14 32)",
	"oklch(0.58 0.16 31)",
	"oklch(0.5 0.15 30)",
	"oklch(0.43 0.13 29)",
	"oklch(0.36 0.1 28)",
	"oklch(0.28 0.075 28)",
	"oklch(0.21 0.05 28)",
];

/** Laid-paper neutrals, warm enough that the page reads as stock rather than screen. */
export const NEUTRAL: PaletteScale = [
	"oklch(0.982 0.009 82)",
	"oklch(0.958 0.013 80)",
	"oklch(0.912 0.016 78)",
	"oklch(0.83 0.018 75)",
	"oklch(0.71 0.02 72)",
	"oklch(0.59 0.02 68)",
	"oklch(0.49 0.019 64)",
	"oklch(0.4 0.017 60)",
	"oklch(0.31 0.015 58)",
	"oklch(0.22 0.012 56)",
	"oklch(0.16 0.01 56)",
];

/** An old-style book face for every word on the site, the reader's own where none is installed. */
export const SERIF =
	"'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Charter, 'Sitka Text', Georgia, serif";

/** A humanist sans for a reader who asks for one; the site itself stays in its serif. */
export const SANS =
	"'Gill Sans', 'Gill Sans MT', 'Seravek', 'Avenir Next', 'Segoe UI', system-ui, sans-serif";

/** The cookie that keeps the reader's settings, as `size.measure.paper.face`. */
export const READER_COOKIE = "hv-reader";

/** The cookie that keeps the reader's place, as `story/chapter`. */
export const PLACE_COOKIE = "hv-place";

/** How long a reader's settings and place are kept: a year. */
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** The query a post lands with, naming what it just saved, so the page can acknowledge it. */
export const SAVED_PARAM = "saved";

/** Body sizes for chapter prose. */
export const SIZES = { s: "1.0625rem", m: "1.1875rem", l: "1.3125rem", xl: "1.5rem" } as const;

/** Line lengths for chapter prose, in the face's own `ch`. */
export const MEASURES = { narrow: "30rem", standard: "36rem", wide: "42rem" } as const;

/** Papers a reader can pick; `auto` follows the device's light or dark. */
export const PAPERS = ["auto", "light", "sepia", "dark"] as const;

/** Faces a reader can set chapters in. */
export const FACES = ["serif", "sans"] as const;

/** One reader's choices, applied to every chapter and to the paper of every page. */
export interface ReaderPrefs {
	size: keyof typeof SIZES;
	measure: keyof typeof MEASURES;
	paper: (typeof PAPERS)[number];
	face: (typeof FACES)[number];
}

/** What a reader who never chose anything reads with. */
export const DEFAULT_PREFS: ReaderPrefs = {
	size: "m",
	measure: "standard",
	paper: "auto",
	face: "serif",
};

/**
 * Reads one named cookie from a request.
 *
 * @returns The decoded value, or `null` when the request carries none.
 */
export function readCookie(request: Request, name: string): string | null {
	for (let pair of (request.headers.get("Cookie") ?? "").split(";")) {
		let [key = "", ...value] = pair.trim().split("=");
		if (key === name) return decodeURIComponent(value.join("="));
	}
	return null;
}

/**
 * Reads `size.measure.paper.face`, keeping the default for any part that is missing or
 * unknown, so a stale or hand-edited cookie still yields a readable page.
 */
export function parsePrefs(value: string | null): ReaderPrefs {
	let [size, measure, paper, face] = (value ?? "").split(".");
	return {
		size: size !== undefined && Object.hasOwn(SIZES, size) ? (size as ReaderPrefs["size"]) : "m",
		measure:
			measure !== undefined && Object.hasOwn(MEASURES, measure)
				? (measure as ReaderPrefs["measure"])
				: "standard",
		paper: PAPERS.find((option) => option === paper) ?? "auto",
		face: FACES.find((option) => option === face) ?? "serif",
	};
}

/** Writes prefs back as the compact value the cookie and the query carry. */
export function serializePrefs(prefs: ReaderPrefs): string {
	return [prefs.size, prefs.measure, prefs.paper, prefs.face].join(".");
}

/** The prefs a page draws with: the cookie's, or the defaults before the reader chose any. */
export function readPrefs(request: Request): ReaderPrefs {
	return parsePrefs(readCookie(request, READER_COOKIE));
}

/**
 * A `Set-Cookie` value for one of the site's cookies, scoped to the site's own path, kept for
 * a year, sent on top-level navigation only and unreadable by scripts.
 *
 * @param path The site's root address, which the cookie is scoped to.
 */
export function setCookie(name: string, value: string, path: string): string {
	return `${name}=${encodeURIComponent(value)}; Path=${path}; Max-Age=${COOKIE_MAX_AGE}; SameSite=Lax; HttpOnly`;
}

/**
 * The kit's colour roles drawn from a pinned paper, so the package components on a page take
 * the paper's ink, rules and cinnabar too; a theme-led paper already derives its colours from
 * these roles and leaves them alone.
 */
const KIT_ON_PAPER: Record<string, string> = {
	"--ui-bg": "var(--hv-paper)",
	"--ui-fg": "var(--hv-ink)",
	"--ui-neutral-fg-emphasis": "var(--hv-ink)",
	"--ui-neutral-fg-muted": "var(--hv-soft)",
	"--ui-neutral-border": "var(--hv-rule)",
	"--ui-neutral-border-strong": "var(--hv-soft)",
	"--ui-neutral-bg-tint": "var(--hv-wash)",
	"--ui-neutral-bg-tint-hover": "var(--hv-wash)",
	"--ui-brand-fg": "var(--hv-accent)",
	"--ui-brand-ring": "var(--hv-accent)",
	"--ui-brand-bg-solid": "var(--hv-accent)",
	"--ui-brand-border-strong": "color-mix(in oklch, var(--hv-accent) 70%, var(--hv-paper))",
};

/**
 * How the kit's reading and personal parts are drawn in this house, set once on the page so
 * every one of them inherits it: cinnabar marks, ruled contents, typed cards on paper-toned
 * stock, dotted logs and a dark ledge under the shelves.
 */
export const KIT_LOOK: Record<string, string> = {
	"--ui-reading-progress-color": "var(--hv-accent)",
	"--ui-progress-track-current": "var(--hv-ink)",
	"--ui-progress-track-read": "color-mix(in oklch, var(--hv-accent) 70%, var(--hv-paper))",
	"--ui-progress-track-hover": "var(--hv-accent)",
	"--ui-progress-track-caption-fg": "var(--hv-soft)",
	"--ui-serial-contents-mark-color": "var(--hv-accent)",
	"--ui-reader-settings-option-checked": "var(--hv-accent)",
	"--ui-reader-settings-legend-fg": "var(--hv-soft)",
	"--ui-bookshelf-row": "228px",
	"--ui-bookshelf-ledge": "9px",
	"--ui-bookshelf-ledge-color": "color-mix(in oklch, var(--hv-ink) 72%, oklch(0.5 0.08 55))",
	"--ui-bookshelf-ledge-edge": "color-mix(in oklch, var(--hv-ink) 30%, transparent)",
	"--ui-book-prose-drop-cap-color": "var(--hv-accent)",
	"--ui-book-prose-break-color": "var(--hv-accent)",
	"--ui-book-prose-quote-rule": "var(--hv-rule)",
	"--ui-catalogue-card-bg": "color-mix(in oklch, var(--hv-paper) 90%, oklch(0.85 0.06 85))",
	"--ui-catalogue-card-fg": "var(--hv-ink)",
	"--ui-catalogue-card-rule-color": "color-mix(in oklch, var(--hv-rule) 80%, transparent)",
	"--ui-catalogue-card-accent": "var(--hv-accent)",
	"--ui-catalogue-card-note-font-family": "var(--hv-sans), sans-serif",
	"--ui-catalogue-card-hole-bg": "var(--hv-paper)",
	"--ui-margin-entry-rule-color": "var(--hv-rule)",
	"--ui-margin-entry-label-fg": "var(--hv-accent)",
	"--ui-margin-entry-date-fg": "var(--hv-soft)",
	"--ui-change-log-rule-style": "dotted",
	"--ui-change-log-rule-color": "var(--hv-rule)",
	"--ui-change-log-date-width": "7.5rem",
	"--ui-change-log-tag-width": "9rem",
	"--ui-change-log-date-fg": "var(--hv-soft)",
	"--ui-change-log-tag-fg": "var(--hv-accent)",
	"--ui-now-page-rule-color": "var(--hv-rule)",
	"--ui-now-page-label-width": "8rem",
	"--ui-now-page-label-fg": "var(--hv-accent)",
	"--ui-now-page-label-font-size": "1em",
	"--ui-now-page-label-font-weight": "400",
	"--ui-now-page-label-letter-spacing": "0.09em",
	"--ui-now-page-label-text-transform": "none",
	"--ui-now-page-text-font-size": "1.1875rem",
};

/**
 * The colours a paper paints with. `auto` leans on the theme's own light and dark roles; the
 * others pin their colours, so a reader who picks sepia at midnight gets sepia.
 */
export function paperTokens(paper: ReaderPrefs["paper"]): Record<string, string> {
	if (paper === "light") {
		return {
			"--hv-paper": "oklch(0.982 0.009 82)",
			"--hv-wash": "oklch(0.952 0.013 80)",
			"--hv-ink": "oklch(0.22 0.014 56)",
			"--hv-soft": "oklch(0.47 0.02 62)",
			"--hv-rule": "oklch(0.85 0.017 76)",
			"--hv-accent": "oklch(0.5 0.15 30)",
			colorScheme: "light",
			...KIT_ON_PAPER,
		};
	}
	if (paper === "sepia") {
		return {
			"--hv-paper": "oklch(0.925 0.036 78)",
			"--hv-wash": "oklch(0.895 0.042 76)",
			"--hv-ink": "oklch(0.27 0.035 52)",
			"--hv-soft": "oklch(0.46 0.045 58)",
			"--hv-rule": "oklch(0.8 0.045 72)",
			"--hv-accent": "oklch(0.47 0.13 33)",
			colorScheme: "light",
			...KIT_ON_PAPER,
		};
	}
	if (paper === "dark") {
		return {
			"--hv-paper": "oklch(0.19 0.01 60)",
			"--hv-wash": "oklch(0.235 0.012 60)",
			"--hv-ink": "oklch(0.9 0.014 80)",
			"--hv-soft": "oklch(0.7 0.018 74)",
			"--hv-rule": "oklch(0.34 0.014 62)",
			"--hv-accent": "oklch(0.74 0.12 38)",
			colorScheme: "dark",
			...KIT_ON_PAPER,
		};
	}
	return {
		"--hv-paper": "var(--ui-bg)",
		"--hv-wash": "var(--ui-neutral-bg-tint-hover)",
		"--hv-ink": "var(--ui-fg)",
		"--hv-soft": "var(--ui-neutral-fg-muted)",
		"--hv-rule": "var(--ui-neutral-border)",
		"--hv-accent": "var(--ui-brand-fg)",
	};
}
