/**
 * The giant spider the threads call: a white weaver with bands of gold on a high round body, a soft ruff and
 * large calm eyes, so nobody takes it for the ones that lie in wait.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../sprite";

import type { CreatureDrawing, Moment } from "./creature";
import type { Point, Shape } from "./figure";

import { coatsOf } from "./creature";
import { ball, Figure, limb, pixels } from "./figure";
import { drawSpiderLegs } from "./forest";

/** The figure woven in gold on its back: a web of eight threads around a small sun. */
const WEB: Grid = [
	"......g......",
	"..g...g...g..",
	"...ggggggg...",
	"..gg..g..gg..",
	"..g.g.g.g.g..",
	"..g..ghg..g..",
	"gggggh.hggggh",
	"..g..ghg..h..",
	"..g.g.g.h.h..",
	"..gg..g..hh..",
	"...hhhhhhh...",
	"..h...h...h..",
	"......h......",
];

/** The body, white with a web of gold, and the small spindle its thread comes out of. */
function drawBody(figure: Figure, [x, y]: Point, tip: Point): void {
	figure.draw(limb([[x, y], tip], 4, 1.6, "gh"));
	figure.draw(ball(x, y, 10.8, 10, "abc"));
	figure.mark(pixels(WEB, Math.round(x) - 6, Math.round(y) - 7));
}

/** A soft collar of gold between the body and the head. */
function ruff([x, y]: Point, wide: number): Shape[] {
	return [-1, -0.5, 0, 0.5, 1].map((side) =>
		ball(x + side * wide, y + Math.abs(side) * -1.4, 2.8, 2.8, "gh"),
	);
}

/** The two large eyes with a spark, or shut for the moment of a hit. */
function eyes({ isHurt }: Moment): Grid {
	return isHurt
		? [".........", ".........", "ooo...ooo"]
		: ["xwx...xwx", "xxx...xxx", "xyx...xyx", ".x.....x."];
}

/** The giant spider, from any side. */
function drawGiantSpider(moment: Moment): Figure {
	let { isHurt, sink, thrust, view } = moment;
	let figure = new Figure(52, 42);
	let lunge = Math.max(0, thrust) * 4;
	let legs = { feet: 37, reach: 18, knee: 8, width: 1.45, tones: "gh" };
	if (view === "side") {
		let x = 25 + lunge - (isHurt ? 2 : 0);
		drawSpiderLegs(figure, { ...legs, at: [x + 2, 26 + sink] }, moment, -1);
		drawBody(figure, [x - 8, 17 + sink], [x - 19, 14 + sink]);
		drawSpiderLegs(figure, { ...legs, at: [x, 27 + sink] }, moment, 1);
		figure.head([x + 2, 26 + sink], () => {
			figure.draw(...ruff([x + 2.5, 22 + sink], 2.2), ball(x + 8, 24 + sink, 6.8, 6, "abc"));
			figure.draw(ball(x + 12.5, 29.5 + sink, 1.4, 1.8, "gh"));
			figure.mark(
				pixels(
					isHurt ? ["....", "....", "ooo."] : ["xwx.x", "xxx.x", "xyx.x", ".x..."],
					Math.round(x + 7.5),
					Math.round(22 + sink),
				),
				pixels(["g.g", "ghg"], Math.round(x + 7), Math.round(19 + sink)),
			);
		});
		return figure;
	}
	let isUp = view === "up";
	let head: Point = [26, isUp ? 14 + sink - lunge : 28 + sink + lunge * 0.7];
	let belly: Point = [26, isUp ? 22 + sink - lunge * 0.6 : 15 + sink];
	for (let side of [-1, 1]) drawSpiderLegs(figure, { ...legs, at: [26, 23 + sink] }, moment, side);
	let drawFace = (): void => {
		figure.draw(...ruff([head[0], head[1] - 4], 4.4), ball(head[0], head[1], 7.6, 6, "abc"));
		if (isUp) return;
		figure.draw(
			ball(head[0] - 1.6, head[1] + 5.4, 1.3, 1.7, "gh"),
			ball(head[0] + 1.6, head[1] + 5.4, 1.3, 1.7, "gh"),
		);
		figure.mark(
			pixels(eyes(moment), head[0] - 4.5, Math.round(head[1] - 1.5)),
			pixels(["g.g", "ghg", ".g."], head[0] - 1.5, Math.round(head[1] - 5)),
		);
	};
	let neck: Point = [26, head[1] + (isUp ? 6 : -4)];
	if (isUp) figure.head(neck, drawFace);
	drawBody(figure, belly, [26, belly[1] + (isUp ? 12 : -13)]);
	if (!isUp) figure.head(neck, drawFace);
	return figure;
}

/** The giant spider, white and gold. */
export const giantSpider: CreatureDrawing = {
	width: 52,
	height: 42,
	feet: [26, 38],
	shadow: 1.6,
	rest: "back",
	draw: drawGiantSpider,
	palettes: coatsOf({
		o: "#3c2c38",
		w: "#ffffff",
		a: "#fffcf0",
		b: "#e4dcd8",
		c: "#b0a4b4",
		g: "#ffd050",
		h: "#c88828",
		x: "#2c4478",
		y: "#6c9ce0",
	}),
};
