/**
 * The body of Tiamat, in two pictures so her necks go between them: her back with her far limbs, and her breast with its
 * collar of glazed brick, the five colors that meet on it and the limbs nearest to whoever looks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Emergence, Spot } from "~/app/services/game/tiamat/poses";

import type { Point } from "../../creatures/figure";
import type { LargeFigure } from "../../creatures/large-figure";

import { lengthOf } from "../../creatures/bosses/great";
import { ball, curve, flat, limb, shaped } from "../../creatures/figure";

import type { Put, Stance } from "./parts";

import { drawNearSide } from "./circle";
import { between, drawSparks, drawWaves, onBody, onFloor, placed, SIGNS } from "./parts";

/** The light each color has where it runs down her breast. */
const RIVERS = ["4", "9", "D", "J", "Q"];

/** How far a leg that goes forward moves along the floor, and how high the other rises, in measures. */
const PACE = { along: 6, up: 4 } as const;

/** Draws the five colors, which go on from each neck down her breast and come together below it. */
function drawRivers(
	figure: LargeFigure,
	put: Put,
	lines: ReadonlyArray<ReadonlyArray<Spot>>,
): void {
	for (let [index, spots] of lines.entries()) {
		let line = curve(placed(put, spots));
		figure.mark(limb(line, 6.4, 1.6, SIGNS[index]![0]), limb(line, 3.4, 0.8, RIVERS[index]!));
	}
}

/** Draws the ornaments of the collar, a flower and a stepped tower in turn. */
function drawOrnaments(figure: LargeFigure, placeOf: (share: number, down: number) => Point): void {
	for (let [index, share] of [0.17, 0.28, 0.39, 0.5, 0.61, 0.72, 0.83].entries()) {
		let [x, y] = placeOf(share, 0.52);
		let size = 1.6 + Math.sin(share * Math.PI) * 1.8;
		let tower: Point[] = [
			[x - size * 1.3, y + size],
			[x - size * 1.3, y],
			[x - size * 0.5, y],
			[x - size * 0.5, y - size * 1.2],
			[x + size * 0.5, y - size * 1.2],
			[x + size * 0.5, y],
			[x + size * 1.3, y],
			[x + size * 1.3, y + size],
		];
		if (index % 2 === 0) figure.mark(flat(tower, "t"));
		else figure.mark(ball(x, y, size, size, "g"), ball(x, y, size * 0.4, size * 0.4, "H"));
	}
}

/** Draws the collar of glazed brick, over the place where the necks begin. */
function drawCollar(figure: LargeFigure, put: Put, spots: ReadonlyArray<Spot>): void {
	let top = curve(placed(put, spots));
	let last = top.length - 1;
	let low = top.map(([x, y], index): Point => [x, y + 3 + Math.sin((index / last) * Math.PI) * 10]);
	let band = (from: number, to: number, key: string) =>
		flat(
			[
				...top.map((place, index) => between(place, low[index]!, from)),
				...top.map((place, index) => between(place, low[index]!, to)).reverse(),
			],
			key,
		);
	let placeOf = (share: number, down: number): Point => {
		let index = Math.round(share * last);
		return between(top[index]!, low[index]!, down);
	};
	figure.draw(band(0, 1, "L"));
	figure.mark(band(0.12, 0.84, "l"));
	drawOrnaments(figure, placeOf);
	figure.draw(limb(top, 2.2, 2.2, "gh"));
	figure.draw(limb(low, 1.8, 1.8, "hH"));
	for (let share of [0.24, 0.37, 0.5, 0.63, 0.76]) {
		let [x, y] = placeOf(share, 1);
		let point: Point[] = [
			[x - 2, y + 1],
			[x + 2, y + 1],
			[x, y + 7],
		];
		figure.draw(flat(point, "h"));
	}
}

/** The joints of an arm: its shoulder, its elbow and its wrist. */
type Arm = readonly [shoulder: Spot, elbow: Spot, wrist: Spot];

