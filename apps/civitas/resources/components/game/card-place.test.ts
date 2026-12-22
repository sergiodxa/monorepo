/**
 * Where a card beside a map tile sits: below and right of the tile when there is room, flipped
 * left near the right edge, and above the tile whenever below would run under the status bar.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { CARD_WIDTH, cardPlace, cardStyle, RAIL_ROOM, STATUS_BAR_ROOM } from "./card-place";

const VIEWPORT = { width: 1280, height: 900 };

test("sits past the tile's lower right corner when it fits above the status bar", () => {
	expect(cardPlace({ x: 100, y: 100 }, 20, VIEWPORT, 440)).toEqual({ left: 132, top: 132 });
});

test("flips to the tile's left before it would run under the tool rail", () => {
	let place = cardPlace({ x: 900, y: 100 }, 20, VIEWPORT, 440);
	expect(place.left).toBe(900 - 12 - CARD_WIDTH);
	expect(cardPlace({ x: 700, y: 100 }, 20, VIEWPORT, 440).left + CARD_WIDTH).toBeLessThanOrEqual(
		VIEWPORT.width - RAIL_ROOM,
	);
});

test("goes above a low tile, anchored by its bottom, so it never lies under the status bar", () => {
	let place = cardPlace({ x: 300, y: 600 }, 4, VIEWPORT, 440);
	expect(place).toEqual({ left: 316, bottom: 900 - 588 });
	expect(cardStyle(place)).toEqual({ left: "316px", bottom: "312px" });

	let lowest = cardPlace({ x: 300, y: 880 }, 4, VIEWPORT, 220);
	expect(lowest.bottom).toBe(STATUS_BAR_ROOM);
});
