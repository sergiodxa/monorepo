/**
 * The people of the town and of the dungeon. Each one is the character's own body with a look, clothes and pieces laid
 * over it (a hat, a beard, a dress, a weapon on the back), so they all share its style and its walk.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { FightPose, HeroPoses, Pose, View } from "./hero";
import type { PersonId } from "./people/cast";
import type { Costume, Piece } from "./people/costume";
import type { Palette, Picture } from "./sprite";

import { breathe } from "./breathe";
import { heroPalette, heroPoses } from "./hero";
import { onUse } from "./on-use";
import { CARRIED } from "./people/carried";
import { COSTUMES } from "./people/cast";
import { COVERED_EARS } from "./people/covered-ears";
import { KNEELS, KNEES } from "./people/knees";
import { LONG_SKIRT } from "./people/pieces/long-skirt";
import { DETAIL, showPixels } from "./sprite";

export type { PersonId } from "./people/cast";
export { AXE_IN_HAND } from "./people/axe-in-hand";

/** The character's figure, and the room left around it for hats, bows and spears. */
const FIGURE = { width: 16, height: 24, side: 4, top: 4 } as const;

/** The size of everybody's drawings, with their feet in the middle of the lower edge. */
export const PERSON_SIZE = {
	width: FIGURE.width + FIGURE.side * 2,
	height: FIGURE.height + FIGURE.top,
} as const;

/** The clothes of somebody without armor. */
const CLOTHES = { head: null, body: null, feet: null } as const;

/** The four frames of a walk from each side; the side one faces right. */
export type PersonFrames = Readonly<Record<View, Bitmap[]>>;

/** The first figure row that is not head on a bald person, from each side. */
const CROWN: Readonly<Record<View, number>> = { down: 6, side: 6, up: 7 };

/** What hair turns into on a bald head. */
const SCALP: Readonly<Record<string, string>> = { l: "L", h: "s", H: "S" };

/** What clothes and belt turn into from the waist down, for somebody with trousers. */
const TROUSERS: Readonly<Record<string, string>> = { b: "d", a: "d", g: "d", y: "d", A: "D" };

/** The row the waist is at. */
const WAIST = 18;

/** How many rows shorter a child is. */
const CHILD_ROWS = 3;

/** The rows a child has of a drawing, with how far each part of it comes down: the forearms and most of the legs are out. */
const CHILD_PARTS = [
	{ from: 0, rows: 21, falls: 3 },
	{ from: 22, rows: 2, falls: 2 },
	{ from: 26, rows: 2, falls: 0 },
] as const;

/** The first figure row under the head, and what the hands that hang there turn into once they are up. */
const SHOULDERS = 13;
const SLEEVE: Readonly<Record<string, string>> = { s: "b", S: "b" };

/** The colors of each costume, so all the frames of a person share them once worked out. */
const PALETTES = new Map<Costume, { default: Palette }>();

/** The colors of a costume. */
function palettesOf(costume: Costume): { default: Palette } {
	let known = PALETTES.get(costume);
	if (known !== undefined) return known;
	let colors = heroPalette(costume.look, costume.outfit ?? CLOTHES);
	let palettes = { default: { ...colors, ...costume.colors } };
	PALETTES.set(costume, palettes);
	return palettes;
}

/** Lays a drawing over another by its upper left corner, wherever its anchor is. */
function lay(frame: Bitmap, layer: Bitmap, x: number, y: number): void {
	frame.stamp(layer, x + layer.anchor.x, y + layer.anchor.y);
}

/** Dresses the figures of one person. */
interface Dresser {
	/** One frame from one side, with the head some rows down, on every other frame unless it says otherwise. */
	dress: (view: View, figure: Bitmap, frame: number, dip?: number) => Bitmap;
	/** Somebody on their knees, with the head hanging. */
	kneeling: (view: View, idle: Bitmap) => Bitmap;
	/** Somebody down with their hands over their ears, as short as a child. */
	crouching: (view: View, idle: Bitmap) => Bitmap;
}