/** Draws one of her arms with a spur at its elbow, a band of gold and its claws. */
function drawArm(
	figure: LargeFigure,
	put: Put,
	{ joints: [shoulder, elbow, wrist], tones, way }: { joints: Arm; tones: string; way: number },
): void {
	let middle = between(shoulder, elbow, 0.6);
	let line = [
		shoulder,
		between(shoulder, elbow, 0.55),
		elbow,
		between(elbow, wrist, 0.5),
		wrist,
	] as const;
	figure.draw(shaped(placed(put, line), [17, 14.6, 9.4, 10.4, 7], tones));
	let spur: Spot[] = [
		[elbow[0] + way * 3, elbow[1] + 8],
		[elbow[0] + way * 15, elbow[1] + 11],
		[elbow[0] + way * 8, elbow[1] - 1],
	];
	figure.draw(flat(placed(put, spur), "h"));
	let scales = [
		{ at: [shoulder[0], shoulder[1] + 7], count: 2, gap: 9 },
		{ at: [shoulder[0] + way, shoulder[1] - 1], count: 3, gap: 8 },
		{ at: [middle[0], middle[1] - 3], count: 2, gap: 8 },
	] as const;
	drawWaves(figure, put, scales, tones === "abc" ? "d" : "a");
	let band = [put(wrist[0] - 8.4, wrist[1] + 4.4), put(wrist[0] + 8.4, wrist[1] + 4.4)];
	figure.draw(limb(band, 2.4, 2.4, "gh"));
	for (let across of [-9, -3, 3, 9]) {
		let [x, y] = put(wrist[0] + across + way * 1.5, wrist[1] - 2.4 + Math.abs(across) * 0.16);
		drawClaw(figure, [x, y], { size: [3.9, 4.6], tones, reach: 8.4, lean: way * 0.8 });
	}
}

/** Draws a finger with its nail. */
function drawClaw(
	figure: LargeFigure,
	[x, y]: Point,
	{ lean, reach, size, tones }: { size: Spot; tones: string; reach: number; lean: number },
): void {
	let nail: Point[] = [
		[x - 2.2, y + 2.2],
		[x + 2.2, y + 2.2],
		[x + lean, y + reach],
	];
	figure.draw(ball(x, y, ...size, tones));
	figure.draw(flat(nail, "i"));
}

/** Draws a leg from its thigh to a paw. */
function drawLeg(
	figure: LargeFigure,
	put: Put,
	{
		joints,
		radii,
		tones,
		way,
	}: { joints: ReadonlyArray<Spot>; radii: number[]; tones: string; way: number },
): void {
	figure.draw(shaped(placed(put, joints), radii, tones));
	let [[across, up]] = joints as [Spot];
	if (tones === "abc")
		drawWaves(
			figure,
			put,
			[
				{ at: [across, up + 6], count: 2, gap: 9 },
				{ at: [across, up - 2], count: 3, gap: 9 },
			],
			"d",
		);
	let paw = joints.at(-1)!;
	for (let toe of [-8, -2.5, 3])
		drawClaw(figure, put(paw[0] + toe + way * 4, paw[1] - 1.6), {
			size: [3.9, 4.2],
			tones,
			reach: 6.4,
			lean: way * 1.4,
		});
}

/** Draws the horns along her back: where each is, how far it leans and how tall it is. */
function drawSpines(
	figure: LargeFigure,
	put: Put,
	row: ReadonlyArray<readonly [across: number, up: number, lean: number, tall: number]>,
): void {
	figure.draw(
		...row.map(([across, up, lean, tall]) =>
			flat([put(across - 6, up - 3), put(across + lean, up + tall), put(across + 6, up - 3)], "h"),
		),
	);
}

