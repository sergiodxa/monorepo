/**
 * Draws the Malfoid app pages' social cards: the app's name in the serif over the page's
 * line, a short rule and two facts on the left, and the artwork on a rounded panel on the
 * right, either three stickers or an illustration cut into a sliding-puzzle board.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Font } from "@sdxc/font";
import type { Image, ImageError } from "@sdxc/image";
import type { Raster } from "@sdxc/raster";
import type { Result } from "@sdxc/result";

import { Canvas, color, imagePattern, Path } from "@sdxc/raster";

import type {
	AppCard,
	AppCardFamily,
	PuzzleArtwork,
	StickerArtwork,
} from "~/resources/content/malfoid/social-cards";

import { SOCIAL_CARD_SIZE } from "~/app/services/social-card";

export namespace AppSocialCard {
	/** The faces a card is set in: the name and page line in the serif, the facts in the sans. */
	export interface Fonts {
		serifSemibold: Font;
		serif: Font;
		sans: Font;
	}

	/** One family's colors, sampled from the app's own pages. */
	export interface Palette {
		background: Raster.Color;
		panel: Raster.Color;
		title: Raster.Color;
		subtitle: Raster.Color;
		rule: Raster.Color;
		body: Raster.Color;
	}
}

/** Stickers sit on warm parchment over cool silver; Puzzle on cream with a gold rule. */
const PALETTES: Record<AppCardFamily, AppSocialCard.Palette> = {
	stickers: {
		background: color("#eceeed"),
		panel: color("#f1dfce"),
		title: color("#252529"),
		subtitle: color("#154b3d"),
		rule: color("#efb5b6"),
		body: color("#606167"),
	},
	puzzle: {
		background: color("#f7f4eb"),
		panel: color("#0c100f"),
		title: color("#1b211f"),
		subtitle: color("#1d4a36"),
		rule: color("#b08e44"),
		body: color("#4f504a"),
	},
};

/** The left margin every line of text starts on. */
const MARGIN = 72;

/** The artwork's panel on the right, the same box on every card. */
const PANEL = { x: 600, y: 40, width: 560, height: 550, radius: 48 };

/** The Puzzle board's tiles per side and the gap between them, in the background's color. */
const BOARD = { tiles: 4, gutter: 4 };

/**
 * Draws one card at the social card size. `artwork` holds the decoded files the card's
 * artwork names, in order: one illustration for Puzzle, three stickers for Stickers.
 */
export async function drawAppSocialCard(
	card: AppCard,
	artwork: ReadonlyArray<Image>,
	fonts: AppSocialCard.Fonts,
): Promise<Result<Image, ImageError>> {
	let palette = PALETTES[card.family];
	let canvas = new Canvas(SOCIAL_CARD_SIZE.width, SOCIAL_CARD_SIZE.height);
	canvas.fillRect(0, 0, canvas.width, canvas.height, palette.background);
	drawCopy(canvas, card, fonts, palette);
	if (card.artwork.kind === "stickers") {
		drawStickers(canvas, card.artwork, artwork, palette);
	} else {
		drawBoard(canvas, card.artwork, artwork, palette);
	}
	return await canvas.render();
}

/**
 * The left column: the name on two lines, the page's line shrinking to fit the column, the
 * rule, and the two facts. Every baseline is fixed, so the cards of one app line up.
 */
function drawCopy(
	canvas: Canvas,
	card: AppCard,
	fonts: AppSocialCard.Fonts,
	palette: AppSocialCard.Palette,
): void {
	let column = PANEL.x - MARGIN - 40;
	card.copy.title.forEach((line, index) => {
		canvas.text(line, {
			font: fonts.serifSemibold,
			size: 92,
			tracking: -1.5,
			x: MARGIN,
			y: 229 + index * 90,
			paint: palette.title,
		});
	});
	canvas.text(card.copy.subtitle, {
		font: fonts.serif,
		size: 36,
		minSize: 28,
		maxWidth: column,
		maxLines: 1,
		x: MARGIN,
		y: 391,
		paint: palette.subtitle,
	});
	canvas.fillPath(Path.roundedRect(MARGIN, 420, 60, 6, 3), palette.rule);
	card.copy.lines.forEach((line, index) => {
		canvas.text(line, {
			font: fonts.sans,
			size: 24,
			minSize: 20,
			maxWidth: column,
			maxLines: 1,
			x: MARGIN,
			y: 478 + index * 42,
			paint: palette.body,
		});
	});
}

