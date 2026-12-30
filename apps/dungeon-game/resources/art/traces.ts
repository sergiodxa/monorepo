/**
 * What an adventurer leaves on a floor as they go on: the ring of stones of a fire put out, a note held down by a
 * stone, and a bundle tied to be picked up on the way back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Trace } from "~/app/services/game/guildmates/others/state";

import type { Drawing } from "./item";
import type { Grid, Palette } from "./sprite";

/** The colors they share: outline, stone, ash, burnt wood, paper, ink, cloth and rope. */
const PAINT: Palette = {
	o: "#1a1420",
	s: "#a8a4b4",
	S: "#6c687c",
	a: "#8c8488",
	A: "#585058",
	b: "#6c4430",
	B: "#3c2824",
	w: "#fff4d8",
	W: "#d8c498",
	i: "#6c5c68",
	c: "#5c88b8",
	C: "#38587c",
	k: "#88b4dc",
	y: "#e0b868",
	Y: "#a07838",
};

/** The drawing of each one. */
const GRIDS: Readonly<Record<Trace, Grid>> = {
	fire: [
		"......oooooo......",
		"...ooossoossooo...",
		"..ossoSSooSSosso..",
		".osSSoaaaAaaoSSso.",
		".oSSoaAbBaaaAoSSo.",
		"ossoaaBbbBaabBosso",
		"osSoaAaBbbBbBaoSso",
		"oSSoaaAaBbbBAaoSSo",
		".ooossabBBbBasooo.",
		".osssSoaAaaaosSso.",
		".osSSSooossooSSSo.",
		"..oSSoossssSooSo..",
		"...oo.oSSSSSo.o...",
		".......ooooo......",
	],
	note: [
		"..oooooooooo..",
		".owwwwwwwwwWo.",
		".owiiiwiiwwWo.",
		".owwwwwwwwwWo.",
		".owiiwiiiiwWo.",
		".owwwwoooowWo.",
		".owiiossssoWo.",
		".owwossssSSoo.",
		".owwosSSSSSo..",
		".oWWWoooooo...",
		"..oooo........",
	],
	bundle: [
		"......oo.oo.....",
		".....okcockc....",
		".....oCcoCco....",
		"......oyyyo.....",
		".....ookccoo....",
		"...ookkccccCoo..",
		"..okkccccccccCo.",
		".okkcccyycccccCo",
		".okccccyyccccCCo",
		".occcccYYccccCCo",
		".occccccccccCCCo",
		".oCcccccccCCCCCo",
		"..oCCCCCCCCCCCo.",
		"...ooooooooooo..",
	],
};

/** What somebody left, as it lies on the floor. */
export function traceDrawing(trace: Trace): Drawing {
	return { grid: GRIDS[trace], palette: PAINT };
}