/** Draws her tail, which ends in five plumes, one of each color. */
function drawTail(
	figure: LargeFigure,
	put: Put,
	{ from = 14, line, turn }: { line: ReadonlyArray<Spot>; turn: number; from?: number },
): void {
	let end = line.at(-1)!;
	let plumes = [
		[-68, 0],
		[68, 4],
		[-36, 1],
		[36, 3],
		[0, 2],
	] as const;
	for (let [degrees, index] of plumes) {
		let angle = ((degrees + turn) * Math.PI) / 180;
		let [sin, cos] = [Math.sin(angle), Math.cos(angle)];
		let on = (far: number, aside = 0): Point =>
			put(end[0] + sin * far + cos * aside, end[1] + cos * far - sin * aside);
		let [dark, light] = SIGNS[index]!;
		figure.draw(flat([on(0, -2), on(12, -5.4), on(25), on(12, 5.4), on(0, 2)], dark));
		figure.mark(limb([on(4), on(20)], 1.4, 0.6, light));
	}
	let path = curve(placed(put, line)).filter((_, index) => index % 2 === 0);
	figure.draw(...lengthOf(path, (share) => from - share * (from - 4.4), "abc"));
	figure.draw(ball(...put(...end), 5, 5, "gh"));
}

/** A joint of a limb as she walks: ahead when its side goes forward, and off the floor when it comes along. */
function paced([across, up]: Spot, step: number, along: number): Spot {
	return [across + step * along * PACE.along, up + (step < 0 ? PACE.up : 0)];
}

/** Draws her shoulders from the front or behind, over her chest. */
function drawChest(figure: LargeFigure, put: Put, from: number): void {
	drawSpines(figure, put, [
		[-30, 56, -7, 16],
		[30, 56, 7, 16],
		[-42, 50, -10, 13],
		[42, 50, 10, 13],
	]);
	figure.draw(
		shaped([put(0, from), put(0, from + 13), put(0, 46)], [26, 32, 30], "abc"),
		shaped([put(-27, 43), put(27, 43)], [18, 18], "abc"),
	);
}

/** The curve of the collar from the front, from a side and from behind. */
const COLLARS = {
	down: [
		[-40, 56],
		[-28, 44],
		[0, 38],
		[28, 44],
		[40, 56],
	],
	side: [
		[-10, 58],
		[0, 45],
		[16, 36],
		[32, 32],
		[42, 36],
	],
	up: [
		[-45, 47],
		[-34, 55],
		[-16, 53],
		[0, 55],
		[16, 53],
		[34, 55],
		[45, 47],
	],
} as const satisfies Record<string, ReadonlyArray<Spot>>;

/** What of her chest is behind her necks, as it comes out of the circle. */
function drawChestBehind(figure: LargeFigure, put: Put, { view }: Stance): void {
	if (view === "down") return drawChest(figure, put, 14);
	if (view === "up") {
		for (let side of [-1, 1])
			drawArm(figure, put, {
				joints: [
					[side * 34, 38],
					[side * 56, 28],
					[side * 66, 5],
				],
				way: side,
				tones: "bc",
			});
		return;
	}
	drawArm(figure, put, {
		joints: [
			[24, 36],
			[46, 26],
			[62, 4],
		],
		way: 1,
		tones: "bc",
	});
	drawSpines(figure, put, [
		[-50, 20, -10, 15],
		[-38, 34, -9, 18],
		[-24, 46, -8, 19],
		[-10, 54, -7, 18],
	]);
	figure.draw(
		shaped([put(-38, 6), put(-26, 20), put(0, 32), put(12, 44)], [18, 25, 31, 27], "abc"),
	);
	drawWaves(figure, put, [
		{ at: [-18, 47], count: 2, gap: 11 },
		{ at: [-24, 38], count: 3, gap: 11 },
		{ at: [-29, 29], count: 4, gap: 11 },
		{ at: [-34, 20], count: 3, gap: 11 },
		{ at: [-36, 11], count: 3, gap: 11 },
	]);
}

/** Draws her back from behind, down to a hem that the floor or the circle hides. */
function drawBack(figure: LargeFigure, put: Put, hem: ReadonlyArray<Spot>): void {
	let brim = curve(placed(put, COLLARS.up));
	figure.draw(flat([...brim, ...placed(put, hem)], "b"));
	let light: Spot[] = [
		[-43, 46],
		[-34, 53],
		[-22, 52],
		[-34, 24],
		[-31, 3],
		[-40, 14],
		[-46, 36],
	];
	let shade: Spot[] = [
		[43, 46],
		[36, 51],
		[30, 24],
		[22, 0],
		[30, 2],
		[40, 14],
		[46, 36],
	];
	figure.mark(flat(placed(put, light), "a"), flat(placed(put, shade), "c"));
	drawWaves(figure, put, [
		{ at: [0, 46], count: 6, gap: 12 },
		{ at: [0, 37], count: 6, gap: 12 },
		{ at: [0, 28], count: 5, gap: 12 },
		{ at: [0, 19], count: 4, gap: 12 },
	]);
}

