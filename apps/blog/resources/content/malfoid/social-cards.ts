/**
 * What each Malfoid app page's social card says and shows, in English and Argentine Spanish:
 * the line under the app's name, the two facts under the rule, and the artwork beside them,
 * named by the files the site already serves. `apps social-cards` draws a card from each.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PageLocale } from "~/app/services/page-locale";
import type { StickerId } from "~/resources/content/malfoid/stickers";

import { STICKERS } from "~/resources/content/malfoid/stickers";

/** The apps with cards, each a family of pages drawn in one look. */
export type AppCardFamily = "stickers" | "puzzle";

/** The pages with a card of their own, each named in the reader's language. */
export type AppCardPage = "landing" | "support" | "privacy";

/** The words a card prints beside its artwork. */
export interface AppCardCopy {
	/** The app's name, one word per line. */
	title: readonly [string, string];
	/** The page's name, or the app's promise on the landing, in the brand's green. */
	subtitle: string;
	/** Two short facts, one per line. */
	lines: readonly [string, string];
}

/**
 * The Stickers cards' artwork: three stickers, the first large and centered above the other
 * two, in the order the card's alt text names them.
 */
export interface StickerArtwork {
	kind: "stickers";
	stickers: readonly [StickerId, StickerId, StickerId];
}

/**
 * The Puzzle cards' artwork: one illustration cut into a four-by-four board with one tile
 * missing. The illustration covers the board, cropped around `focus` (`0–1` on each axis).
 */
export interface PuzzleArtwork {
	kind: "puzzle";
	/** The file under `public/`, a WebP the page serves. */
	path: string;
	focus: readonly [x: number, y: number];
	/** The missing tile's column and row, counted from zero at the top left. */
	missing: readonly [column: number, row: number];
}

/** One card: the file it is written to, relative to `public/`, and what it draws. */
export interface AppCard {
	family: AppCardFamily;
	page: AppCardPage;
	locale: PageLocale;
	/** Where the page's `og:image` points, under the site's `public/` directory. */
	path: string;
	copy: AppCardCopy;
	artwork: StickerArtwork | PuzzleArtwork;
}

/** The sticker count the landing promises, counted from the catalog so the card never lags it. */
const STICKER_COUNT = STICKERS.length;

/** Each Stickers page's three stickers, the same in every language. */
const STICKER_ARTWORK: Record<AppCardPage, StickerArtwork> = {
	landing: { kind: "stickers", stickers: ["smug", "dramatic-crying", "hugging-heart"] },
	support: { kind: "stickers", stickers: ["thinking", "waving-hello", "thumbs-up"] },
	privacy: { kind: "stickers", stickers: ["suspicious", "covering-face", "judging-you"] },
};

/** Each Puzzle page's illustration and missing tile, the same in every language. */
const PUZZLE_ARTWORK: Record<AppCardPage, PuzzleArtwork> = {
	landing: {
		kind: "puzzle",
		path: "apps/malfoid/puzzle/hero/wide-1600.webp",
		focus: [0.5, 0.5],
		missing: [3, 3],
	},
	support: {
		kind: "puzzle",
		path: "apps/malfoid/puzzle/artwork/christmas-hot-cocoa-720.webp",
		focus: [0.5, 0.26],
		missing: [2, 3],
	},
	privacy: {
		kind: "puzzle",
		path: "apps/malfoid/puzzle/artwork/weather-seasons-frosty-window-720.webp",
		focus: [0.5, 0.4],
		missing: [1, 3],
	},
};

