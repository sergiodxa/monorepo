/**
 * Where a card beside a tile on the map sits: past the tile's lower right corner, or flipped to
 * its left or above it, so the card stays clear of the tool rail and the status bar, whose
 * controls would otherwise lie over the card's buttons.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "~/app/services/simulation/geometry";

import type { Viewport } from "./camera";

/**
 * A card's position in CSS pixels from the map's left edge and from its top, or from its
 * bottom when it sits above the tile, so a card taller than expected grows away from the tile.
 */
export interface CardPlace {
	left: number;
	top?: number;
	bottom?: number;
}

/** The card's width in CSS pixels, matching its 16rem at the HUD's 16px root. */
export const CARD_WIDTH = 256;

/** CSS pixels along the map's foot that the status bar covers, with the gap above it. */
export const STATUS_BAR_ROOM = 112;

/** CSS pixels along the map's right side that the tool rail covers, with the gap beside it. */
export const RAIL_ROOM = 240;

/** CSS pixels between a card and the tile, and between a card and the map's edges. */
const GAP = 12;

/**
 * Where a card `height` pixels tall goes for a tile drawn at `at`, `tile` pixels wide: below
 * the tile when it fits above the status bar, otherwise above the tile, anchored by its bottom.
 */
export function cardPlace(at: Point, tile: number, viewport: Viewport, height: number): CardPlace {
	let left = at.x + tile + GAP;
	if (left + CARD_WIDTH > viewport.width - RAIL_ROOM) left = Math.max(GAP, at.x - GAP - CARD_WIDTH);
	let top = at.y + tile + GAP;
	if (top + height <= viewport.height - STATUS_BAR_ROOM) return { left, top };
	return { left, bottom: Math.max(STATUS_BAR_ROOM, viewport.height - (at.y - GAP)) };
}

/** A card's inline position from `place`, giving only the edge it is anchored to. */
export function cardStyle(place: CardPlace): Record<string, string> {
	return {
		left: `${place.left}px`,
		...(place.top === undefined ? {} : { top: `${place.top}px` }),
		...(place.bottom === undefined ? {} : { bottom: `${place.bottom}px` }),
	};
}