/** Draws the rim of gold of her back and the plates down its middle. */
function drawRidge(figure: LargeFigure, put: Put, rows: ReadonlyArray<number>): void {
	figure.draw(limb(curve(placed(put, COLLARS.up)), 2.4, 2.4, "gh"));
	figure.draw(
		...rows.map((up, index) =>
			flat([put(-7 + index * 0.5, up - 6), put(0, up + 10), put(7 - index * 0.5, up - 6)], "h"),
		),
	);
}

/** What of her chest is before her necks, with the edge of the circle that hides the rest. */
function drawChestBefore(figure: LargeFigure, put: Put, { frame, view }: Stance): void {
	if (view === "up") {
		let hem: Spot[] = [
			[47, 36],
			[38, 14],
			[32, -6],
			[-32, -6],
			[-38, 14],
			[-47, 36],
		];
		drawBack(figure, put, hem);
		drawRidge(figure, put, [44, 33, 22, 11]);
		drawNearSide(figure, 0, 34);
		drawSparks(figure, { at: [0, 1], frame, wide: 34 });
		return;
	}
	if (view === "side") {
		drawRivers(figure, put, [
			[
				[29, 25],
				[26, 14],
				[20, -2],
			],
			[
				[22, 26],
				[18, 14],
				[12, -2],
			],
			[
				[14, 29],
				[10, 16],
				[4, -2],
			],
			[
				[6, 34],
				[1, 20],
				[-4, -2],
			],
			[
				[-3, 41],
				[-8, 24],
				[-12, -2],
			],
		]);
		drawCollar(figure, put, COLLARS.side);
		drawNearSide(figure, -12, 44);
		drawSparks(figure, { at: [-12, 1], frame, wide: 44 });
		drawArm(figure, put, {
			joints: [
				[-6, 30],
				[16, 20],
				[30, -4],
			],
			way: 1,
			tones: "abc",
		});
		return;
	}
	drawRivers(
		figure,
		put,
		[-24, -12, 0, 12, 24].map((across): Spot[] => [
			[across, 34 - Math.max(0, 24 - Math.abs(across)) * 0.2],
			[across * 0.86, 18],
			[across * 0.55, -2],
		]),
	);
	drawCollar(figure, put, COLLARS.down);
	drawNearSide(figure, 0, 29);
	drawSparks(figure, { at: [0, 1], frame, wide: 29 });
	for (let side of [-1, 1])
		drawArm(figure, put, {
			joints: [
				[side * 38, 39],
				[side * 59, 27],
				[side * 60, -2],
			],
			way: side,
			tones: "abc",
		});
}

