/**
 * Power from above, each kind told by what it is made of: panels in rows, a diesel set beside its tank, gas
 * turbines with their chimneys and cooling fans, and a grid contract as the substation that takes the line
 * in, with pylons, busbars and transformers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Box } from "./drawing";
import type { Lot, Plan, Solid, Spot } from "./lot";

import { YARD } from "./drawing";
import {
	DECKS,
	ROOFS,
	awayFromSun,
	chimney,
	disc,
	fans,
	fence,
	ground,
	grove,
	hall,
	lines,
	parking,
	patch,
	pitch,
	place,
	rects,
	ring,
	slab,
	tank,
} from "./lot";

/** Crushed stone, which substations and turbine yards stand on. */
const GRAVEL = "#cbc8bd";

/** Concrete aprons and roads. */
const APRON = "#b9bcbb";

/** Bare aluminium of busbars and overhead lines. */
const CONDUCTOR = "#f1f3f3";

/** Rows of panels over a rectangle: each a dark band with a bright upper edge and its shade below. */
function panels(lot: Lot, x: number, y: number, width: number, height: number, ideal: number) {
	let step = pitch(lot, ideal);
	let count = Math.max(1, Math.floor(height / step));
	step = height / count;
	let row = (index: number, from: number, share: number): Box => ({
		x,
		y: y + index * step + step * from,
		width,
		height: step * share,
	});
	let all = Array.from({ length: count }, (_, index) => index);
	rects(
		lot,
		all.map((index) => row(index, 0.66, 0.2)),
		"rgba(40, 46, 34, 0.35)",
	);
	rects(
		lot,
		all.map((index) => row(index, 0.08, 0.6)),
		"#2c4a7c",
	);
	if (step * lot.unit < 7) return;
	rects(
		lot,
		all.map((index) => row(index, 0.08, 0.07)),
		"#a9c3e2",
	);
	rects(
		lot,
		all.map((index) => row(index, 0.14, 0.2)),
		"#3d62a0",
	);
	let gap = pitch(lot, Math.max(0.24, ideal * 0.45));
	let columns = Math.floor(width / gap);
	if (count * columns > 1500) return;
	let seams = all.flatMap((index) =>
		Array.from({ length: columns - 1 }, (_, column): Spot[] => [
			[x + ((column + 1) * width) / columns, y + (index + 0.08) * step],
			[x + ((column + 1) * width) / columns, y + (index + 0.68) * step],
		]),
	);
	lines(lot, seams, "rgba(190, 212, 238, 0.35)", 0.015);
}

/** A solar farm: rows of panels on grass either side of a track, with its inverter cabin. */
const SOLAR: Plan = {
	ground(lot) {
		ground(lot, "#b3c57e");
		patch(lot, 1.86, 0.12, 0.28, 3.88, "#cfc3a0");
		fence(lot, 0.12, 0.12, 3.76, 3.76);
		panels(lot, 0.3, 0.3, 1.45, 3.4, 0.56);
		panels(lot, 2.25, 0.3, 1.45, 2.8, 0.56);
	},
	solids: [slab(2.55, 3.25, 0.8, 0.42, 2, DECKS.white, 1)],
};

/** A large solar farm: sixteen fields of panels between service tracks, joined to a small substation. */
const SOLAR_PARK: Plan = {
	ground(lot) {
		ground(lot, "#b3c57e");
		fence(lot, 0.6, 0.6, 76.8, 76.8);
		for (let track of [1.2, 19.9, 38.6, 57.3, 76]) {
			patch(lot, track - 0.4, 0.8, 0.8, 76.4, "#cfc3a0");
			patch(lot, 0.8, track - 0.4, 76.4, 0.8, "#cfc3a0");
		}
		patch(lot, 38.2, 76, 0.8, 2, "#cfc3a0");
		for (let row = 0; row < 4; row++) {
			for (let column = 0; column < 4; column++) {
				let corner = row === 3 && column === 2;
				let x = 2.2 + column * 18.7;
				let y = 2.2 + row * 18.7;
				panels(lot, x, y, 8, corner ? 8.5 : 16.7, 1.1);
				panels(lot, x + 8.7, y, 8, corner ? 8.5 : 16.7, 1.1);
			}
		}
		patch(lot, 39.8, 68, 16.4, 7.2, GRAVEL);
		fence(lot, 39.8, 68, 16.4, 7.2);
	},
	solids: [
		transformer(42, 71, 2.2),
		transformer(46, 71, 2.2),
		slab(50.4, 69.4, 4.6, 2.4, 5, DECKS.white, 3),
		...[0, 1, 2, 3]
			.flatMap((row) =>
				[0, 1, 2, 3].map((column) =>
					slab(10.25 + column * 18.7, 10 + row * 18.7, 0.6, 1.4, 3, DECKS.white),
				),
			)
			.filter((_, index) => index !== 14),
	],
};