/**
 * The Stickers panel: the first sticker large and centered at the top, the other two
 * smaller side by side under it, overlapping it a little as the stickers do in the app.
 */
function drawStickers(
	canvas: Canvas,
	artwork: StickerArtwork,
	stickers: ReadonlyArray<Image>,
	palette: AppSocialCard.Palette,
): void {
	canvas.fillPath(
		Path.roundedRect(PANEL.x, PANEL.y, PANEL.width, PANEL.height, PANEL.radius),
		palette.panel,
	);
	let slots = [
		{ x: PANEL.x + 280, y: PANEL.y + 170, size: 360 },
		{ x: PANEL.x + 145, y: PANEL.y + 418, size: 258 },
		{ x: PANEL.x + 415, y: PANEL.y + 418, size: 258 },
	];
	artwork.stickers.forEach((_, index) => {
		let sticker = stickers[index];
		let slot = slots[index];
		if (!sticker || !slot) return;
		let scale = slot.size / Math.max(sticker.width, sticker.height);
		let left = slot.x - (sticker.width * scale) / 2;
		let top = slot.y - (sticker.height * scale) / 2;
		canvas.fillRect(
			left,
			top,
			sticker.width * scale,
			sticker.height * scale,
			imagePattern({ image: sticker, transform: [scale, 0, 0, scale, left, top] }),
		);
	});
}

/**
 * The Puzzle panel: the illustration covering the board, cropped around its focus, cut by
 * gutters into a grid with one tile left dark, and the corners rounded last so the gutters
 * and the missing tile round with the board.
 */
function drawBoard(
	canvas: Canvas,
	artwork: PuzzleArtwork,
	images: ReadonlyArray<Image>,
	palette: AppSocialCard.Palette,
): void {
	let image = images[0];
	if (!image) return;
	let scale = Math.max(PANEL.width / image.width, PANEL.height / image.height);
	let left = PANEL.x - (image.width * scale - PANEL.width) * artwork.focus[0];
	let top = PANEL.y - (image.height * scale - PANEL.height) * artwork.focus[1];
	canvas.fillRect(
		PANEL.x,
		PANEL.y,
		PANEL.width,
		PANEL.height,
		imagePattern({ image, transform: [scale, 0, 0, scale, left, top] }),
	);

	let tileWidth = PANEL.width / BOARD.tiles;
	let tileHeight = PANEL.height / BOARD.tiles;
	let [column, row] = artwork.missing;
	canvas.fillRect(
		PANEL.x + column * tileWidth,
		PANEL.y + row * tileHeight,
		tileWidth,
		tileHeight,
		palette.panel,
	);
	for (let index = 1; index < BOARD.tiles; index++) {
		canvas.fillRect(
			PANEL.x + index * tileWidth - BOARD.gutter / 2,
			PANEL.y,
			BOARD.gutter,
			PANEL.height,
			palette.background,
		);
		canvas.fillRect(
			PANEL.x,
			PANEL.y + index * tileHeight - BOARD.gutter / 2,
			PANEL.width,
			BOARD.gutter,
			palette.background,
		);
	}

	canvas.fillPath(panelCorners(), palette.background, { rule: "evenodd" });
}

/**
 * The four slivers between the panel's square box and its rounded outline: the box and the
 * outline as two contours of one path, filled even-odd.
 */
function panelCorners(): Path {
	let { x, y, width, height, radius: r } = PANEL;
	let box = `M${x} ${y}h${width}v${height}h${-width}Z`;
	let rounded =
		`M${x + r} ${y}h${width - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${height - 2 * r}` +
		`a${r} ${r} 0 0 1 ${-r} ${r}h${-(width - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}` +
		`v${-(height - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
	return Path.fromSVG(box + rounded);
}