/** What of her is behind her necks once she stands on her legs. */
function drawWholeBehind(figure: LargeFigure, put: Put, { frame, step, view }: Stance): void {
	let [middle, y] = onFloor(view === "side" ? -8 : 0, -1);
	figure.mark(ball(middle, y, view === "side" ? 78 : 66, 9, "s"));
	if (view === "up") {
		for (let side of [-1, 1])
			drawArm(figure, put, {
				joints: [[side * 34, 38], [side * 54, 22], paced([side * 60, -8], step * side, 0)],
				way: side,
				tones: "bc",
			});
		return;
	}
	if (view === "down") {
		drawTail(figure, put, {
			line: [
				[26, 10],
				[58, -2],
				[80, 4],
				[88, 24 + frame],
			],
			turn: 10,
			from: 12,
		});
		for (let side of [-1, 1])
			drawLeg(figure, put, {
				joints: [[side * 24, 16], [side * 36, 4], paced([side * 34, -8], step * side, 0)],
				radii: [18, 11, 7],
				tones: "bc",
				way: side,
			});
		drawChest(figure, put, 20);
		return;
	}
	drawLeg(figure, put, {
		joints: [[-34, 22], [-24, 6], paced([-34, -2], step, 1), paced([-26, -11], step, 1)],
		radii: [17, 11, 7.4, 6.4],
		tones: "bc",
		way: 1,
	});
	drawArm(figure, put, {
		joints: [[26, 34], [42, 16], paced([46, -11], -step, 1)],
		way: 1,
		tones: "bc",
	});
	drawTail(figure, put, {
		line: [
			[-50, 26],
			[-72, 12],
			[-90, 14],
			[-94, 36 + frame],
		],
		turn: -12,
	});
	drawSpines(figure, put, [
		[-58, 38, -10, 15],
		[-42, 47, -9, 18],
		[-26, 51, -8, 19],
		[-10, 57, -7, 18],
	]);
	figure.draw(
		shaped([put(-46, 26), put(-24, 28), put(2, 33), put(12, 44)], [23, 25, 29, 27], "abc"),
	);
	drawWaves(figure, put, [
		{ at: [-14, 49], count: 2, gap: 11 },
		{ at: [-24, 41], count: 4, gap: 11 },
		{ at: [-20, 32], count: 3, gap: 11 },
		{ at: [-15, 23], count: 3, gap: 11 },
		{ at: [-17, 14], count: 3, gap: 11 },
	]);
}

/** What of her is before her necks once she stands on her legs. */
function drawWholeBefore(figure: LargeFigure, put: Put, { frame, step, view }: Stance): void {
	if (view === "side") {
		drawCollar(figure, put, COLLARS.side);
		drawLeg(figure, put, {
			joints: [[-48, 25], [-36, 7], paced([-49, -2], -step, 1), paced([-42, -13], -step, 1)],
			radii: [21, 13, 8, 7],
			tones: "abc",
			way: 1,
		});
		drawArm(figure, put, {
			joints: [[0, 30], [18, 13], paced([18, -13], step, 1)],
			way: 1,
			tones: "abc",
		});
		return;
	}
	if (view === "down") {
		drawRivers(
			figure,
			put,
			[-24, -12, 0, 12, 24].map((across): Spot[] => [
				[across, 34 - Math.max(0, 24 - Math.abs(across)) * 0.2],
				[across * 0.72, 17],
				[across * 0.25, -2],
			]),
		);
		drawCollar(figure, put, COLLARS.down);
		for (let side of [-1, 1])
			drawArm(figure, put, {
				joints: [[side * 38, 39], [side * 58, 20], paced([side * 56, -13], -step * side, 0)],
				way: side,
				tones: "abc",
			});
		return;
	}
	let hem: Spot[] = [
		[47, 36],
		[42, 14],
		[30, 1],
		[12, -4],
		[-12, -4],
		[-30, 1],
		[-42, 14],
		[-47, 36],
	];
	drawBack(figure, put, hem);
	for (let side of [-1, 1])
		drawLeg(figure, put, {
			joints: [[side * 32, 17], [side * 39, 3], paced([side * 37, -12], -step * side, 0)],
			radii: [20, 13, 7.4],
			tones: "abc",
			way: side,
		});
	drawRidge(figure, put, [44, 34, 24]);
	drawTail(figure, put, {
		line: [
			[2, 20],
			[22, 9],
			[54, 9],
			[80, 14],
			[88, 34 + frame],
		],
		turn: 8,
		from: 11,
	});
}

/** Draws what of her body is behind her necks. Her heads alone have none. */
export function drawBehind(figure: LargeFigure, phase: Emergence, stance: Stance): void {
	let put = onBody(phase, stance.sink);
	if (phase === 1) drawChestBehind(figure, put, stance);
	if (phase === 2) drawWholeBehind(figure, put, stance);
}

/** Draws what of her body is before her necks, with the near side of the circle while she comes out of it. */
export function drawBefore(figure: LargeFigure, phase: Emergence, stance: Stance): void {
	let put = onBody(phase, stance.sink);
	if (phase === 0) drawNearSide(figure, 0, 0);
	if (phase === 1) drawChestBefore(figure, put, stance);
	if (phase === 2) drawWholeBefore(figure, put, stance);
}
