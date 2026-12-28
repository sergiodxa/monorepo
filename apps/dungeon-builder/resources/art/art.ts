/**
 * Loads the drawings of the game in the browser and answers which picture shows each thing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Frame, SheetId } from "./atlas";
import type { Art, Picture } from "./types";

import cleric from "./atlas/cleric.png";
import dungeon from "./atlas/dungeon.png";
import { FRAMES } from "./atlas/frames";
import goblin from "./atlas/goblin.png";
import mage from "./atlas/mage.png";
import skeleton from "./atlas/skeleton.png";
import thief from "./atlas/thief.png";
import troll from "./atlas/troll.png";
import warrior from "./atlas/warrior.png";

/** Where the browser finds each sheet. */
const SHEETS: Record<SheetId, string> = {
	dungeon,
	goblin,
	skeleton,
	troll,
	warrior,
	mage,
	thief,
	cleric,
};

/** The item at a position that goes around the list, whichever whole number it is. */
function around<Item>(items: readonly Item[], position: number): Item {
	let index = ((Math.floor(position) % items.length) + items.length) % items.length;
	return items[index] as Item;
}

/** Answers every picture from sheets that are ready to be drawn. Each picture is always the same object. */
export function createArt(sheets: Record<SheetId, CanvasImageSource>): Art {
	let known = new Map<Frame, Picture>();
	let picture = (sheet: SheetId, frame: Frame): Picture => {
		let found = known.get(frame);
		if (found !== undefined) return found;
		let [x, y, width, height, anchorX, anchorY] = frame;
		found = { image: sheets[sheet], x, y, width, height, anchorX, anchorY };
		known.set(frame, found);
		return found;
	};
	let tile = (frames: readonly Frame[], x: number, y: number): Picture => {
		let size = FRAMES.pattern;
		let column = ((x % size) + size) % size;
		let row = ((y % size) + size) % size;
		return picture("dungeon", around(frames, row * size + column));
	};
	return {
		floor: (x, y) => tile(FRAMES.floor, x, y),
		rock: (x, y, height) => tile(FRAMES.rock[height], x, y),
		piece: (id, state) => picture("dungeon", FRAMES.pieces[id][state]),
		core: (fullness, frame) => {
			let last = FRAMES.core.length - 1;
			let level = fullness > 0 ? Math.min(last, 1 + Math.floor(fullness * last)) : 0;
			return picture("dungeon", around(around(FRAMES.core, level), frame));
		},
		entrance: () => picture("dungeon", FRAMES.entrance),
		stairs: (to) => picture("dungeon", FRAMES.stairs[to]),
		figure: (id, pose, direction, frame) =>
			picture(id, around(FRAMES.figures[id][pose][direction], frame)),
		anima: (id, frame) => picture("dungeon", around(FRAMES.animas[id], frame)),
		belongings: (kind) => picture("dungeon", FRAMES.belongings[kind]),
		icon: (id) => picture("dungeon", FRAMES.icons[id]),
	};
}

/** Loads a sheet and decodes it, so the first frame that draws it does not wait. */
async function loadSheet(url: string): Promise<HTMLImageElement> {
	let image = new Image();
	image.src = url;
	await image.decode();
	return image;
}

/** Prepares every picture. */
export async function loadArt(): Promise<Art> {
	let ids = Object.keys(SHEETS) as SheetId[];
	let loaded = await Promise.all(ids.map(async (id) => [id, await loadSheet(SHEETS[id])] as const));
	return createArt(Object.fromEntries(loaded) as Record<SheetId, HTMLImageElement>);
}