/** Diesel sets under one canopy: a fan at one end, an exhaust, and the fuel tank beside them. */
const GENERATOR: Plan = {
	ground(lot) {
		ground(lot, GRAVEL);
		patch(lot, 0.2, 0.2, 1.6, 1.6, APRON);
		fence(lot, 0.1, 0.1, 1.8, 1.8);
	},
	solids: [
		slab(0.32, 0.34, 0.48, 1.24, 3, { deck: "#d9a531", edge: "#9a7220" }),
		slab(0.94, 0.34, 0.48, 0.94, 3, { deck: "#d9a531", edge: "#9a7220" }),
		tank(1.5, 1.5, 0.24, 3, "#f0f1ee"),
	],
	over(lot) {
		for (let [x, y] of [
			[0.56, 1.32],
			[1.18, 1.03],
		] as const) {
			disc(lot, x, y, 0.17, "#f0f2f2");
			disc(lot, x, y, 0.14, "#4c565b");
			disc(lot, x, y, 0.04, "#cfd4d6");
			disc(lot, x, y - 0.75 + (x > 1 ? 0.24 : 0), 0.07, "#38322f");
		}
	},
};

/** A power transformer: its tank between two banks of cooling fins, with three bushings on top. */
function transformer(x: number, y: number, size: number): Solid {
	return {
		shape: { x, y, width: size, height: size * 0.72 },
		metres: 4,
		paint(lot) {
			patch(lot, x, y, size, size * 0.72, "#8f9c9f");
			patch(lot, x + size * 0.2, y, size * 0.6, size * 0.72, "#6b8a80");
			patch(lot, x + size * 0.2, y, size * 0.6, size * 0.12, "#8dab9f");
			if (size * lot.unit > 14) {
				let fins = [0.05, 0.1, 0.15, 0.85, 0.9, 0.95].map((at): Spot[] => [
					[x + size * at, y + size * 0.05],
					[x + size * at, y + size * 0.67],
				]);
				lines(lot, fins, "#56646a", size * 0.018);
			}
			for (let at of [0.33, 0.5, 0.67]) {
				disc(lot, x + size * at, y + size * 0.32, size * 0.065, "#b5573f");
				disc(lot, x + size * at, y + size * 0.32, size * 0.03, "#f3e3da");
			}
		},
	};
}

/** Wires strung between spots, over their own shade on the ground. */
function wires(lot: Lot, runs: ReadonlyArray<ReadonlyArray<Spot>>, width: number) {
	lines(
		lot,
		runs.map((run) => awayFromSun(lot, run, 0.12)),
		"rgba(30, 34, 36, 0.28)",
		width,
	);
	lines(lot, runs, CONDUCTOR, width);
}

/** A pylon from above: a braced square with the arms its wires hang from. */
function pylon(lot: Lot, x: number, y: number, size: number) {
	let half = size / 2;
	let frame: Spot[][] = [
		[
			[x - half, y - half],
			[x + half, y - half],
			[x + half, y + half],
			[x - half, y + half],
			[x - half, y - half],
			[x + half, y + half],
		],
		[
			[x + half, y - half],
			[x - half, y + half],
		],
		[
			[x - size * 1.15, y],
			[x + size * 1.15, y],
		],
	];
	lines(
		lot,
		frame.map((run) => awayFromSun(lot, run, size * 0.35)),
		"rgba(30, 34, 36, 0.3)",
		size * 0.09,
	);
	lines(lot, frame, "#5d696f", size * 0.09, 1.2);
}

