/**
 * What foes have beside them while nobody bothers them: their food, a little fire, and the signs over the head of one that
 * sleeps, rests or talks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "./sprite";

/** The colors of all of it, with the near-black line of every drawing. */
export const PASTIME_COLORS: Palette = {
	o: "#1a1420",
	m: "#c8683c",
	M: "#8c3c2c",
	h: "#f0a468",
	b: "#f4ecd8",
	B: "#b8a88c",
	g: "#6cb04c",
	G: "#3c7038",
	r: "#f47c2c",
	R: "#b83c28",
	f: "#ffc444",
	w: "#fff2b0",
	l: "#7c5030",
	L: "#54321f",
	s: "#e8f0ff",
	S: "#8ca4d8",
	a: "#ffb848",
};

/** A roast on its bone, for whoever eats meat. */
export const ROAST: Grid = [
	"......oooooo....",
	"....oohhhmmmoo..",
	"...ohhhmmmmmmMo.",
	"oo.ohhmmmmmmmMo.",
	"obooohmmmmmmMMo.",
	"obbbbommmmmMMo..",
	"oboooooMMMMoo...",
	"oo.....oooo.....",
];

/** Leaves and a root, for whoever does not. */
export const GREENS: Grid = [
	".....oo..ooo....",
	"....oggoogggo...",
	"..ooogGgggGgoo..",
	".oggggGGgGggggo.",
	"oggGGGgGGGGGggo.",
	".ooohhhmmmhhoo..",
	"...oommmmmoo....",
	".....ooooo......",
];

/** Three moments of a fire small enough to put out with a foot. */
export const FIRES: ReadonlyArray<Grid> = [
	[
		".......o........",
		"......oro.......",
		"......orro......",
		".....orfro......",
		"....oRrffro.....",
		"....orffwro.....",
		"....orfwwfro....",
		"...oRrfwwfro....",
		"...oRrfwfrRo....",
		".oooRRrfrRRooo..",
		"ollLooRRRoolllo.",
		"oLLllllLLllLLLo.",
		".oooLLLllLLooo..",
		"....oooooo......",
	],
	[
		"................",
		".......oo.......",
		".....oorro......",
		"....oRorro......",
		"....orrffo......",
		"....orfffro.....",
		"...oRrfwfro.....",
		"...orffwwfro....",
		"...oRrfwwfRo....",
		".oooRRrffRRooo..",
		"ollLooRRRoolllo.",
		"oLLllllLLllLLLo.",
		".oooLLLllLLooo..",
		"....oooooo......",
	],
	[
		"........o.......",
		".......oro......",
		".....o.orro.....",
		"....orooffro....",
		"....orrffro.....",
		"....orfwfro.....",
		"....orfwffro....",
		"...oRffwwfRo....",
		"...oRrfwwfRo....",
		".oooRRrffRRooo..",
		"ollLooRRRoolllo.",
		"oLLllllLLllLLLo.",
		".oooLLLllLLooo..",
		"....oooooo......",
	],
];

/** The letters of somebody asleep, small and large. */
export const LETTERS: ReadonlyArray<Grid> = [
	["oooooo", "osssso", "ooosSo", "oosSoo", "osssso", "oooooo"],
	["oooooooo", "osssssso", "oooooSso", "..ooSso.", ".ooSsoo.", "ooSsoooo", "osssssso", "oooooooo"],
];

/** The light of a machine at rest. */
export const REST_LIGHT: Grid = [".oo.", "oaao", "oaao", ".oo."];

/** What is said without words that anybody else would understand, one point more each time. */
export const TALK: ReadonlyArray<Grid> = [
	"ossoooosssssssssssso",
	"ossoooosoooossssssso",
	"ossoooosoooosoooosso",
].map((points) => [
	".oooooooooooooooooo.",
	"osssssssssssssssssso",
	"osssssssssssssssssso",
	points,
	points,
	points,
	points,
	"osssssssssssssssssso",
	"osssssssssssssssssso",
	".ooooossssooooooooo.",
	".....ossso..........",
	".....osso...........",
	"......oo............",
]);
