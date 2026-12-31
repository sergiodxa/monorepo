/**
 * Portraits for dialogues: the one who went before and the three keepers, from the chest up, in the same
 * colors as their figures. Each has a face at rest, one that speaks and one that blinks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art";

import type { Grid } from "../sprite";

import type { Expression, Sitter } from "./portraits/sitter";

import { Figure, MARGIN, ball, limb, pixels, dress, only } from "./figure";
import { FORERUNNER } from "./portraits/forerunner";
import { GUILD } from "./portraits/guild";
import { SHOP } from "./portraits/shop";
import { HEAD, pair } from "./portraits/sitter";
import { SMITH } from "./portraits/smith";

/** The width and height of a portrait, in units of the game. */
export const PORTRAIT_SIZE = 48;

/** Who has a portrait. */
export type PortraitId = "forerunner" | "keeper-guild" | "keeper-smith" | "keeper-shop";

/** The left eye open, and shut. */
const EYES: Readonly<Record<"open" | "shut", Grid>> = {
	open: ["ooooo", "owxxo", "owxko", ".wxk."],
	shut: [".....", ".....", "ooooo", ".SSS."],
};

/** Draws the skin of a face with its ears, its nose, its eyes and its mouth. */
function drawFace(
	figure: Figure,
	expression: Expression,
	{ brow, eye = EYES.open, mouth: closed = ["oooo", ".SS."] }: Sitter,
): void {
	let [x, y] = HEAD;
	for (let side of [-1, 1]) figure.draw(ball(x + side * 11.4, y + 3, 2.6, 3.2, "sS"));
	figure.draw(ball(x, y, 11.6, 11, "s"), ball(x, y + 3.4, 10.4, 9, "s"));
	figure.mark(
		(column, row) => {
			let isFace = Math.hypot((column - x) / 10.4, (row - y - 3.4) / 9) <= 1;
			return isFace && Math.hypot((column - x + 1.6) / 10.6, (row - y - 1.6) / 9) > 1 ? "S" : null;
		},
		pixels(["ss", "SS"], x - 1, y + 5),
	);
	pair(figure, expression === "blinks" ? EYES.shut : eye, 2, y + 1);
	pair(figure, brow, 1, y - 3);
	let mouth = expression === "speaks" ? ["oooooo", ".orro.", "..oo.."] : closed;
	figure.mark(pixels(mouth, x - mouth[0]!.length / 2, y + 8));
}

const SITTERS: Readonly<Record<PortraitId, Sitter>> = {
	forerunner: FORERUNNER,
	"keeper-guild": GUILD,
	"keeper-smith": SMITH,
	"keeper-shop": SHOP,
};

/** The portrait of someone with an expression. */
export function drawPortrait(id: PortraitId, expression: Expression): Bitmap {
	let sitter = SITTERS[id];
	let { back, clothes, front, palette } = sitter;
	let figure = new Figure(PORTRAIT_SIZE, PORTRAIT_SIZE);
	back?.(figure);
	figure.draw(
		limb(
			[
				[HEAD[0], 27],
				[HEAD[0], 38],
			],
			4,
			4.6,
			"S",
		),
	);
	clothes(figure);
	drawFace(figure, expression, sitter);
	front(figure, expression);
	return dress(figure.grid(), only(palette), [0, 0]).crop({
		x: MARGIN,
		y: MARGIN,
		width: PORTRAIT_SIZE,
		height: PORTRAIT_SIZE,
	});
}
