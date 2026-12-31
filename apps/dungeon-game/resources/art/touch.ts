/**
 * The controls of a touch screen: round buttons with a drawing of what they do, and the stick that
 * moves the character. Their faces let the game show through, between a dark edge and a light rim
 * that keep them readable over grass, stone and the dark.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MountId } from "~/app/services/game/mounts/kinds";
import type { BeltItem } from "~/app/services/game/types";

import type { Drawing } from "./item";
import type { Grid, Palette } from "./sprite";

import { ICONS } from "./gear";
import { mountFace } from "./mounts/index";

/** How wide each button is, in pixels of its drawing. */
export const TOUCH_SIZES = { small: 24, medium: 30, large: 38 } as const;

/** The size of a button: large for the attack, medium for the rest of a fight, small for pausing. */
export type TouchSize = keyof typeof TOUCH_SIZES;

/** What a button is doing. */
export type TouchState = "rest" | "pressed" | "off";

/** How wide the stick's ring and its knob are, in pixels of their drawings. */
export const STICK_SIZES = { ring: 60, knob: 28 } as const;

/** The outline of what is drawn inside of a button. */
const EDGE = "#0a0818";

/** The colors of what is drawn inside, shared by every plain icon. */
const INK: Palette = {
	o: EDGE,
	w: "#ffffff",
	l: "#c8c4e4",
	m: "#8d88b8",
	y: "#ffdf6a",
	a: "#e09838",
	s: "#f8c898",
	S: "#d08858",
	h: "#b0582c",
	d: "#4a3a5c",
};

/** The colors of a button in each state: its edge, its rim from light to dark, and its face. */
const FACES: Readonly<Record<TouchState, Palette>> = {
	rest: { o: "#0a0818cc", l: "#e4e0ffd9", r: "#9a96c8d9", R: "#5c5888d9", k: "#1e2044a6" },
	pressed: { o: "#0a0818e6", l: "#a8842ee6", r: "#ffdf6ae6", R: "#fff6c8e6", k: "#6a5aa8d9" },
	off: { o: "#0a081880", l: "#a8a4cc8c", r: "#8480a88c", R: "#5c58808c", k: "#1a1a2e73" },
};

/** The light that goes around the attack as it charges, and once it is ready. */
const CHARGE = { filling: "#ffc848", ready: "#fffbe0", track: "#0a0818b3" } as const;

/** In how many steps the light of a charge goes around, so it is drawn again only when it moves. */
export const CHARGE_STEPS = 16;

/** Which pixels of a square are inside of the circle that fills it, less a border. */
function isInside(size: number, x: number, y: number, border: number): boolean {
	let middle = (size - 1) / 2;
	return Math.hypot(x - middle, y - middle) <= size / 2 - border;
}

/** Draws a square a pixel at a time. */
function plot(size: number, keyAt: (x: number, y: number) => string): string[] {
	return Array.from({ length: size }, (_, y) =>
		Array.from({ length: size }, (_, x) => keyAt(x, y)).join(""),
	);
}

/** The part of the rim a pixel is on: lit from the upper left, as everything in the game. */
function rimAt(size: number, x: number, y: number): string {
	let height = (x + y) / (size - 1);
	if (height < 0.7) return "l";
	return height < 1.3 ? "r" : "R";
}

/** How far around a circle a pixel is, from 0 at the top up to 1, clockwise. */
function turnAt(size: number, x: number, y: number): number {
	let middle = (size - 1) / 2;
	return (Math.atan2(x - middle, middle - y) / (Math.PI * 2) + 1) % 1;
}

/** A button with nothing on it. A charge, from 0 to 1, replaces its rim with a ring that fills. */
function face(size: number, charge: number | null): string[] {
	let filled = charge === null ? 0 : Math.floor(charge * CHARGE_STEPS) / CHARGE_STEPS;
	return plot(size, (x, y) => {
		if (!isInside(size, x, y, 0)) return ".";
		if (!isInside(size, x, y, 1)) return "o";
		if (charge === null) return isInside(size, x, y, 2) ? "k" : rimAt(size, x, y);
		if (isInside(size, x, y, 4)) return "k";
		if (filled === 1) return "C";
		return turnAt(size, x, y) < filled ? "c" : "t";
	});
}

/** A drawing over another one, from a corner. */
interface Layer {
	drawing: Drawing;
	x: number;
	y: number;
}