/** Prepares what dresses a person, by default with everything they have on in the town. */
function dresserOf(costume: Costume, worn = costume.pieces ?? []): Dresser {
	let palettes = palettesOf(costume);

	/** A clear frame, whose anchor is where the person stands. */
	function blank(): Bitmap {
		let { height, width } = PERSON_SIZE;
		return new Bitmap({
			width,
			height,
			palettes,
			anchor: { x: width / 2, y: height },
		}) as unknown as Bitmap;
	}

	/** A figure in the colors of the person, with some of those of a few of its rows changed for others. */
	function swap(
		figure: Bitmap,
		from: number,
		to: number,
		colors: Readonly<Record<string, string>>,
	): Bitmap {
		let { height, width } = figure;
		let body = new Bitmap({ width, height, palettes }) as unknown as Bitmap;
		lay(body, figure, 0, 0);
		return body.paint((_x, y, color) =>
			color === null || y < from || y >= to ? undefined : (colors[color] ?? color),
		);
	}

	/** A drawing with the rows of a child, on the same floor. */
	function shortened(drawing: Bitmap): Bitmap {
		let frame = blank();
		for (let { falls, from, rows } of CHILD_PARTS) {
			let part = drawing.crop({ x: 0, y: from, width: PERSON_SIZE.width, height: rows });
			lay(frame, part, 0, from + falls);
		}
		return frame;
	}

	/** A figure without the hair a bald person lacks, and in the trousers of whoever has them. */
	function bodyOf(view: View, figure: Bitmap, dip: number): Bitmap {
		let body = costume.isBald === true ? swap(figure, 0, CROWN[view] + dip, SCALP) : figure;
		return costume.hasTrousers === true ? swap(body, WAIST, FIGURE.height, TROUSERS) : body;
	}

	function dressed(
		pieces: ReadonlyArray<Piece>,
		view: View,
		figure: Bitmap,
		frame: number,
		dip: number,
	): Bitmap {
		let drawing = blank();
		let wear = (piece: Piece) => {
			let column = FIGURE.side + (piece.column ?? 0);
			let row = FIGURE.top + piece.row + (piece.bobs === true ? dip : 0);
			let { clears } = piece;
			if (clears !== undefined) {
				drawing.rect(column + clears.x, row + clears.y, clears.width, clears.height, null);
			}
			let step = frame % 2 === 1 ? piece.steps?.[frame === 1 ? 0 : 1] : undefined;
			lay(drawing, step ?? piece.bitmap, column, row);
		};
		for (let piece of pieces) if (piece.behind === true) wear(piece);
		lay(drawing, bodyOf(view, figure, dip), FIGURE.side, FIGURE.top);
		for (let piece of pieces) if (piece.behind !== true) wear(piece);
		return drawing;
	}

	let piecesOf = (view: View) => worn.flatMap((side) => side[view] ?? []);

	return {
		dress(view, figure, frame, dip = frame % 2) {
			let drawing = dressed(piecesOf(view), view, figure, frame, dip);
			return costume.isChild === true ? shortened(drawing) : drawing;
		},
		kneeling(view, idle) {
			let { height, width } = FIGURE;
			let { falls, from } = KNEELS;
			let figure = idle.clone().rect(0, from, width, height - from, null);
			figure.stamp(KNEES.frame(view), 0, 0);
			let pieces = worn.filter((side) => side !== LONG_SKIRT).flatMap((side) => side[view] ?? []);
			let drawing = dressed(pieces, view, figure, 0, 0);
			let low = blank();
			lay(low, costume.isChild === true ? shortened(drawing) : drawing, 0, falls);
			return low;
		},
		crouching(view, idle) {
			let figure = swap(idle, SHOULDERS, FIGURE.height, SLEEVE);
			let drawing = shortened(dressed(piecesOf(view), view, figure, 0, 0));
			let { bitmap, column = 0, row } = COVERED_EARS[view];
			lay(drawing, bitmap, FIGURE.side + column, FIGURE.top + CHILD_ROWS + row);
			return drawing;
		},
	};
}

/** How many rows lower the head of somebody is in their pictures, for a child to stand on the same floor. */
export function headDrop(id: PersonId): number {
	return COSTUMES[id].isChild === true ? CHILD_ROWS : 0;
}