/** The words on each Stickers card, by language and page. */
const STICKER_COPY: Record<PageLocale, Record<AppCardPage, AppCardCopy>> = {
	en: {
		landing: {
			title: ["Malfoid", "Stickers"],
			subtitle: "Cute & Sassy Reactions",
			lines: [
				`${STICKER_COUNT} iMessage stickers for iPhone and iPad.`,
				"Free. No ads. No data collection.",
			],
		},
		support: {
			title: ["Malfoid", "Stickers"],
			subtitle: "Support",
			lines: ["Questions, bugs and sticker ideas.", "Write and I'll reply."],
		},
		privacy: {
			title: ["Malfoid", "Stickers"],
			subtitle: "Privacy Policy",
			lines: ["The app collects no data.", "No ads, no accounts, no tracking."],
		},
	},
	"es-AR": {
		landing: {
			title: ["Malfoid", "Stickers"],
			subtitle: "Reacciones tiernas y atrevidas",
			lines: [
				`${STICKER_COUNT} stickers de iMessage para iPhone y iPad.`,
				"Gratis. Sin anuncios. Sin recopilar datos.",
			],
		},
		support: {
			title: ["Malfoid", "Stickers"],
			subtitle: "Soporte",
			lines: ["Dudas, errores e ideas de stickers.", "Escríbeme y te respondo."],
		},
		privacy: {
			title: ["Malfoid", "Stickers"],
			subtitle: "Política de privacidad",
			lines: ["La app no recopila datos.", "Sin anuncios, cuentas ni rastreo."],
		},
	},
};

/** The words on each Puzzle card, by language and page. */
const PUZZLE_COPY: Record<PageLocale, Record<AppCardPage, AppCardCopy>> = {
	en: {
		landing: {
			title: ["Malfoid", "Puzzle"],
			subtitle: "Cozy Sliding Puzzles",
			lines: ["60 illustrations to uncover on iPhone.", "Free. No ads. No tracking."],
		},
		support: {
			title: ["Malfoid", "Puzzle"],
			subtitle: "Support",
			lines: ["How to play, the gallery and saving.", "Write and I'll reply."],
		},
		privacy: {
			title: ["Malfoid", "Puzzle"],
			subtitle: "Privacy Policy",
			lines: ["The game collects no data.", "No ads. No account. No tracking."],
		},
	},
	"es-AR": {
		landing: {
			title: ["Malfoid", "Puzzle"],
			subtitle: "Rompecabezas deslizantes",
			lines: ["60 ilustraciones para descubrir en iPhone.", "Gratis. Sin publicidad. Sin rastreo."],
		},
		support: {
			title: ["Malfoid", "Puzzle"],
			subtitle: "Soporte",
			lines: ["Cómo jugar, la galería y cómo guardar.", "Escribime y te respondo."],
		},
		privacy: {
			title: ["Malfoid", "Puzzle"],
			subtitle: "Política de privacidad",
			lines: ["El juego no recopila datos.", "Sin publicidad, cuentas ni rastreo."],
		},
	},
};

/** Each card's file name in `branding/`, before the language suffix and `.jpg`. */
const CARD_FILES: Record<AppCardPage, string> = {
	landing: "social-card",
	support: "social-card-support",
	privacy: "social-card-privacy",
};

/** Where each family's cards live under `public/`. */
const FAMILY_DIRECTORIES: Record<AppCardFamily, string> = {
	stickers: "apps/malfoid/branding",
	puzzle: "apps/malfoid/puzzle/branding",
};

/** The English card keeps the bare name; another language adds its tag before `.jpg`. */
function cardPath(family: AppCardFamily, page: AppCardPage, locale: PageLocale): string {
	let suffix = locale === "en" ? "" : `.${locale}`;
	return `${FAMILY_DIRECTORIES[family]}/${CARD_FILES[page]}${suffix}.jpg`;
}

/** Every card the apps' pages link, one per family, page and language. */
export const APP_CARDS: ReadonlyArray<AppCard> = (["stickers", "puzzle"] as const).flatMap(
	(family) =>
		(["en", "es-AR"] as const).flatMap((locale) =>
			(["landing", "support", "privacy"] as const).map((page) => ({
				family,
				page,
				locale,
				path: cardPath(family, page, locale),
				copy: (family === "stickers" ? STICKER_COPY : PUZZLE_COPY)[locale][page],
				artwork: family === "stickers" ? STICKER_ARTWORK[page] : PUZZLE_ARTWORK[page],
			})),
		),
);