/** Puts drawings over one another as a single one, each with its own colors. */
function compose(base: Drawing, layers: ReadonlyArray<Layer>): Drawing {
	let keys = new Map<string, string>();
	let palette: Record<string, string> = {};
	let keyOf = (color: string) => {
		let key = keys.get(color) ?? String.fromCodePoint(0x100 + keys.size);
		keys.set(color, key);
		palette[key] = color;
		return key;
	};
	let grid = base.grid.map((row, y) =>
		Array.from(row, (under, x) => {
			let color = base.palette[under];
			for (let { drawing, x: left, y: top } of layers) {
				color = drawing.palette[drawing.grid[y - top]?.[x - left] ?? "."] ?? color;
			}
			return color === undefined ? "." : keyOf(color);
		}).join(""),
	);
	return { grid, palette };
}

/** The same drawing without color and half gone, for what cannot be done now. */
function fade({ grid, palette }: Drawing): Drawing {
	let colors = Object.entries(palette).map(([key, color]) => {
		let [red, green, blue] = [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16));
		let gray = Math.round(red! * 0.3 + green! * 0.59 + blue! * 0.11)
			.toString(16)
			.padStart(2, "0");
		return [key, `#${gray.repeat(3)}8c`];
	});
	return { grid, palette: Object.fromEntries(colors) as Palette };
}

/** Makes the blade of a sword's icon longer, by repeating a row where it goes straight. */
function lengthen({ grid, palette }: Drawing, by: number): Drawing {
	let straight = 5;
	let width = grid[0]!.length + by;
	let row = grid[straight]!;
	let blade = Array.from({ length: by }, (_, index) =>
		`${".".repeat(by - 1 - index)}${row}`.padEnd(width, ".").slice(0, width),
	);
	return {
		palette,
		grid: [
			...grid.slice(0, straight + 1).map((line) => ".".repeat(by) + line),
			...blade,
			...grid.slice(straight + 1).map((line) => line.padEnd(width, ".")),
		],
	};
}

/** Someone curled up in the middle of a turn. */
const ROLL: Grid = [
	"................",
	".....oooooo.....",
	"...oowwwwwwoo...",
	"..owwwwwwwwwwo..",
	".owwwoooooowwwo.",
	".owwoohhhhoowwo.",
	"owwoohhhhhhoooo.",
	"owwohhhhsssho...",
	"owwohhhssossoo..",
	"owwohhssssssowo.",
	"owwoohssssoowwwo",
	".owwoooooowwwwwo",
	".owwwooooooowwo.",
	"..owwwwwwwwwwo..",
	"...oowwwwwwoo...",
	".....oooooo.....",
];

/** A balloon with words in it. */
const TALK: Grid = [
	"................",
	"...oooooooooo...",
	"..owwwwwwwwwwo..",
	".owwwwwwwwwwwwo.",
	".owwwwwwwwwwwwo.",
	".owwddwddwddwwo.",
	".owwddwddwddwwo.",
	".owwwwwwwwwwwlo.",
	".owwwwwwwwwwllo.",
	"..owwwwwwwlllo..",
	"...ooowwlooooo..",
	".....owwlo......",
	".....owlo.......",
	"....owlo........",
	"....ooo.........",
	"................",
];

/** An open door, and the way in. */
const ENTER: Grid = [
	"......oooooooo..",
	".....oaaaaaaaao.",
	"....oayyyyyyyyao",
	"....oayddddddyao",
	"....oayddddddyao",
	"..oooayddddddyao",
	"..owooaddddddyao",
	"oooowooadddddyao",
	"owwwwwwooddddyao",
	"owwwwwwwoddddyao",
	"owwwwwwooddddyao",
	"oooowooadddddyao",
	"..owooaddddddyao",
	"..oooayddddddyao",
	"....oayddddddyao",
	"....oooooooooooo",
];

/** An open hand, about to take something. */
const TAKE: Grid = [
	".......oo.......",
	"....ooossooo....",
	"...ossossosso...",
	"...ossossosso...",
	"...ossossossooo.",
	"...ossossossosso",
	"...ossossossosso",
	"ooosssssssssosso",
	"ossossssssssssso",
	"osssossssssssSo.",
	".osssssssssssSo.",
	"..osssssssssSSo.",
	"...osssssssSSo..",
	"....oSSSSSSSo...",
	"....oaaaaaaao...",
	"....ooooooooo...",
];

