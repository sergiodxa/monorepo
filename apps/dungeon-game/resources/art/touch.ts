/**
 * The controls of a touch screen: round buttons with a drawing of what they do, and the stick that
 * moves the character. Their faces let the game show through, between a dark edge and a light rim
 * that keep them readable over grass, stone and the dark.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { MountId } from "~/app/services/game/mounts/kinds";
import type { BeltItem } from "~/app/services/game/types";

import type { Art, Plate } from "./bitmap";
import type { Palette } from "./sprite";

import { flatOf } from "./bitmap";
import { ICONS } from "./gear";
import { mountFace } from "./mounts/index";
import { runsOf } from "./paths";
import { ALIGHT } from "./touch/alight";
import { DOWN } from "./touch/down";
import { ENTER } from "./touch/enter";
import { PAUSE } from "./touch/pause";
import { PLATE } from "./touch/plate";
import { PRAY } from "./touch/pray";
import { ROLL } from "./touch/roll";
import { RUN } from "./touch/run";
import { SLEEP } from "./touch/sleep";
import { SWAP } from "./touch/swap";
import { TAKE } from "./touch/take";
import { TALK } from "./touch/talk";
import { UP } from "./touch/up";
import { WALK } from "./touch/walk";

/** How wide each button is, in pixels of its drawing. */
export const TOUCH_SIZES = { small: 24, medium: 30, large: 38 } as const;

/** The size of a button: large for the attack, medium for the rest of a fight, small for pausing. */
export type TouchSize = keyof typeof TOUCH_SIZES;

/** What a button is doing. */
export type TouchState = "rest" | "pressed" | "off";

/** How wide the stick's ring and its knob are, in pixels of their drawings. */
export const STICK_SIZES = { ring: 60, knob: 28 } as const;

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

/** How many steps the light of a charge has gone, or none without one. */
function stepOf(charge: number | null): number | null {
	return charge === null ? null : Math.floor(charge * CHARGE_STEPS);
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
	bitmap: Bitmap<any, any>;
	x: number;
	y: number;
}

/** The bitmap of each drawing still written as rows, made once for as long as the drawing stays. */
const FLAT = new WeakMap<Art, Bitmap<any, any>>();

/** The bitmap of a drawing, the same one each time it is asked for. */
function bitmapFor(art: Art): Bitmap<any, any> {
	let bitmap = FLAT.get(art) ?? flatOf(art);
	FLAT.set(art, bitmap);
	return bitmap;
}

/** Puts bitmaps over the first one as a single one of its size, whose colors take their own code for a name. */
function compose(base: Bitmap<any, any>, layers: ReadonlyArray<Layer>): Plate {
	let { height, width } = base;
	let cells: Array<string | undefined> = Array.from({ length: width * height });
	for (let { bitmap, x: left, y: top } of [{ bitmap: base, x: 0, y: 0 }, ...layers]) {
		for (let run of runsOf(bitmap)) {
			let y = top + run.y;
			let from = left + run.x;
			if (y < 0 || y >= height) continue;
			let [start, end] = [Math.max(0, from), Math.min(width, from + run.width)];
			if (start < end) cells.fill(bitmap.colors[run.color], y * width + start, y * width + end);
		}
	}
	let codes = new Map<string, string>();
	let text = cells.map((color) => {
		if (color === undefined) return ".";
		let code = codes.get(color) ?? String.fromCodePoint(0x100 + codes.size);
		codes.set(color, code);
		return code;
	});
	let rows = Array.from({ length: height }, (_row, y) =>
		text.slice(y * width, (y + 1) * width).join(""),
	);
	let palette = Object.fromEntries(Array.from(codes.keys(), (color) => [color, color]));
	let keys = Object.fromEntries(Array.from(codes, ([color, code]) => [code, color]));
	return { bitmap: Bitmap.parse(rows, { palettes: { default: palette }, keys }) };
}

