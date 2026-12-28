/**
 * The winged messenger the portals call: a young runner with a white tunic, a short cloak the color of dusk, and
 * white wings at the band of the hair and at the heels, who carries a rod of gold with a sharp tip.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "./biped";
import type { CreatureDrawing, Moment } from "./creature";
import type { Figure as Drawn, Point } from "./figure";

import { drawBiped } from "./biped";
import { coatsOf } from "./creature";
import { ball, Figure, flat, limb, pixels, reach, rod } from "./figure";
import { drawHead, personAt } from "./human";

/** A wing from where it is held: a round shoulder and three feathers that fan out to a side, each shorter than the last. */
function drawWing(figure: Drawn, [x, y]: Point, side: number, size: number, open: number): void {
	let feather = (index: number): Point[] => {
		let long = size * (1 - index * 0.18);
		let lift = 0.62 + open * 0.3 - index * 0.42;
		let across = Math.sqrt(Math.max(0.1, 1 - lift * lift));
		return [
			[x + side * size * 0.15, y],
			[x + side * long * across * 0.6, y - long * lift * 0.75],
			[x + side * long * across, y - long * lift],
		];
	};
	figure.draw(
		...[2, 1, 0].map((index) =>
			limb(feather(index), size * 0.2, size * 0.17, ["w", "i", "I"][index]!),
		),
	);
}

/** The head with its band of gold, and a wing at each side of it. */
function drawRunner(figure: Drawn, at: Point, moment: Moment): void {
	let { frame, isHurt, step, thrust, view } = moment;
	let [x, y] = at;
	let open = isHurt ? 0 : 0.5 + Math.abs(step) * 0.4 + Math.abs(thrust) * 0.5 + (frame % 2) * 0.1;
	drawHead(figure, at, moment, "curly");
	let row = Math.round(y - 3);
	if (view === "side") {
		figure.mark(pixels(["ggggggggg", "GGGGGGGGG"], Math.round(x - 3), row));
		drawWing(figure, [x - 2, y - 1], -1, 9, open);
		return;
	}
	figure.mark(pixels(["ggggggggggg", "GGGGGGGGGGG"], Math.round(x - 5.5), row));
	for (let side of [-1, 1]) drawWing(figure, [x + side * 6, y - 1], side, 8, open);
}

/** The rod it strikes with: thin and of gold, with a small pair of wings under a sharp tip. */
function drawRod(figure: Drawn, hand: Point, angle: number, { thrust }: Moment): void {
	let long = 9 + Math.max(0, thrust) * 3;
	figure.draw(rod(hand, angle, -5, long, 0.8, "gG"));
	let neck = reach(hand, angle, long);
	for (let side of [-1, 1]) {
		figure.draw(limb([neck, reach(neck, angle + side * 75, 4)], 1.1, 0.6, side < 0 ? "w" : "i"));
	}
	figure.draw(limb([neck, reach(neck, angle, 5.5)], 1.5, 0.3, "wb"));
}

const MESSENGER: Biped = {
	...personAt([24, 38]),
	leg: { length: 8, width: 1.7, apart: 2.7, tones: "sS", foot: "gG" },
	arm: { length: 6.4, width: 1.6, tones: "sS", hand: "sS" },
	style: "swing",
	head: drawRunner,
	back: (figure, [x, y], { step, thrust, view }) => {
		let back = view === "side" ? -3 : 0;
		let blown = view === "side" ? -Math.abs(step) * 2 - Math.abs(thrust) * 3 : step;
		figure.draw(
			flat(
				[
					[x - 4.4 + back * 0.4, y - 4],
					[x + 4.4 + back, y - 4],
					[x + 7 + back * 2 + blown, y + 5],
					[x + back + blown, y + 7],
					[x - 7 + back + blown, y + 5],
				],
				"e",
			),
		);
		figure.mark(
			limb(
				[
					[x - 2 + back, y - 3],
					[x - 3 + back + blown, y + 5],
				],
				0.7,
				0.9,
				"f",
			),
		);
		for (let side of view === "side" ? [-1] : [-1, 1]) {
			drawWing(figure, [x + side * 4 + back * 0.4, y + 11.5], side, 5, 0.5 + Math.abs(step) * 0.5);
		}
	},
	clothes: (figure, [x, y], { step, view }) => {
		figure.draw(
			flat(
				[
					[x - 4.6, y + 1],
					[x + 4.6, y + 1],
					[x + 6 + step * 0.6, y + 6],
					[x - 6 + step * 0.6, y + 6],
				],
				"b",
			),
		);
		figure.mark(
			limb(
				[
					[x - 5, y + 1.6],
					[x + 5, y + 1.6],
				],
				0.8,
				0.8,
				"g",
			),
		);
		if (view === "up") return;
		figure.mark(
			limb(
				[
					[x + 4, y - 4],
					[x - 3, y + 1],
				],
				0.9,
				0.9,
				"e",
			),
		);
		figure.draw(ball(x + 3.6, y - 3.6, 1.2, 1.2, "gG"));
	},
	held: drawRod,
};

/** The winged messenger. */
export const wingedMessenger: CreatureDrawing = {
	width: 48,
	height: 46,
	feet: [24, 38],
	shadow: 1,
	rest: "side",
	draw: (moment) => drawBiped(new Figure(48, 46), MESSENGER, moment),
	palettes: coatsOf({
		o: "#241a40",
		a: "#ffffff",
		b: "#e4e8f4",
		c: "#a8b0d0",
		e: "#e8685c",
		f: "#a83c58",
		g: "#ffd860",
		G: "#c88428",
		w: "#ffffff",
		i: "#e0f0fc",
		I: "#98b4dc",
		h: "#c87838",
		l: "#f0b058",
		H: "#7c4428",
		s: "#f0c090",
		S: "#b87c58",
		x: "#2058a8",
	}),
};
