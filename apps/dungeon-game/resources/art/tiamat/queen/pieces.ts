/**
 * The pieces Tiamat is put together from in the game: her body behind and before her necks, each neck in each pose, her
 * circle and her crown. Each phase is one sheet with every piece as small as it is, so the next one is painted while
 * the one before is fought.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Emergence, HeadPose, TiamatView } from "~/app/services/game/tiamat/poses";

import { TIAMAT_HEADS } from "~/app/services/game/tiamat/kinds";
import { SCALE } from "~/app/services/game/tiamat/poses";

import type { LargeFigure } from "../../creatures/large-figure";
import type { Grid } from "../../sprite";
import type { PaintedSheet, PieceBox } from "../../studio/sheet";

import { MARGIN } from "../../creatures/figure";
import { clearPixels, imprint } from "../../imprint";

import type { Stance } from "./parts";

import { drawBefore, drawBehind } from "./body";
import { drawCircle, drawNearSide } from "./circle";
import { drawCrown } from "./heads";
import { drawNeck } from "./necks";
import { CANVAS, COLORS, figure, onFloor, size } from "./parts";

/** The sheet of a phase with the boxes of its pieces by name. */
export interface PaintedQueen extends PaintedSheet {
	pieces: Readonly<Record<string, PieceBox>>;
}

/** The parts of her that have a sheet: each phase, and what goes with all of them. */
export type QueenPart = Emergence | "circle";

/** The sides she is painted from. */
const VIEWS: ReadonlyArray<TiamatView> = ["down", "side", "up"];

/** The poses of a head with the frames of each. */
const FRAMES: Readonly<Record<HeadPose, number>> = {
	rest: 2,
	signal: 1,
	strike: 1,
	hurt: 1,
	tired: 1,
};

/** How her body holds itself in each of its pictures. */
const STANCES = {
	calm: { frame: 0, sink: 0, step: 0 },
	breath: { frame: 1, sink: 1, step: 0 },
	gather: { frame: 0, sink: 3, step: 0 },
	left: { frame: 0, sink: 1, step: 1 },
	right: { frame: 1, sink: 1, step: -1 },
} as const satisfies Record<string, Omit<Stance, "view">>;

/** One of the ways her body holds itself. */
export type StanceName = keyof typeof STANCES;

/** The widest a sheet is, in pixels, which every device can hold. */
const WIDEST = 1600;

/** The name of a piece of her body. */
export function bodyPiece(part: "behind" | "before", view: TiamatView, stance: StanceName): string {
	return `${part}/${view}/${stance}`;
}

/** The name of a neck in a pose; one with a single frame has the same in any. */
export function neckPiece(view: TiamatView, index: number, pose: HeadPose, frame = 0): string {
	return `neck/${view}/${index}/${pose}/${frame % FRAMES[pose]}`;
}

/** How her body is held in a phase: only the last one walks, and her heads alone only wait. */
function stancesOf(phase: Emergence): StanceName[] {
	if (phase === 0) return ["calm"];
	let still: StanceName[] = ["calm", "breath", "gather"];
	return phase === 1 ? still : [...still, "left", "right"];
}

/** What draws each piece of a part, by its name. */
function drawingsOf(part: QueenPart): [string, (figure: LargeFigure) => void][] {
	if (part === "circle")
		return [
			["circle", drawCircle],
			["near", (figure) => drawNearSide(figure, 0, 0)],
			["crown", (figure) => drawCrown(figure, onFloor(0, 0), false)],
			["crown-lit", (figure) => drawCrown(figure, onFloor(0, 0), true)],
		];
	let bodies = VIEWS.flatMap((view) =>
		stancesOf(part).flatMap((name): [string, (figure: LargeFigure) => void][] => {
			let stance = { view, ...STANCES[name] };
			return [
				[bodyPiece("behind", view, name), (figure) => drawBehind(figure, part, stance)],
				[bodyPiece("before", view, name), (figure) => drawBefore(figure, part, stance)],
			];
		}),
	);
	let poses = Object.entries(FRAMES) as [HeadPose, number][];
	let necks = VIEWS.flatMap((view) =>
		TIAMAT_HEADS.flatMap((_, index) =>
			poses.flatMap(([pose, frames]) =>
				Array.from({ length: frames }, (_frame, frame): [string, (figure: LargeFigure) => void] => [
					neckPiece(view, index, pose, frame),
					(figure) => drawNeck(figure, { phase: part, view, index, pose, frame }),
				]),
			),
		),
	);
	return [...bodies, ...necks];
}

/** A grid without the empty rows and columns around it, and where its corner was. */
function trimmed(grid: Grid): { grid: Grid; left: number; top: number } | null {
	let filled = grid.flatMap((row, line) => (/[^.]/.test(row) ? [line] : []));
	if (filled.length === 0) return null;
	let [top, bottom] = [filled[0]!, filled.at(-1)!];
	let rows = grid.slice(top, bottom + 1);
	let left = Math.min(...rows.map((row) => (/[^.]/.test(row) ? row.search(/[^.]/) : Infinity)));
	let right = Math.max(...rows.map((row) => row.replace(/\.+$/, "").length));
	return { grid: rows.map((row) => row.slice(left, right)), left, top };
}

/** Paints a part of her, its tallest pieces first so the rows of the sheet waste little. */
export function paintQueen(part: QueenPart): PaintedQueen {
	let feet = size.feet;
	let cut = drawingsOf(part)
		.flatMap(([name, draw]) => {
			let own = figure();
			draw(own);
			let piece = trimmed(own.grid());
			return piece === null ? [] : [{ name, ...piece }];
		})
		.sort((one, other) => other.grid.length - one.grid.length);
	let pieces: Record<string, PieceBox> = {};
	let [x, y, tall, wide] = [0, 0, 0, 0];
	let placed = cut.map(({ grid, left, name, top }) => {
		let [width, height] = [grid[0]!.length, grid.length];
		if (x + width > WIDEST) [x, y, tall] = [0, y + tall, 0];
		tall = Math.max(tall, height);
		let box = { x, y, width, height, left: left - MARGIN - feet[0], top: top - MARGIN - feet[1] };
		pieces[name] = box;
		x += width;
		wide = Math.max(wide, x);
		return { grid, palette: COLORS, x: box.x, y: box.y };
	});
	let pixels = clearPixels(wide, y + tall);
	imprint(pixels, placed);
	return { pixels, frame: { width: wide, height: y + tall }, columns: 1, pieces };
}

/** How tall she is in each phase, from her feet to the top of her highest head, in pixels. */
export const TALL = Math.round((CANVAS.feet[1] - 8) * SCALE);