/** The same drawing without color and half gone, for what cannot be done now. */
function fade(bitmap: Bitmap<any, any>): Bitmap<any, any> {
	let colors = Object.entries<string>(bitmap.colors).map(([name, color]) => {
		let [red, green, blue] = [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16));
		let gray = Math.round(red! * 0.3 + green! * 0.59 + blue! * 0.11)
			.toString(16)
			.padStart(2, "0");
		return [name, `#${gray.repeat(3)}8c`];
	});
	return bitmap.recolor(Object.fromEntries(colors) as Record<string, string>);
}

/** Makes the blade of a sword's icon longer, by repeating a row where it goes straight. */
function lengthen(bitmap: Bitmap<any, any>, by: number): Bitmap<any, any> {
	let straight = 5;
	let { colors, height, width } = bitmap;
	let size = { width: width + by, height: height + by };
	let longer = new Bitmap({ ...size, palettes: { default: { ...colors } } });
	let put = (from: number, rows: number, x: number, y: number) => {
		let part = bitmap.crop({ x: 0, y: from, width, height: rows });
		longer.stamp(part, x + part.anchor.x, y + part.anchor.y);
	};
	put(0, straight + 1, by, 0);
	for (let row = 0; row < by; row++) put(straight, 1, by - 1 - row, straight + 1 + row);
	put(straight + 1, height - straight - 1, 0, straight + 1 + by);
	return longer;
}

/** The face of an animal with an arrow to the floor, for getting off it. */
function alightFrom(kind: MountId): Plate {
	return compose(bitmapFor(mountFace(kind)), [{ bitmap: ALIGHT, x: 8, y: 7 }]);
}

/**
 * What each control does. The sword and the shield stand for attacking and blocking in general, for
 * a list or a hint; a button shows what the hand of the character holds, with `heldIcon`.
 */
export const TOUCH_ICONS = {
	attack: ICONS["sword-steel"],
	block: ICONS["shield-steel"],
	walk: { bitmap: WALK },
	run: { bitmap: RUN },
	dodge: { bitmap: ROLL },
	talk: { bitmap: TALK },
	open: { bitmap: ENTER },
	use: { bitmap: TAKE },
	sleep: { bitmap: SLEEP },
	pray: { bitmap: PRAY },
	up: { bitmap: UP },
	down: { bitmap: DOWN },
	swap: { bitmap: SWAP },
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
	pause: { bitmap: PAUSE },
} as const satisfies Record<string, Art>;

/** The long swords already made longer, by their icon. */
const LONG = new WeakMap<Art, Plate>();

/** What a hand holds, at the size of its button: the straight blade of a long sword grows to fill it. */
export function heldIcon(icon: Art, isLongSword: boolean): Art {
	if (!isLongSword) return icon;
	let long = LONG.get(icon) ?? { bitmap: lengthen(flatOf(icon), 6) };
	LONG.set(icon, long);
	return long;
}

/** Where the number of a belt button goes, in pixels from its upper left corner. */
export const COUNT_PLACE = { x: 18, y: 19, width: 11, height: 10 } as const;

/** How a button is drawn. */
export interface TouchButton {
	size: TouchSize;
	state?: TouchState;
	icon?: Art;
	/** What goes over the lower right of the icon, for a button that does something else now. */
	badge?: Art;
	/** How charged the attack is, from 0 to 1, or null while it is not charging. */
	charge?: number | null;
}

/** The buttons already drawn with a thing, and with a second one over it. */
interface Shelf {
	buttons: Map<string, Plate>;
	/** The ones with something more over them, for as long as it stays. */
	over: WeakMap<Art, Shelf>;
}

/** An empty shelf. */
function emptyShelf(): Shelf {
	return { buttons: new Map(), over: new WeakMap() };
}

/** Every button drawn, by its icon and then its badge. The ones with neither are on the first shelf. */
const DRAWN = emptyShelf();

/** Where the buttons with some things on them are. */
function shelfOf(things: ReadonlyArray<Art | undefined>): Shelf {
	let shelf = DRAWN;
	for (let thing of things) {
		if (thing === undefined) continue;
		let next = shelf.over.get(thing) ?? emptyShelf();
		shelf.over.set(thing, next);
		shelf = next;
	}
	return shelf;
}

