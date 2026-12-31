/**
 * A room of the map, for its legend, in the colors that tell what the player knows of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The colors of a room by what the player knows of it: its floor, its lit edge and its dark one. */
export const ROOM_PAINT = {
	here: { fill: "#e0a83c", lit: "#ffe48a", shade: "#a06c34" },
	visited: { fill: "#5a62a8", lit: "#8d98dc", shade: "#363e7c" },
	seen: { fill: "#1f2450", lit: "#363e7c", shade: "#141844" },
} as const;

/** A room already visited, with the light on its upper edge as on the map. */
const ROOM = Bitmap.parse(
	[
		"oooooooooooo",
		"ollllllllllo",
		"offfffffffdo",
		"offfffffffdo",
		"offfffffffdo",
		"offfffffffdo",
		"oddddddddddo",
		"oooooooooooo",
	],
	{
		palettes: {
			default: { edge: "#0a0818", ...ROOM_PAINT.visited },
			here: ROOM_PAINT.here,
			seen: ROOM_PAINT.seen,
		},
		keys: { o: "edge", l: "lit", f: "fill", d: "shade" },
	},
);

/** The room by what the player knows of it. */
export const ROOMS = {
	here: ROOM.recolor("here"),
	visited: ROOM,
	seen: ROOM.recolor("seen"),
} as const satisfies Record<keyof typeof ROOM_PAINT, Bitmap<any, any>>;