/**
 * A switchyard: `bays` lines crossing from a pylon at the back, over gantries and busbars, down to a row of
 * transformers. `x`,`y` is its corner and everything in it scales with a bay's width.
 */
function switchyard(lot: Lot, x: number, y: number, bays: number, bay: number, depth: number) {
	let width = bays * bay;
	let gantries = [0.12, 0.5, 0.88].map((share) => y + depth * share);
	let beams = gantries.map((at): Spot[] => [
		[x, at],
		[x + width, at],
	]);
	lines(
		lot,
		beams.map((run) => awayFromSun(lot, run, 0.16)),
		"rgba(30, 34, 36, 0.28)",
		0.09,
	);
	let phases = bay * lot.unit > 26 ? [0.25, 0.5, 0.75] : [0.5];
	let drops = Array.from({ length: bays }, (_, index) =>
		phases.map((phase): Spot[] => [
			[x + (index + phase) * bay, y],
			[x + (index + phase) * bay, y + depth],
		]),
	).flat();
	wires(lot, drops, 0.035);
	let bars = [0.26, 0.32, 0.38].map((share): Spot[] => [
		[x + bay * 0.1, y + depth * share],
		[x + width - bay * 0.1, y + depth * share],
	]);
	wires(lot, bars, 0.06);
	lines(lot, beams, "#6d797f", 0.1, 1.5);
	for (let index = 0; index <= bays; index++) {
		for (let at of gantries) patch(lot, x + index * bay - 0.09, at - 0.09, 0.18, 0.18, "#4c585e");
	}
	for (let index = 0; index < bays; index++) {
		for (let phase of phases) {
			let left = x + (index + phase) * bay;
			patch(lot, left - 0.07, y + depth * 0.62, 0.14, depth * 0.12, "#b5573f");
			disc(lot, left, y + depth * 0.68, 0.05, "#f3e3da");
		}
	}
}

/** A small grid contract: one line in, one transformer and the control room. */
const GRID_SMALL: Plan = {
	ground(lot) {
		ground(lot, YARD);
		patch(lot, 0.2, 0.2, 3.6, 3.6, GRAVEL);
		patch(lot, 2.55, 2.4, 0.7, 1.6, APRON);
		fence(lot, 0.2, 0.2, 3.6, 3.6);
	},
	solids: [transformer(0.6, 2.55, 1.35), slab(2.45, 2.35, 1.1, 0.8, 4, DECKS.brick, 1)],
	over(lot) {
		switchyard(lot, 0.5, 0.45, 2, 1.5, 1.95);
	},
};

/** A medium grid contract: four bays under one line, two transformers. */
const GRID_MEDIUM: Plan = {
	ground(lot) {
		ground(lot, YARD);
		patch(lot, 0.3, 0.3, 7.4, 7.4, GRAVEL);
		patch(lot, 0.3, 6.75, 7.4, 0.6, APRON);
		patch(lot, 5.6, 6.8, 0.8, 1.2, APRON);
		fence(lot, 0.3, 0.3, 7.4, 7.4);
	},
	solids: [
		transformer(0.8, 5.1, 1.7),
		transformer(3.1, 5.1, 1.7),
		slab(5.35, 5.05, 1.9, 1.2, 4, DECKS.brick, 2),
	],
	over(lot) {
		let into = [0.4, 1.25, 2.1].flatMap((offset): Spot[][] => [
			[
				[1.6 + offset * 0.6, 0],
				[1.6 + offset * 0.6, 1.8],
			],
			[
				[5.1 + offset * 0.6, 0],
				[5.1 + offset * 0.6, 1.8],
			],
		]);
		wires(lot, into, 0.035);
		pylon(lot, 2.35, 0.95, 0.65);
		pylon(lot, 5.85, 0.95, 0.65);
		switchyard(lot, 0.8, 1.7, 4, 1.6, 3.1);
	},
};

