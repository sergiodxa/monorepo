/**
 * The small drawings of the map: what a room has, and the two kinds of room its legend explains. Each
 * one is as readable on a room of the map as beside its name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Mark } from "~/app/services/play/floor-map";
import type { Drawing } from "~/resources/art/item";
import type { Grid, Palette } from "~/resources/art/sprite";

import { PixelIcon } from "./pixel-icon";

/** The colors of a room by what the player knows of it: its floor, its lit edge and its dark one. */
export const ROOM_PAINT = {
	here: { fill: "#e0a83c", lit: "#ffe48a", shade: "#a06c34" },
	visited: { fill: "#5a62a8", lit: "#8d98dc", shade: "#363e7c" },
	seen: { fill: "#1f2450", lit: "#363e7c", shade: "#141844" },
} as const;

/** The color of a way between two rooms. */
export const WAY_PAINT = "#5a62a8";

const PAINT: Palette = {
	o: "#0a0818",
	w: "#f0ecff",
	s: "#b8b4d8",
	d: "#6c688c",
	y: "#fff0a0",
	f: "#ff9838",
	r: "#c84828",
	b: "#a87040",
	k: "#6c4424",
	g: "#a0f070",
	v: "#e04858",
	p: "#ffb0a0",
	u: "#8c2440",
	c: "#8cf0d0",
	t: "#3c9c90",
};

/** The drawing of each thing marked, as wide as it is tall so any of them takes the same place. */
const GRIDS: Readonly<Record<Mark, Grid>> = {
	guardian: [
		"o.o.o.o..",
		"ovovovoo.",
		"ovvvvvvo.",
		"opvvvpvuo",
		"ooovooouo",
		"ovvvvvuuo",
		"ouvouvuo.",
		".oo.ooo..",
	],
	request: [
		".ooooooo.",
		"oyyyyyyyo",
		"oyyoooyyo",
		"oyyoooyyo",
		"oyyyyyyyo",
		"oyyoooyyo",
		".oooyooo.",
		"...ooo...",
	],
	"stairs-down": [
		"ooo......",
		"owooo....",
		"osowoo...",
		"odosowoo.",
		"odososowo",
		"ododososo",
		"odododoso",
		"ooooooooo",
	],
	"stairs-up": [
		"......ooo",
		"....ooowo",
		"..ooowoso",
		".oowosodo",
		"owosododo",
		"ososododo",
		"osodododo",
		"ooooooooo",
	],
	campfire: [
		"....o....",
		"...ofo...",
		"..offo...",
		"..ofyfo..",
		".ofyyyfo.",
		".orfyfro.",
		"okkrrrkko",
		".ooooooo.",
	],
	bag: [
		"..ooooo..",
		"...obo...",
		"..oyyyo..",
		".obbbbko.",
		"obwbbbbko",
		"obbbbbkko",
		"okbbbkkko",
		".ooooooo.",
	],
	sanctuary: [
		"..ooooo..",
		".occccco.",
		"occtttcco",
		"octowotco",
		"octowotco",
		"occtttcco",
		".occccco.",
		"..ooooo..",
	],
	chest: [
		".ooooooo.",
		"obbbbbbbo",
		"okkkkkkko",
		"ooooyoooo",
		"obbbybbbo",
		"obbbbbbbo",
		"okkkkkkko",
		"ooooooooo",
	],
	passage: [
		"..ooooo..",
		".ossssso.",
		"osoooooso",
		"osoggooso",
		"osogggoso",
		"osoggooso",
		"osoooooso",
		"ooooooooo",
	],
};

/** The drawing of something marked. */
export function markOf(mark: Mark): Drawing {
	return { grid: GRIDS[mark], palette: PAINT };
}

/** A room of the legend, with the light on its upper edge as on the map. */
const ROOM: Grid = [
	"oooooooooooo",
	"ollllllllllo",
	"offfffffffdo",
	"offfffffffdo",
	"offfffffffdo",
	"offfffffffdo",
	"oddddddddddo",
	"oooooooooooo",
];

namespace RoomIcon {
	export interface Props {
		state: keyof typeof ROOM_PAINT;
	}
}

/** A room as the map shows it, for the legend. */
export function RoomIcon(handle: Handle<RoomIcon.Props>) {
	return () => {
		let { fill, lit, shade } = ROOM_PAINT[handle.props.state];
		return <PixelIcon grid={ROOM} palette={{ o: "#0a0818", l: lit, f: fill, d: shade }} />;
	};
}
