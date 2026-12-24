/**
 * What every great statue shares: the pedestal with the sign of its god, a face seen from its side, and
 * the hands and blades. Each god adds the hair, the clothes and what they hold.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../sprite";

import type { Figure, Point } from "./figure";

/** Carves the pedestal, with the gilded sign of the god sunk in a panel of its front. */
export function pedestal(figure: Figure, sign: Grid): Figure {
	let slab = (y: number, height: number, inset: number) => {
		let [right, foot] = [87 - inset, y + height];
		figure.block(`${inset},${y} ${right},${y} ${right},${foot} ${inset},${foot}`, {
			round: 3,
			flat: 0.1,
		});
	};
	slab(103, 20, 12);
	slab(96, 8, 6);
	slab(122, 9, 3);
	slab(120, 4, 8);
	figure
		.shade("12,104 75,104 75,106.5 12,106.5")
		.block("29,106 58,106 58,119 29,119", { round: 1.5, flat: -0.4 })
		.line("30,118 57,118 57,107", "a");
	let left = Math.round(43.5 - sign[0]!.length / 2);
	return figure.stamp(sign, left, Math.round(112.5 - sign.length / 2));
}

/** What sets a face apart. */
interface Features {
	/** How far the chin and the jaw go out, in pixels: a strong one for the broad, none for the fine. */
	jaw?: number;
	/** Whether the ear shows. */
	hasEar?: boolean;
	/** How heavy the brow is, in pixels: it hangs over the eyes of the fierce. */
	brow?: number;
}

/** Carves a neck and a face from its side, by the upper left corner of its skull, 22 wide and 25 high. */
export function face(figure: Figure, at: Point, features: Features = {}): Figure {
	let { brow = 0, hasEar = true, jaw = 0 } = features;
	let chin = `${18.2 + jaw * 0.5},21.6 ${18 + jaw},23.6 ${15 + jaw * 0.6},25.4 9,${23 + jaw * 0.5}`;
	figure
		.block("4,14 14,16 14.5,25 17,31 2,31 4,24", { at, round: 5 })
		.shade("4,18 16,20 15,27 4,24", 1, at)
		.block(
			`1,10 2,5 6,1.4 11,0.4 15.5,1.8 18,5 18.8,9 18.2,10.8 21.6,15.2 18.8,16.4 19.6,18 18.8,19 19.2,20.2 ${chin} 5,19 2,15`,
			{ at, round: 3.4, flat: 0.62 },
		)
		.line("13,10 18.2,9.4", "A", 0.5 + brow * 0.5, at)
		.line("13.6,11.4 17.4,11.4", "a", 0.6, at)
		.line("13.4,12.8 17.2,12.8", "o", 0.5, at)
		.line("15.4,13.8 16.4,13.8", "D", 0.5, at)
		.line("16.2,19 18.6,18.8", "o", 0.5, at)
		.line("17.4,16.4 18.2,16.4", "A", 0.5, at)
		.line("16.6,20.6 17.6,20.6", "a", 0.5, at)
		.shade("5,19 10,22 16,25 15,26 8,24", 1, at);
	if (!hasEar) return figure;
	return figure.stamp(["obbo.", "ocAao", "obAao", "obbo.", ".oo.."], at[0] + 5, at[1] + 11);
}

/** Carves a closed hand with its knuckles, around what it holds. */
export function fist(figure: Figure, [x, y]: Point, size = 5): Figure {
	let outline = [
		[-1, -0.7],
		[-0.4, -1],
		[0.7, -0.9],
		[1, -0.2],
		[0.9, 0.7],
		[0.2, 1],
		[-0.8, 0.8],
	].map(([across, down]) => `${x + across! * size},${y + down! * size}`);
	figure.block(outline.join(" "), { round: 4, flat: 0.45 });
	for (let finger of [-0.35, 0.15, 0.6]) {
		let row = y + size * finger;
		figure.line(`${x + size * 0.1},${row} ${x + size * 0.75},${row}`, "A");
	}
	return figure;
}

/** Carves a straight shaft of some stuff between two heights, as a spear, a torch or a staff. */
export function shaft(
	figure: Figure,
	x: number,
	[top, foot]: Point,
	stuff: "stone" | "gold" = "stone",
): Figure {
	let [lit, dim] = stuff === "gold" ? ["z", "Y"] : ["c", "A"];
	return figure
		.line(`${x},${top} ${x},${foot}`, "o", 2)
		.line(`${x - 1},${top} ${x - 1},${foot}`, lit!, 0.5)
		.line(`${x},${top} ${x},${foot}`, stuff === "gold" ? "y" : "b", 0.4)
		.line(`${x + 1},${top} ${x + 1},${foot}`, dim!, 0.4);
}

/** Carves an open wing, by where it grows from and how long it is: three rows of feathers that point back and up. */
export function wing(figure: Figure, [x, y]: Point, long: number): Figure {
	let at = (back: number, up: number) => `${x - back * long},${y - up * long}`;
	return figure
		.block(
			[
				at(0, -0.1),
				at(0.05, 0.25),
				at(0.5, 0.62),
				at(1, 0.8),
				at(0.86, 0.5),
				at(0.92, 0.4),
				at(0.68, 0.2),
				at(0.72, 0.08),
				at(0.36, -0.12),
			].join(" "),
			{ round: 4, flat: 0.5 },
		)
		.fold(`${at(0.12, 0.1)} ${at(0.5, 0.36)} ${at(0.86, 0.52)}`, 0.45)
		.fold(`${at(0.16, -0.01)} ${at(0.42, 0.12)} ${at(0.68, 0.22)}`, 0.45);
}