/** A large grid contract: two switchyards back to back round a row of four transformers. */
const GRID_LARGE: Plan = {
	ground(lot) {
		ground(lot, YARD);
		patch(lot, 0.5, 0.5, 14, 14, GRAVEL);
		patch(lot, 0.5, 12.4, 14, 0.8, APRON);
		patch(lot, 9.6, 12.4, 1, 2.6, APRON);
		fence(lot, 0.5, 0.5, 14, 14);
	},
	solids: [
		transformer(1.2, 6.7, 2.2),
		transformer(4.6, 6.7, 2.2),
		transformer(8, 6.7, 2.2),
		transformer(11.4, 6.7, 2.2),
		slab(10.9, 9.7, 2.8, 2, 5, DECKS.brick, 3),
		slab(11.4, 13.4, 2.2, 0.75, 4, DECKS.white, 1),
	],
	over(lot) {
		let into = [2.75, 7.5, 12.25].flatMap((x) =>
			[-0.5, 0, 0.5].map((offset): Spot[] => [
				[x + offset, 0],
				[x + offset, 2.6],
			]),
		);
		wires(lot, into, 0.04);
		for (let x of [2.75, 7.5, 12.25]) pylon(lot, x, 1.35, 0.95);
		switchyard(lot, 1, 2.4, 6, 2.17, 3.9);
		switchyard(lot, 1, 9, 4, 2.2, 3.1);
	},
};

/** A gas turbine's hall end on: the air filter house at one end and the exhaust at the other. */
function turbine(x: number, y: number, width: number, height: number): Solid[] {
	return [
		hall(x, y + height * 0.24, width, height * 0.76, 12, ROOFS.steel, 2),
		{
			shape: { x: x + width * 0.08, y, width: width * 0.84, height: height * 0.24 },
			metres: 16,
			paint(lot) {
				patch(lot, x + width * 0.08, y, width * 0.84, height * 0.24, "#7f95a3");
				let vanes = Array.from({ length: 6 }, (_, index): Spot[] => [
					[x + width * (0.16 + index * 0.136), y + height * 0.03],
					[x + width * (0.16 + index * 0.136), y + height * 0.21],
				]);
				lines(lot, vanes, "#b9c7d0", width * 0.03);
			},
		},
	];
}

/** Gas mains: yellow, so they read apart from water and steam. */
function gas(lot: Lot, runs: ReadonlyArray<ReadonlyArray<Spot>>, width: number) {
	lines(
		lot,
		runs.map((run) => awayFromSun(lot, run, width * 0.5)),
		"rgba(30, 34, 36, 0.25)",
		width,
	);
	lines(lot, runs, "#e6bd3f", width, 1.5);
}

/** A gas turbine station: two turbines, each under its chimney, coolers, a fuel tank and a switchyard. */
const GAS_TURBINE: Plan = {
	ground(lot) {
		ground(lot, YARD);
		patch(lot, 0.4, 0.4, 11.2, 11.2, GRAVEL, 0.2);
		patch(lot, 0.4, 8.6, 11.2, 0.8, APRON);
		patch(lot, 5.6, 8.6, 0.9, 3.4, APRON);
		fence(lot, 0.4, 0.4, 11.2, 11.2);
		gas(
			lot,
			[
				[
					[1.2, 10.7],
					[1.2, 9.9],
					[0.8, 9.9],
					[0.8, 7.9],
					[6.4, 7.9],
				],
				[
					[2.4, 7.9],
					[2.4, 7.2],
				],
				[
					[6.4, 7.9],
					[6.4, 7.2],
				],
			],
			0.14,
		);
	},
	solids: [
		...turbine(1.3, 3, 2.3, 4.3),
		...turbine(5.2, 3, 2.3, 4.3),
		chimney(2.45, 1.75, 0.62, 45),
		chimney(6.35, 1.75, 0.62, 45),
		fans(8.7, 5.3, 2.1, 2.8, 5, 2, 3),
		tank(2.6, 10.4, 0.8, 9, "#f0f1ee"),
		slab(7.3, 9.9, 2.8, 1.2, 5, DECKS.brick, 3),
		transformer(8.8, 3.3, 1.7),
	],
	over(lot) {
		ring(lot, 2.6, 10.4, 0.98, "#a9aaa2", 0.06);
		switchyard(lot, 8.4, 0.8, 2, 1.35, 2.3);
	},
};

