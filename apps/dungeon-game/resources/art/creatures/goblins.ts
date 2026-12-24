/**
 * The goblins: long ears, a long nose and a wide grin over a small body. One carries a club and calls
 * the rest; the other keeps its distance with a short bow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { flip } from "../sprite";

import type { Biped } from "./biped";
import type { CreatureDrawing, Moment } from "./creature";
import type { Point } from "./figure";

import { drawBiped, drawBow } from "./biped";
import { coatsOf } from "./creature";
import { ball, choose, Figure, flat, limb, pixels, rod } from "./figure";

const FRAME = { width: 44, height: 40 } as const;
const FEET: Point = [22, 33];

/** A goblin's head around its middle, with a hood on the archer. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment, hasHood: boolean): void {
	let { isHurt, thrust, view } = moment;
	let droop = choose(0, [isHurt, 4], [thrust < 0, -2]);
	let ear = (side: number): void => {
		figure.draw(
			flat(
				[
					[x + side * 5, y - 3],
					[x + side * 14, y - 4 + droop],
					[x + side * 6, y + 3],
				],
				"b",
			),
		);
		if (view !== "up") {
			figure.mark(
				limb(
					[
						[x + side * 7, y - 0.5],
						[x + side * 11, y - 2.5 + droop * 0.8],
					],
					0.6,
					0.6,
					"f",
				),
			);
		}
	};
	if (view === "side") {
		figure.draw(ball(x, y, 6.6, 6, "abc"), ball(x + 7, y + 1.5, 2.6, 1.5, "ab"));
		if (hasHood) hood(figure, [x, y], view);
		figure.draw(
			flat(
				[
					[x - 1, y - 2],
					[x - 11, y - 6 + droop],
					[x - 2, y + 3],
				],
				"a",
			),
		);
		figure.mark(
			pixels(
				isHurt ? ["o.o", ".o.", "o.o"] : ["oo.", "xxo", "xo."],
				Math.round(x + 1),
				Math.round(y - 2),
			),
			pixels(["oooo", "w..."], Math.round(x + 2), Math.round(y + 3)),
		);
		return;
	}
	ear(-1);
	ear(1);
	figure.draw(ball(x, y, 7.4, 6.2, "abc"));
	if (hasHood) hood(figure, [x, y], view);
	if (view === "up") return;
	let eye = isHurt ? ["o.o", ".o.", "o.o"] : ["oo.", "xoo", "xx."];
	let top = Math.round(y - 2);
	figure.mark(
		pixels(eye, Math.round(x - 5), top),
		pixels(flip(eye), Math.round(x + 2), top),
		pixels(["oooooooo", ".wo..ow."], Math.round(x - 4), Math.round(y + 3)),
	);
	figure.draw(ball(x, y + 1.5, 1.3, 1.9, "ab"));
}

/** A pointed hood that leaves the face and the ears out. */
function hood(figure: Figure, [x, y]: Point, view: Moment["view"]): void {
	let tip = view === "side" ? -7 : 0;
	figure.draw(
		flat(
			[
				[x - 7.5, y - 1],
				[x - 6, y - 5],
				[x + tip - 1, y - 10],
				[x + 1, y - 8],
				[x + 6, y - 4],
				[x + 7.5, y - 1],
			],
			"e",
		),
		...(view === "up" ? [ball(x, y, 7.4, 6, "def")] : []),
	);
	figure.mark(
		limb(
			[
				[x - 5, y - 4],
				[x - 1, y - 7],
			],
			0.8,
			0.8,
			"d",
		),
	);
}

/** What both goblins share. */
const BODY = {
	x: FEET[0],
	feet: FEET[1],
	leg: { length: 5, width: 1.7, apart: 2.6, tones: "bc", foot: "kK" },
	torso: { width: 5, height: 4.4, tones: "def" },
	arm: { length: 6.5, width: 1.5, tones: "abc", hand: "ab" },
	neck: 5.6,
} as const;

/** A belt over the tunic. */
function drawBelt(figure: Figure, [x, y]: Point, { view }: Moment): void {
	figure.mark(
		limb(
			[
				[x - 4, y + 2],
				[x + 4, y + 2],
			],
			0.7,
			0.7,
			"K",
		),
	);
	if (view === "down") figure.mark(pixels(["yy"], x - 1, Math.floor(y + 1.6)));
}

const CLUB: Biped = {
	...BODY,
	style: "swing",
	head: (figure, at, moment) => drawHead(figure, at, moment, false),
	clothes: drawBelt,
	held: (figure, hand, angle) => {
		figure.draw(rod(hand, angle, -2, 5, 0.9, "kK"), rod(hand, angle, 6, 10, 2.3, "kkK"));
		figure.mark(rod(hand, angle - 14, 7, 7.2, 0.6, "w"), rod(hand, angle + 8, 9.5, 9.7, 0.6, "w"));
	},
};

const BOW: Biped = {
	...BODY,
	style: "shoot",
	head: (figure, at, moment) => drawHead(figure, at, moment, true),
	clothes: drawBelt,
	held: (figure, hand, angle, { thrust }) =>
		drawBow(figure, hand, angle, Math.max(0, -thrust), 8, { wood: "kK", string: "w", arrow: "w" }),
};

/** Leather and wood, the same in every coat. */
const GEAR = { k: "#c08850", K: "#704424", y: "#f8d050" };

/** What both goblins are drawn on. */
const GOBLINS = { ...FRAME, feet: FEET, shadow: 0.9, rest: "side" } as const;

/** The goblin that calls the others. */
export const goblin: CreatureDrawing = {
	...GOBLINS,
	draw: (moment) => drawBiped(new Figure(FRAME.width, FRAME.height), CLUB, moment),
	palettes: coatsOf({
		...GEAR,
		a: "#b0dc58",
		b: "#68a038",
		c: "#386428",
		d: "#e09860",
		e: "#a85838",
		f: "#683028",
		x: "#ffe860",
	}),
};

/** The goblin that shoots. */
export const goblinArcher: CreatureDrawing = {
	...GOBLINS,
	draw: (moment) => drawBiped(new Figure(FRAME.width, FRAME.height), BOW, moment),
	palettes: coatsOf({
		...GEAR,
		a: "#b0dc58",
		b: "#68a038",
		c: "#386428",
		d: "#e87868",
		e: "#b03848",
		f: "#682038",
		x: "#ffe860",
	}),
};