/** The moon, and the letters of someone asleep. */
const SLEEP: Grid = [
	"....oooo........",
	"..ooyyyo........",
	".oyyyyo.oooooooo",
	".oyyyo..owwwwwwo",
	"oyyyyo..ooooowwo",
	"oyyyyo...ooowwo.",
	"oyyyyo..ooowwo..",
	"oyyyyyo.owwwoooo",
	"oyyyyyyoowwwwwwo",
	"oyyyyyyyoooooooo",
	".oyyyyyyyyyyyao.",
	".oayyyyyyyyyyao.",
	"..oayyyyyyyyao..",
	"...ooaaaaaaoo...",
	".....oooooo.....",
	"................",
];

/** Two hands together, with a light over them. */
const PRAY: Grid = [
	".......yy.......",
	"..yy...yy...yy..",
	"...yy......yy...",
	".......oo.......",
	"......osso......",
	".....ossSso.....",
	".....ossSso.....",
	"yyy..ossSso..yyy",
	"....osssSsso....",
	"....osssSsso....",
	"...ossssSssso...",
	"...ossssSssSo...",
	"..olsssoosSSlo..",
	".ollloo..oolllo.",
	".ollo......ollo.",
	"..oo........oo..",
];

/** Steps up to the right, with an arrow. */
const UP: Grid = [
	"...oo...........",
	"..owwo......oooo",
	".owwwwo.....ollo",
	"owwwwwwo....ommo",
	"ooowwooo....ommo",
	"..owwo...oooommo",
	"..owwo...olllmmo",
	"..owwo...ommmmmo",
	"..oooo...ommmmmo",
	"......oooommmmmo",
	"......olllmmmmmo",
	"......ommmmmmmmo",
	"...ooooommmmmmmo",
	"...ollllmmmmmmmo",
	"...ommmmmmmmmmmo",
	"...ooooooooooooo",
];

/** Steps down to the right, with an arrow. */
const DOWN: Grid = [
	"........oooo....",
	"oooo....owwo....",
	"ollo....owwo....",
	"ommo....owwo....",
	"ommo..ooowwooo..",
	"ommoooowwwwwwo..",
	"ommllloowwwwo...",
	"ommmmmooowwo....",
	"ommmmmo..oo.....",
	"ommmmmoooo......",
	"ommmmmlllo......",
	"ommmmmmmmo......",
	"ommmmmmmmoooo...",
	"ommmmmmmmlllo...",
	"ommmmmmmmmmmo...",
	"ooooooooooooo...",
];

/** One thing in the place of another. */
const SWAP: Grid = [
	"................",
	".........oo.....",
	".........owoo...",
	".oooooooowwwoo..",
	".owwwwwwwwwwwwo.",
	".owwwwwwwwwwwwo.",
	".oooooooowwwoo..",
	".........owoo...",
	"...ooyo..oo.....",
	"..ooyyyooooooooo",
	".oyyyyyyyyyyyyyo",
	".oyyyyyyyyyyyyyo",
	"..ooyyyooooooooo",
	"...ooyo.........",
	".....oo.........",
	"................",
];

/** An arrow down to the floor, over the face of an animal. */
const ALIGHT: Grid = [
	"..oooo..",
	"..owwo..",
	"..owwo..",
	"ooowwooo",
	"owwwwwwo",
	".owwwwo.",
	"..owwo..",
	"...oo...",
];

/** Two bars. */
const PAUSE: Grid = [
	"................",
	"................",
	"...ooooo.ooooo..",
	"...owwlo.owwlo..",
	"...owwlo.owwlo..",
	"...owwlo.owwlo..",
	"...owwlo.owwlo..",
	"...owwlo.owwlo..",
	"...owwlo.owwlo..",
	"...owwlo.owwlo..",
	"...owwlo.owwlo..",
	"...owwlo.owwlo..",
	"...owwlo.owwlo..",
	"...ooooo.ooooo..",
	"................",
	"................",
];