/** A button already drawn, or drawn now and kept: a control goes back to the same few while the game is played. */
function keptButton({ buttons }: Shelf, name: string, draw: () => Plate): Plate {
	let button = buttons.get(name) ?? draw();
	buttons.set(name, button);
	return button;
}

/** The faces already drawn, by the size, the state and the step of the charge. */
const FACES_DRAWN = new Map<string, Bitmap<any, any>>();

/** The face of a button in the colors of its state, and of the light of a charge from 0 to 1. */
function faceOf(size: TouchSize, state: TouchState, charge: number | null): Bitmap<any, any> {
	let name = `${size} ${state} ${stepOf(charge)}`;
	let known = FACES_DRAWN.get(name);
	if (known !== undefined) return known;
	let palette = { ...FACES[state], c: CHARGE.filling, C: CHARGE.ready, t: CHARGE.track };
	let drawn = Bitmap.parse(face(TOUCH_SIZES[size], charge), { palettes: { default: palette } });
	FACES_DRAWN.set(name, drawn);
	return drawn;
}

/** Draws a button with its icon in the middle, which sinks a pixel under the finger. */
export function touchButton({
	badge,
	charge = null,
	icon,
	size,
	state = "rest",
}: TouchButton): Plate {
	let name = `${size} ${state} ${stepOf(charge)} ${badge !== undefined}`;
	return keptButton(shelfOf([icon, badge]), name, () => {
		let wide = TOUCH_SIZES[size];
		let sunk = state === "pressed" ? 1 : 0;
		let layers: Layer[] = [];
		if (icon !== undefined) {
			let bitmap = state === "off" ? fade(bitmapFor(icon)) : bitmapFor(icon);
			let x = Math.floor((wide - bitmap.width) / 2);
			layers.push({ bitmap, x, y: Math.floor((wide - bitmap.height) / 2) + sunk });
		}
		if (badge !== undefined) {
			let bitmap = bitmapFor(badge);
			layers.push({ bitmap, x: wide - bitmap.width - 3, y: wide - bitmap.height - 4 + sunk });
		}
		return compose(faceOf(size, state, charge), layers);
	});
}

/** Draws the button of what the belt has chosen, with the plate its number is written on. */
export function beltButton(item: BeltItem, state: TouchState = "rest"): Plate {
	return keptButton(DRAWN, `belt ${item} ${state}`, () => {
		let sunk = state === "pressed" ? 1 : 0;
		let layers = [
			{ bitmap: bitmapFor(ICONS[item]), x: 5, y: 5 + sunk },
			{ bitmap: PLATE, x: COUNT_PLACE.x - 1, y: COUNT_PLACE.y - 1 },
		];
		if (state === "off") {
			layers = layers.map(({ bitmap, ...at }) => ({ ...at, bitmap: fade(bitmap) }));
		}
		return compose(faceOf("medium", state, null), layers);
	});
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
export function stickRing(running: boolean): Plate {
	let size = STICK_SIZES.ring;
	let rim = running ? 4 : 3;
	let grid = plot(size, (x, y) => {
		if (!isInside(size, x, y, 0)) return ".";
		if (!isInside(size, x, y, 1)) return "o";
		if (!isInside(size, x, y, rim)) return rimAt(size, x, y);
		if (!isInside(size, x, y, rim + 1)) return "o";
		return isArrow(size, x, y) ? "w" : "k";
	});
	return { bitmap: Bitmap.parse(grid, { palettes: { default: STICK[running ? "run" : "walk"] } }) };
}

/** Draws the part of the stick that stays under the thumb. */
export function stickKnob(running: boolean): Plate {
	let size = STICK_SIZES.knob;
	let grid = plot(size, (x, y) => {
		if (!isInside(size, x, y, 0)) return ".";
		if (!isInside(size, x, y, 1)) return "o";
		if (!isInside(size, x, y, 3)) return rimAt(size, x, y);
		if (isInside(size, x, y, 6) && !isInside(size, x, y, 7)) return "R";
		return "k";
	});
	let palette = { ...STICK[running ? "run" : "walk"], k: "#4c4880cc" };
	return { bitmap: Bitmap.parse(grid, { palettes: { default: palette } }) };
}
