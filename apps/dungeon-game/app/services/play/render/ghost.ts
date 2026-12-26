/**
 * Draws a figure as an illusion: in light of its own color, with a bright edge that tells it from the
 * character at a glance and keeps it in sight over any floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "~/app/services/game/types";

import { DETAIL, snap } from "~/resources/art/sprite";

import type { Brush } from "./scene";

/** How an illusion is colored. */
export interface Ghost {
	/** The color of the line around it. */
	edge: string;
	/** The light it is bathed in, and how strongly, from 0 to 1. */
	wash: string;
	strength: number;
	/** How much of the figure shows, from 0 to 1; its edge always shows whole. */
	opacity: number;
}

/** The side of the canvas a figure is put together on, in units, and where its feet go: room for a spear. */
const SHEET = { side: 112, x: 56, y: 72 } as const;

/** The width of the line around it: one pixel of a figure. */
const LINE = 1;

/** The places the line is drawn from, one for each side. */
const SIDES = [
	[LINE, 0],
	[-LINE, 0],
	[0, LINE],
	[0, -LINE],
] as const;

/** The canvases every illusion is put together on: the figure, and the line around it. */
let sheets: { figure: CanvasRenderingContext2D; edge: CanvasRenderingContext2D } | null = null;

/** A canvas of the size of a sheet. */
function createSheet(): CanvasRenderingContext2D {
	let canvas = document.createElement("canvas");
	canvas.width = SHEET.side * DETAIL;
	canvas.height = SHEET.side * DETAIL;
	return canvas.getContext("2d")!;
}

/** Colors all that is painted on a sheet. */
function tint(sheet: CanvasRenderingContext2D, color: string, strength: number): void {
	sheet.globalCompositeOperation = "source-atop";
	sheet.globalAlpha = strength;
	sheet.fillStyle = color;
	sheet.fillRect(0, 0, sheet.canvas.width, sheet.canvas.height);
	sheet.globalAlpha = 1;
	sheet.globalCompositeOperation = "source-over";
}

/** Draws as an illusion whatever `draw` paints around the feet of a figure. */
export function drawGhost(
	brush: Brush,
	{ x, y }: Vector,
	{ edge: color, opacity, strength, wash }: Ghost,
	draw: (brush: Brush) => void,
): void {
	sheets ??= { figure: createSheet(), edge: createSheet() };
	let { edge, figure } = sheets;
	let size = SHEET.side * DETAIL;
	let [left, top] = [snap(x) - SHEET.x, snap(y) - SHEET.y];
	for (let sheet of [figure, edge]) {
		sheet.setTransform(1, 0, 0, 1, 0, 0);
		sheet.clearRect(0, 0, size, size);
		sheet.imageSmoothingEnabled = false;
	}
	figure.setTransform(DETAIL, 0, 0, DETAIL, -left * DETAIL, -top * DETAIL);
	draw({ ...brush, context: figure });
	figure.setTransform(1, 0, 0, 1, 0, 0);
	for (let [across, down] of SIDES) edge.drawImage(figure.canvas, across * DETAIL, down * DETAIL);
	tint(edge, color, 1);
	edge.globalCompositeOperation = "destination-out";
	edge.drawImage(figure.canvas, 0, 0);
	edge.globalCompositeOperation = "source-over";
	tint(figure, wash, strength);
	let { context } = brush;
	let whole = context.globalAlpha;
	context.globalAlpha = whole * opacity;
	context.drawImage(figure.canvas, left, top, SHEET.side, SHEET.side);
	context.globalAlpha = whole;
	context.drawImage(edge.canvas, left, top, SHEET.side, SHEET.side);
}