/** The boiler behind a turbine: a tall ribbed block carrying the exhaust to its chimney. */
function boiler(x: number, y: number, width: number, height: number): Solid {
	return {
		shape: { x, y, width, height },
		metres: 28,
		towers: true,
		paint(lot) {
			let box = place(lot, x, y, width, height);
			lot.context.fillStyle = "#9aa3a8";
			lot.context.fillRect(box.x, box.y, box.width, box.height);
			let ribs = Array.from({ length: 5 }, (_, index): Spot[] => [
				[x, y + (height * (index + 0.5)) / 5],
				[x + width, y + (height * (index + 0.5)) / 5],
			]);
			lines(lot, ribs, "#c3cacd", height * 0.06);
			lines(
				lot,
				[
					[
						[x + width / 2, y],
						[x + width / 2, y + height],
					],
				],
				"#e2dccb",
				width * 0.16,
			);
		},
	};
}

/** The combined-cycle plant: turbines, boilers and chimneys in three trains, one steam hall, its cooling. */
const COMBINED_CYCLE: Plan = {
	ground(lot) {
		ground(lot, YARD);
		patch(lot, 0.8, 0.8, 30.4, 30.4, GRAVEL, 0.5);
		patch(lot, 1.6, 22.6, 28.8, 1.2, APRON);
		patch(lot, 19.4, 1.6, 1.2, 21, APRON);
		patch(lot, 15, 22.6, 1.4, 9.4, APRON);
		patch(lot, 1.6, 24.6, 12.6, 5.8, "#b5cc82", 0.4);
		fence(lot, 0.8, 0.8, 30.4, 30.4);
		gas(
			lot,
			[
				[
					[1.4, 30],
					[1.4, 21.7],
					[15.8, 21.7],
				],
				...[4, 9.9, 15.8].map((x): Spot[] => [
					[x, 21.7],
					[x, 20.4],
				]),
			],
			0.3,
		);
	},
	solids: [
		...[2.2, 8.1, 14].flatMap((x) => [
			...turbine(x, 13.4, 3.6, 7.2),
			boiler(x + 0.3, 6.6, 3, 6),
			chimney(x + 1.8, 4.2, 1, 65),
		]),
		hall(21.6, 12.6, 8.2, 9, 24, ROOFS.blue, 5),
		fans(21.6, 2.2, 8.4, 8.8, 14, 4, 4),
		tank(4.6, 27.4, 1.9, 14, "#f0f1ee"),
		tank(9.6, 27.4, 1.9, 14, "#f0f1ee"),
		slab(17.2, 24.8, 3.4, 4.4, 9, DECKS.brick, 2),
		transformer(22.2, 28.4, 2.2),
		transformer(26, 28.4, 2.2),
	],
	over(lot) {
		for (let x of [4.6, 9.6]) ring(lot, x, 27.4, 2.3, "#a9aaa2", 0.12);
		lines(
			lot,
			[
				[
					[17.3, 10.2],
					[20, 10.2],
					[20, 16],
					[21.6, 16],
				],
				[
					[25.7, 11],
					[25.7, 12.6],
				],
			],
			"#dfe4e6",
			0.5,
		);
		switchyard(lot, 21.8, 24.2, 4, 2, 4);
		parking(lot, 16.9, 29.8, 12, "staff");
		grove(
			lot,
			[
				[12.4, 25.6],
				[13.1, 26.9],
				[12.5, 28.3],
				[13.2, 29.5],
			],
			0.5,
		);
	},
};

/** Every power plant and grid contract, by type. */
export const POWER_PLANS: Readonly<Record<string, Plan>> = {
	generator: GENERATOR,
	solar: SOLAR,
	solarPark: SOLAR_PARK,
	gridContractSmall: GRID_SMALL,
	gridContractMedium: GRID_MEDIUM,
	gridContractLarge: GRID_LARGE,
	gasTurbine: GAS_TURBINE,
	combinedCyclePlant: COMBINED_CYCLE,
};
