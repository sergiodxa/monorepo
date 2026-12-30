/**
 * The frame of each voice of the game, so who speaks is known before reading: each one has an outline of
 * its own, which tells them apart without its color. The rows and columns in the middle stretch.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "./sprite";

/** Whoever the game has words from: a god, the glow, a person, the Guild, and the game itself. */
export const VOICES = ["god", "glow", "person", "guild", "game"] as const;

/** One of the voices. */
export type Voice = (typeof VOICES)[number];

/** What stands on one edge of a frame. */
export interface Crest {
	grid: Grid;
	edge: "top" | "bottom";
	/** How far from the left it is in pixels of the game, or null in the middle. */
	from: number | null;
	/** How far past the frame it reaches, in pixels of the game. */
	out: number;
}

/** The drawing of a frame. */
export interface VoiceFrame {
	grid: Grid;
	palette: Palette;
	/** How many pixels of each side are the frame, which keep their size. */
	edge: number;
	crest: Crest | null;
}

/** Gold with a point on each corner and a sun over it. */
const GOD: VoiceFrame = {
	edge: 8,
	palette: { k: "#1a1030", w: "#fff0b0", g: "#e8c870", s: "#a06c34", n: "#141844" },
	grid: [
		"....k.......k....",
		"...kwk.....kwk...",
		"..kwwgk...kgwsk..",
		".kwwgggkkkgggssk.",
		"kwwgggswwwsgggssk",
		".kgggskgggksgssk.",
		"..kgskkkkkkkssk..",
		"...kkknnnnnkkk...",
		"...kwgknnnkgsk...",
		"...kkknnnnnkkk...",
		"..kwgkkkkkkkgsk..",
		".kwggskgggksggsk.",
		"kwwgggsssssgggssk",
		".kwwgggkkkgggssk.",
		"..kwwsk...kgssk..",
		"...ksk.....ksk...",
		"....k.......k....",
	],
	crest: {
		edge: "top",
		from: null,
		out: 3,
		grid: [
			"............k............",
			"....k......kwk......k....",
			"...kwk.....kwk.....kgk...",
			"....kwk...kwwgk...kgk....",
			".....kwkkkkkkkkkkkgk.....",
			".kk...kkkwwwwwgggkk...kk.",
			"kwwkk.kwwwwwwgggggk.kkgsk",
			".kkwwkwwwwwwgggggggkgskk.",
			"...kkkwwwwwgggggggskkk...",
			".....kwwwwggggggsssk.....",
			".....kkkkkkkkkkkkkkk.....",
		],
	},
};

/** A round band of light with two sparks loose. */
const GLOW: VoiceFrame = {
	edge: 8,
	palette: { a: "#e07818", y: "#ffe08a", e: "#6a3c30", w: "#fff8d8", n: "#141844" },
	grid: [
		"..............a..",
		"......aaaaa..awa.",
		"....aayyyyyaa.a..",
		"...ayyeeeeeyya...",
		"..ayyennnnneyya..",
		"..ayennnnnnneya..",
		".ayennnnnnnnneya.",
		".ayennnnnnnnneya.",
		".ayennnnnnnnneya.",
		".ayennnnnnnnneya.",
		".ayennnnnnnnneya.",
		"..ayennnnnnneya..",
		"..ayyennnnneyya..",
		"...ayyeeeeeyya...",
		"..a.aayyyyyaa....",
		".awa..aaaaa......",
		"..a..............",
	],
	crest: null,
};

/** The paper of a word balloon, with its tail, as the ones over whoever goes along. */
const PERSON: VoiceFrame = {
	edge: 8,
	palette: { k: "#1a1624", c: "#fff4dc", d: "#d8bc90", n: "#141844" },
	grid: [
		".................",
		"...kkkkkkkkkkk...",
		"..kccccccccccck..",
		".kccccccccccccck.",
		".kccckkkkkkkccck.",
		".kccknnnnnnnkcdk.",
		".kccknnnnnnnkcdk.",
		".kccknnnnnnnkcdk.",
		".kccknnnnnnnkcdk.",
		".kccknnnnnnnkcdk.",
		".kccknnnnnnnkcdk.",
		".kccknnnnnnnkcdk.",
		".kccckkkkkkkccdk.",
		".kcccccccccccddk.",
		"..kdddddddddddk..",
		"...kkkkkkkkkkk...",
		".................",
	],
	crest: {
		edge: "bottom",
		from: 18,
		out: 5,
		grid: [
			"cccccccccccc",
			"kccccccccccd",
			".kccccccccdk",
			".kccccccdkk.",
			".kcccccdk...",
			".kccccdk....",
			".kccdkk.....",
			"..kkk.......",
		],
	},
};

/** A steel plate with its corners cut inwards, and the shield of the Guild. */
const GUILD: VoiceFrame = {
	edge: 8,
	palette: { k: "#1a1030", l: "#d0dcf0", m: "#7c8cb4", b: "#4c5a88", n: "#141844" },
	grid: [
		".................",
		".....kkkkkkk.....",
		".....klllllk.....",
		".....klmmmmk.....",
		".kkkkklkkkmkkkkk.",
		".kllllmknkmllmbk.",
		".klmkkkknkkkkmbk.",
		".klmknnnnnnnkmbk.",
		".klmknnnnnnnkmbk.",
		".klmknnnnnnnkmbk.",
		".klmkkkknkkkkmbk.",
		".klmmmmknkmmmmbk.",
		".kkkkkmkkkmkkkkk.",
		".....kmmmmbk.....",
		".....kbbbbbk.....",
		".....kkkkkkk.....",
		".................",
	],
	crest: {
		edge: "bottom",
		from: null,
		out: 7,
		grid: [
			"kkkkkkkkkkkkkkk",
			"klllllllmmmmmmk",
			"klkkkkkkkkkkkbk",
			"klkbbbbbbbbbkbk",
			"klkbbbblbbbbkbk",
			"klkblllllllbkbk",
			"klkbblllllbbkbk",
			"klkbbllbllbbkbk",
			".klkblbbblbkbk.",
			".klkbbbbbbbkbk.",
			"..klkbbbbbkbk..",
			"...kmkbbbkbk...",
			"....kmkkkbk....",
			".....kkbkk.....",
			".......k.......",
		],
	},
};

/** A thin square line and nothing else, for the game giving a notice. */
const GAME: VoiceFrame = {
	edge: 2,
	palette: { k: "#0a0818", l: "#8c9ce0", n: "#141844" },
	grid: ["kkkkk", "klllk", "klnlk", "klllk", "kkkkk"],
	crest: null,
};

/** The frame of each voice. */
export const VOICE_FRAMES: Readonly<Record<Voice, VoiceFrame>> = {
	god: GOD,
	glow: GLOW,
	person: PERSON,
	guild: GUILD,
	game: GAME,
};