/** The stick inside of its ring. */
const WALK: Grid = [
	".....oooooo.....",
	"...oollllmmoo...",
	"..ollooooooomo..",
	".olooddddddoomo.",
	".olodoooooodomo.",
	"olodoowwwwoodomo",
	"olodowwwwwlodomo",
	"olodowwwwwlodomo",
	"olodowwwwwlodomo",
	"omodowwwwllodomo",
	"omodoolllloodomo",
	".omodoooooodomo.",
	".omooddddddoomo.",
	"..ommoooooommo..",
	"...oommmmmmoo...",
	".....oooooo.....",
];

/** The stick pushed past its ring. */
const RUN: Grid = [
	"................",
	"....ooooo.......",
	"..ooyyyyyoo.....",
	".oyyoooooyyo....",
	".oyoddddddoooo..",
	"oyoddddddowwwwo.",
	"oyodddddowwwwwwo",
	"oyodddddowwwwwlo",
	"oyodddddowwwwwlo",
	"oaodddddowwwwllo",
	"oaoddddddowwllo.",
	".oaoddddddoooo..",
	".oaaoooooaao....",
	"..ooaaaaaoo.....",
	"....ooooo.......",
	"................",
];

/** The face of an animal with an arrow to the floor, for getting off it. */
function alightFrom(kind: MountId): Drawing {
	return compose(mountFace(kind), [{ drawing: { grid: ALIGHT, palette: INK }, x: 8, y: 7 }]);
}

/**
 * What each control does. The sword and the shield stand for attacking and blocking in general, for
 * a list or a hint; a button shows what the hand of the character holds, with `heldIcon`.
 */
export const TOUCH_ICONS = {
	attack: ICONS["sword-steel"],
	block: ICONS["shield-steel"],
	walk: { grid: WALK, palette: INK },
	run: { grid: RUN, palette: INK },
	dodge: { grid: ROLL, palette: INK },
	talk: { grid: TALK, palette: INK },
	open: { grid: ENTER, palette: INK },
	use: { grid: TAKE, palette: INK },
	sleep: { grid: SLEEP, palette: INK },
	pray: { grid: PRAY, palette: INK },
	up: { grid: UP, palette: INK },
	down: { grid: DOWN, palette: INK },
	swap: { grid: SWAP, palette: INK },
	"mount-capybara": mountFace("capybara"),
	"mount-hare": mountFace("hare"),
	"mount-armadillo": mountFace("armadillo"),
	"mount-lizard": mountFace("lizard"),
	"mount-otter": mountFace("otter"),
	"mount-llama": mountFace("llama"),
	"mount-skunk": mountFace("skunk"),
	"mount-fox": mountFace("fox"),
	"mount-beetle": mountFace("beetle"),
	"mount-boar": mountFace("boar"),
	"mount-porcupine": mountFace("porcupine"),
	"alight-capybara": alightFrom("capybara"),
	"alight-hare": alightFrom("hare"),
	"alight-armadillo": alightFrom("armadillo"),
	"alight-lizard": alightFrom("lizard"),
	"alight-otter": alightFrom("otter"),
	"alight-llama": alightFrom("llama"),
	"alight-skunk": alightFrom("skunk"),
	"alight-fox": alightFrom("fox"),
	"alight-beetle": alightFrom("beetle"),
	"alight-boar": alightFrom("boar"),
	"alight-porcupine": alightFrom("porcupine"),
	pause: { grid: PAUSE, palette: INK },
} as const satisfies Record<string, Drawing>;

/** What a hand holds, at the size of its button: the straight blade of a long sword grows to fill it. */
export function heldIcon(icon: Drawing, isLongSword: boolean): Drawing {
	return isLongSword ? lengthen(icon, 6) : icon;
}

/** The dark plate a number goes on, over the lower right of a button. */
const PLATE: Drawing = {
	grid: [
		"..ooooooooo..",
		".okkkkkkkkko.",
		"okkkkkkkkkkko",
		"okkkkkkkkkkko",
		"okkkkkkkkkkko",
		"okkkkkkkkkkko",
		"okkkkkkkkkkko",
		"okkkkkkkkkkko",
		"okkkkkkkkkkko",
		"okkkkkkkkkkko",
		".okkkkkkkkko.",
		"..ooooooooo..",
	],
	palette: { o: "#e4e0ff", k: "#0a0818" },
};

/** Where the number of a belt button goes, in pixels from its upper left corner. */
export const COUNT_PLACE = { x: 18, y: 19, width: 11, height: 10 } as const;