/** The figures of a person in every pose, with nothing over their clothes. */
function figuresOf({ look, outfit = CLOTHES }: Costume): HeroPoses {
	return heroPoses(look, outfit);
}

/** What a person has on in the dungeon: all but what they carry. */
function freeHanded({ pieces = [] }: Costume): NonNullable<Costume["pieces"]> {
	return pieces.filter((piece) => !CARRIED.has(piece));
}

/** Draws each frame of some views the first time it is read. */
function viewsOf(count: number, draw: (view: View, frame: number) => Bitmap): PersonFrames {
	let frames = (view: View) =>
		onUse(Array.from({ length: count }, (_, frame) => () => draw(view, frame)));
	return { down: frames("down"), side: frames("side"), up: frames("up") };
}

/** Draws the walk of a person from each side. */
export function personFrames(id: PersonId): PersonFrames {
	let costume = COSTUMES[id];
	let { walk } = figuresOf(costume);
	let { dress } = dresserOf(costume);
	return viewsOf(walk.down.length, (view, frame) => dress(view, walk[view][frame]!, frame));
}

/** How a neighbor looks in the dungeon: walking, crouching with their hands over their ears, and on their knees. */
export interface EscortedFrames {
	walk: PersonFrames;
	crouch: PersonFrames;
	kneel: PersonFrames;
}

/** Draws a neighbor being taken to a floor, in the clothes they wear in town. */
export function escortedFrames(id: PersonId): EscortedFrames {
	let costume = COSTUMES[id];
	let { walk } = figuresOf(costume);
	let { crouching, kneeling } = dresserOf(costume, freeHanded(costume));
	return {
		walk: personFrames(id),
		crouch: viewsOf(1, (view) => crouching(view, walk[view][0]!)),
		kneel: viewsOf(1, (view) => kneeling(view, walk[view][0]!)),
	};
}

/** Every pose of somebody who fights, by pose and view; `kneel` is for one with no strength left. */
export type FighterFrames = HeroPoses & { kneel: PersonFrames };

/** Draws the poses of somebody who fights, with their clothes on and their hands free for a weapon. */
export function fighterFrames(id: PersonId): FighterFrames {
	let costume = COSTUMES[id];
	let figures = figuresOf(costume);
	let standing = dresserOf(costume, freeHanded(costume));
	let curled = dresserOf(costume, []);

	function poseOf(pose: Pose | FightPose): PersonFrames {
		let views = figures[pose];
		return viewsOf(views.down.length, (view, frame) => {
			let figure = views[view][frame]!;
			if (pose === "walk") return standing.dress(view, figure, frame);
			let { dress } = pose === "roll" ? curled : standing;
			return dress(view, figure, 0, pose === "heave" && frame === 2 ? 2 : 1);
		});
	}

	let poses = (Object.keys(figures) as (Pose | FightPose)[]).map((pose) => [pose, poseOf(pose)]);
	return {
		...(Object.fromEntries(poses) as HeroPoses),
		kneel: viewsOf(1, (view) => standing.kneeling(view, figures.walk[view][0]!)),
	};
}

/** The colors of a person and of everything they wear. */
export function personPalette(id: PersonId): Palette {
	return palettesOf(COSTUMES[id]).default;
}

/** Everybody's id, neighbors first. */
export const PERSON_IDS = Object.keys(COSTUMES) as PersonId[];

/** The four frames of a person's walk from each side, ready to draw; the side one faces right. */
export type PersonPictures = Readonly<Record<View, Picture[]>>;

/** Renders everybody in the town. */
export async function renderPeople(): Promise<Readonly<Record<PersonId, PersonPictures>>> {
	let people = PERSON_IDS.map(async (id) => {
		await breathe();
		let views = Object.entries(personFrames(id)).map(([view, frames]) => [
			view,
			frames.map((frame) => showPixels(frame.scale(DETAIL).toImage())),
		]);
		return [id, Object.fromEntries(views)];
	});
	return Object.fromEntries(await Promise.all(people)) as Record<PersonId, PersonPictures>;
}