/** How a button is drawn. */
export interface TouchButton {
	size: TouchSize;
	state?: TouchState;
	icon?: Drawing;
	/** What goes over the lower right of the icon, for a button that does something else now. */
	badge?: Drawing;
	/** How charged the attack is, from 0 to 1, or null while it is not charging. */
	charge?: number | null;
}

/** Draws a button with its icon in the middle, which sinks a pixel under the finger. */
export function touchButton({
	badge,
	charge = null,
	icon,
	size,
	state = "rest",
}: TouchButton): Drawing {
	let wide = TOUCH_SIZES[size];
	let palette = { ...FACES[state], c: CHARGE.filling, C: CHARGE.ready, t: CHARGE.track };
	let layers = icon === undefined ? [] : [state === "off" ? fade(icon) : icon];
	let sunk = state === "pressed" ? 1 : 0;
	let middle = layers.map((drawing) => ({
		drawing,
		x: Math.floor((wide - drawing.grid[0]!.length) / 2),
		y: Math.floor((wide - drawing.grid.length) / 2) + sunk,
	}));
	let corner =
		badge === undefined
			? []
			: [
					{
						drawing: badge,
						x: wide - badge.grid[0]!.length - 3,
						y: wide - badge.grid.length - 4 + sunk,
					},
				];
	return compose({ grid: face(wide, charge), palette }, [...middle, ...corner]);
}

/** Draws the button of what the belt has chosen, with the plate its number is written on. */
export function beltButton(item: BeltItem, state: TouchState = "rest"): Drawing {
	let sunk = state === "pressed" ? 1 : 0;
	let layers = [
		{ drawing: ICONS[item], x: 5, y: 5 + sunk },
		{ drawing: PLATE, x: COUNT_PLACE.x - 1, y: COUNT_PLACE.y - 1 },
	];
	let base = { grid: face(TOUCH_SIZES.medium, null), palette: FACES[state] };
	if (state !== "off") return compose(base, layers);
	return compose(
		base,
		layers.map((layer) => ({ ...layer, drawing: fade(layer.drawing) })),
	);
}

/** The colors of the stick while the character walks and while it runs. */
const STICK: Readonly<Record<"walk" | "run", Palette>> = {
	walk: {
		o: "#0a081899",
		l: "#e4e0ffb3",
		r: "#9a96c8b3",
		R: "#5c5888b3",
		k: "#1e204440",
		w: "#f0ecffb3",
	},
	run: {
		o: "#0a0818cc",
		l: "#fff6c8f2",
		r: "#ffdf6af2",
		R: "#e09838f2",
		k: "#e0983840",
		w: "#ffdf6af2",
	},
};

/** Whether a pixel is on one of the four arrows inside the ring. */
function isArrow(size: number, x: number, y: number): boolean {
	let middle = (size - 1) / 2;
	let [across, down] = [Math.abs(x - middle), Math.abs(y - middle)];
	let [far, near] = across > down ? [across, down] : [down, across];
	let tip = middle - 5;
	return far <= tip && far > tip - 4 && near <= tip - far + 0.5;
}

/** Draws the stick's ring. It widens and turns gold once the thumb goes past it and the character runs. */
export function stickRing(running: boolean): Drawing {
	let size = STICK_SIZES.ring;
	let rim = running ? 4 : 3;
	let grid = plot(size, (x, y) => {
		if (!isInside(size, x, y, 0)) return ".";
		if (!isInside(size, x, y, 1)) return "o";
		if (!isInside(size, x, y, rim)) return rimAt(size, x, y);
		if (!isInside(size, x, y, rim + 1)) return "o";
		return isArrow(size, x, y) ? "w" : "k";
	});
	return { grid, palette: STICK[running ? "run" : "walk"] };
}

/** Draws the part of the stick that stays under the thumb. */
export function stickKnob(running: boolean): Drawing {
	let size = STICK_SIZES.knob;
	let grid = plot(size, (x, y) => {
		if (!isInside(size, x, y, 0)) return ".";
		if (!isInside(size, x, y, 1)) return "o";
		if (!isInside(size, x, y, 3)) return rimAt(size, x, y);
		if (isInside(size, x, y, 6) && !isInside(size, x, y, 7)) return "R";
		return "k";
	});
	return { grid, palette: { ...STICK[running ? "run" : "walk"], k: "#4c4880cc" } };
}
