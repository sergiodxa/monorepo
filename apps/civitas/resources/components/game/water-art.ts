/**
 * Water and sewage works from above. Sewage plants show open round clarifiers and brown aeration lanes,
 * drinking-water works rows of clear blue filter beds, stores a closed pale tank, and works on a bank a quay
 * with the river inside it, so no two of them read alike.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Lot, Plan, Solid, Spot } from "./lot";

import { YARD } from "./drawing";
import {
	DECKS,
	ROOFS,
	awayFromSun,
	disc,
	fence,
	ground,
	grove,
	hall,
	lines,
	litter,
	noise,
	outline,
	parking,
	patch,
	pick,
	pitch,
	polygon,
	skip,
	slab,
	tank,
} from "./lot";

/** Concrete aprons and tank walls. */
const CONCRETE = "#d2d5d3";

/** The service roads inside a works. */
const SERVICE = "#b4b8b8";

/** Water by what is in it, from raw sewage to a clean filter bed. */
const WATERS = {
	raw: "#6d6a4c",
	aerated: "#8b8360",
	settled: "#5f8a86",
	clean: "#4f9fd0",
	pale: "#8cc6e6",
} as const;

/** Pipes laid over ground. */
const PIPE = "#5f8fae";

/** An open round clarifier: its wall, a weir ring, the water, and the bridge that turns over it. */
function clarifier(x: number, y: number, radius: number, water: string): Solid {
	return {
		shape: { x, y, radius },
		metres: 2,
		paint(lot) {
			disc(lot, x, y, radius, "#e4e6e3");
			disc(lot, x, y, radius * 0.9, "#8f9a98");
			disc(lot, x, y, radius * 0.86, water);
			let [lit] = awayFromSun(lot, [[x, y]], radius * 0.16) as [Spot];
			disc(lot, lit[0], lit[1], radius * 0.6, "rgba(255, 255, 255, 0.1)");
			let turn = (pick(lot, 12, `bridge-${x}-${y}`) / 12) * Math.PI * 2;
			let arm: Spot[] = [
				[x, y],
				[x + Math.cos(turn) * radius * 0.95, y + Math.sin(turn) * radius * 0.95],
			];
			lines(lot, [arm], "#eceeec", radius * 0.13);
			if (lot.detailed) lines(lot, [arm], "#9aa3a3", radius * 0.03);
			disc(lot, x, y, radius * 0.17, "#eceeec");
			disc(lot, x, y, radius * 0.09, "#8d9696");
		},
	};
}

/**
 * Open rectangular tanks side by side: `lanes` strips of water between walls, bubbling when air is blown
 * through them.
 */
function lanes(
	x: number,
	y: number,
	width: number,
	height: number,
	count: number,
	water: string,
	bubbling = false,
): Solid {
	return {
		shape: { x, y, width, height },
		metres: 2,
		paint(lot) {
			patch(lot, x, y, width, height, "#e1e3e0");
			let wall = Math.min(0.1, (height / count) * 0.14);
			let lane = (height - wall * (count + 1)) / count;
			for (let index = 0; index < count; index++) {
				let top = y + wall + index * (lane + wall);
				patch(lot, x + wall, top, width - wall * 2, lane, water);
				patch(lot, x + wall, top, width - wall * 2, lane * 0.14, "rgba(20, 30, 30, 0.22)");
				if (!bubbling || lane * lot.unit < 4) continue;
				let next = noise(lot, `air-${x}-${y}-${index}`);
				let step = pitch(lot, lane * 0.42);
				let dots = Math.min(60, Math.floor((width - wall * 4) / step));
				for (let dot = 0; dot < dots; dot++) {
					disc(
						lot,
						x + wall * 2 + (dot + 0.5) * step,
						top + lane * (0.35 + next() * 0.35),
						lane * (0.1 + next() * 0.09),
						"rgba(244, 241, 222, 0.5)",
					);
				}
			}
		},
	};
}

/** A grid of filter beds, clear blue between white walks, with a covered gallery along the middle. */
function beds(
	x: number,
	y: number,
	width: number,
	height: number,
	columns: number,
	rows: number,
): Solid {
	return {
		shape: { x, y, width, height },
		metres: 3,
		paint(lot) {
			patch(lot, x, y, width, height, "#eef0ee");
			let gap = Math.min(0.12, (width / columns) * 0.12);
			let across = (width - gap * (columns + 1)) / columns;
			let down = (height - gap * (rows + 1)) / rows;
			for (let row = 0; row < rows; row++) {
				for (let column = 0; column < columns; column++) {
					let left = x + gap + column * (across + gap);
					let top = y + gap + row * (down + gap);
					let washing = pick(lot, 9, `bed-${x}-${y}-${row}-${column}`) === 0;
					patch(lot, left, top, across, down, washing ? WATERS.pale : WATERS.clean);
					patch(lot, left, top, across, down * 0.12, "rgba(16, 44, 70, 0.3)");
					if (lot.detailed && down * lot.unit > 9) {
						patch(lot, left + across * 0.45, top, across * 0.1, down, "rgba(238, 240, 238, 0.75)");
					}
				}
			}
		},
	};
}

/** An egg-white digester dome with the pipe that takes its gas. */
function digester(x: number, y: number, radius: number): Solid {
	return tank(x, y, radius, 12, "#dfd8c4");
}

/** Pipes along the ground, with a lighter line on top once they are wide enough to have one. */
function pipes(lot: Lot, runs: ReadonlyArray<ReadonlyArray<Spot>>, width: number, color = PIPE) {
	let cast = runs.map((run) => awayFromSun(lot, run, width * 0.4));
	lines(lot, cast, "rgba(20, 28, 34, 0.25)", width, 1.5);
	lines(lot, runs, color, width, 1.5);
	if (width * lot.unit > 4) lines(lot, runs, "rgba(255, 255, 255, 0.35)", width * 0.25);
}

/** A quay along the front of the lot with the river let into it, `depth` tiles deep. */
function quay(lot: Lot, depth: number) {
	let { width, height } = lot;
	ground(lot, YARD);
	patch(lot, 0, height - depth - 0.22, width, 0.22, CONCRETE);
	patch(lot, 0, height - depth, width, depth, lot.water);
	patch(lot, 0, height - depth, width, 0.08, "rgba(14, 36, 60, 0.35)");
	patch(lot, 0, height - depth, 0.08, depth, CONCRETE);
	patch(lot, width - 0.08, height - depth, 0.08, depth, CONCRETE);
	if (!lot.detailed) return;
	let next = noise(lot, "ripples");
	let ripples = Array.from({ length: Math.round(width * 4) }, (): Spot[] => {
		let x = 0.12 + next() * (width - 0.54);
		let y = height - depth * (0.1 + next() * 0.7);
		return [
			[x, y],
			[x + 0.14 + next() * 0.16, y],
		];
	});
	lines(lot, ripples, "rgba(255, 255, 255, 0.28)", 0.02);
}

/** A well: its small pump house and the capped wellhead beside it, on grass. */
const WELL: Plan = {
	ground(lot) {
		ground(lot, YARD);
		patch(lot, 0.1, 0.54, 0.8, 0.36, CONCRETE, 0.04);
		pipes(
			lot,
			[
				[
					[0.7, 0.72],
					[0.38, 0.72],
					[0.38, 0.4],
				],
			],
			0.07,
		);
	},
	solids: [hall(0.16, 0.14, 0.46, 0.34, 3, ROOFS.brick)],
	over(lot) {
		disc(lot, 0.7, 0.72, 0.13, "#7d888d");
		disc(lot, 0.7, 0.72, 0.09, PIPE);
		disc(lot, 0.7, 0.72, 0.035, "#e9eef0");
	},
};

/** Where a well field's wells stand. */
const WELLHEADS: ReadonlyArray<Spot> = [
	[0.65, 0.7],
	[2, 0.55],
	[3.35, 0.7],
	[0.65, 2.35],
	[3.35, 2.35],
];

/** A well field: wells spread over a meadow, each piped to one pump house. */
const WELL_FIELD: Plan = {
	ground(lot) {
		ground(lot, YARD);
		fence(lot, 0.1, 0.1, 3.8, 3.8);
		patch(lot, 1.75, 3.2, 0.5, 0.8, CONCRETE);
		pipes(
			lot,
			WELLHEADS.map(([x, y]): Spot[] => [
				[x, y],
				[x, 1.55],
				[2, 1.55],
				[2, 2.4],
			]),
			0.09,
		);
		grove(
			lot,
			[
				[0.6, 3.4],
				[1.05, 3.55],
				[3.45, 3.45],
			],
			0.24,
		);
	},
	solids: [hall(1.4, 2.25, 1.2, 0.95, 5, ROOFS.brick)],
	over(lot) {
		for (let [x, y] of WELLHEADS) {
			patch(lot, x - 0.24, y - 0.24, 0.48, 0.48, CONCRETE, 0.05);
			disc(lot, x, y, 0.16, "#7d888d");
			disc(lot, x, y, 0.11, PIPE);
			disc(lot, x, y, 0.04, "#e9eef0");
		}
	},
};

/** A river pump: its house on the quay and two intake pipes reaching into the water. */
const WATER_PUMP: Plan = {
	ground(lot) {
		quay(lot, 0.62);
		patch(lot, 0.2, 0.75, 1.6, 0.5, CONCRETE);
	},
	solids: [hall(0.35, 0.22, 1.3, 0.7, 5, ROOFS.blue)],
	over(lot) {
		pipes(
			lot,
			[0.68, 1.32].map((x): Spot[] => [
				[x, 0.92],
				[x, 1.68],
			]),
			0.15,
		);
		for (let x of [0.68, 1.32]) {
			patch(lot, x - 0.17, 1.58, 0.34, 0.24, "#59666c");
			patch(lot, x - 0.12, 1.62, 0.24, 0.16, "#8b989d");
		}
	},
};

/** An outfall: a concrete head on the bank, the dark mouth of the pipe and what it spills. */
const OUTFALL: Plan = {
	ground(lot) {
		quay(lot, 0.95);
		polygon(
			lot,
			[
				[0.72, 1.05],
				[1.28, 1.05],
				[1.62, 2],
				[0.38, 2],
			],
			"rgba(110, 98, 58, 0.55)",
		);
		polygon(
			lot,
			[
				[0.82, 1.05],
				[1.18, 1.05],
				[1.34, 1.72],
				[0.66, 1.72],
			],
			"rgba(92, 80, 44, 0.65)",
		);
		patch(lot, 0.72, 0, 0.56, 0.7, "#c2b490");
	},
	solids: [],
	over(lot) {
		pipes(
			lot,
			[
				[
					[1, 0],
					[1, 0.78],
				],
			],
			0.34,
			"#8a8478",
		);
		polygon(
			lot,
			[
				[0.5, 0.7],
				[1.5, 0.7],
				[1.72, 1.2],
				[1.52, 1.2],
				[1.34, 0.95],
				[0.66, 0.95],
				[0.48, 1.2],
				[0.28, 1.2],
			],
			"#dadcd8",
		);
		patch(lot, 0.76, 0.86, 0.48, 0.2, "#2f2c26", 0.06);
		if (lot.detailed) {
			lines(
				lot,
				[
					[
						[0.5, 0.72],
						[1.5, 0.72],
					],
				],
				"#a3a8a5",
				0.04,
			);
		}
	},
};

/** A rubbish barrier: an orange boom slanting across the water to a belt that lifts the catch ashore. */
const BARRIER: Plan = {
	ground(lot) {
		quay(lot, 1.15);
		patch(lot, 1.02, 0.1, 0.88, 0.6, CONCRETE);
	},
	solids: [slab(0.2, 0.14, 0.52, 0.42, 3, DECKS.white)],
	over(lot) {
		let catching = { x: 1.12, y: 1.18, radiusX: 0.42, radiusY: 0.22, salt: "caught" };
		litter(lot, catching, 130, 0.07, ["#f0ede4", "#c9a46b", "#d8e4ea", "#4f7a3f", "#b9574a"]);
		let boom: Spot[] = Array.from({ length: 9 }, (_, index): Spot => {
			let along = index / 8;
			return [0.12 + along * 1.42, 1.86 - along * 0.42 - Math.sin(along * Math.PI) * -0.08];
		});
		lines(lot, [boom], "rgba(14, 36, 60, 0.35)", 0.15);
		lines(lot, [boom], "#e8742c", 0.1, 2);
		if (lot.detailed) for (let [x, y] of boom) disc(lot, x, y, 0.07, "#f6b23c");
		pipes(
			lot,
			[
				[
					[1.55, 1.42],
					[1.55, 0.5],
				],
			],
			0.24,
			"#4c565b",
		);
		skip(lot, 1.2, 0.18, "#4d86ab", 0.62, 0.32);
	},
};

/** An aeration barge moored at the quay, its rotors whipping the water white. */
const AERATOR: Plan = {
	ground(lot) {
		quay(lot, 1.5);
		for (let x of [0.5, 1.5]) {
			disc(lot, x, 1.22, 0.42, "rgba(255, 255, 255, 0.28)");
			disc(lot, x, 1.22, 0.32, "rgba(255, 255, 255, 0.5)");
			disc(lot, x, 1.22, 0.2, "rgba(255, 255, 255, 0.85)");
		}
	},
	solids: [],
	over(lot) {
		patch(lot, 0.76, 0.76, 0.56, 1.02, "rgba(14, 36, 60, 0.35)", 0.08);
		patch(lot, 0.72, 0.72, 0.56, 1.02, "#d9a531", 0.08);
		patch(lot, 0.8, 0.8, 0.4, 0.86, "#eef0ee", 0.04);
		patch(lot, 0.86, 1.34, 0.28, 0.24, "#5f7480");
		lines(
			lot,
			[
				[
					[0.5, 1.22],
					[1.5, 1.22],
				],
				[
					[1, 0.3],
					[1, 0.75],
				],
			],
			"#6a757a",
			0.07,
		);
		for (let x of [0.5, 1.5]) disc(lot, x, 1.22, 0.09, "#4c565b");
	},
};

/** A lift station: a small brick house beside the round lids of the well it pumps from. */
const LIFT_STATION: Plan = {
	ground(lot) {
		ground(lot, YARD);
		patch(lot, 0.18, 0.18, 1.64, 1.64, CONCRETE, 0.08);
		patch(lot, 0.8, 1.8, 0.4, 0.2, CONCRETE);
		fence(lot, 0.18, 0.18, 1.64, 1.64);
	},
	solids: [slab(0.34, 0.34, 0.72, 1.1, 4, DECKS.brick, 1)],
	over(lot) {
		pipes(
			lot,
			[
				[
					[1.06, 0.68],
					[1.42, 0.68],
					[1.42, 1.3],
				],
			],
			0.1,
			"#8a8478",
		);
		for (let y of [0.66, 1.32]) {
			disc(lot, 1.42, y, 0.23, "#9aa3a3");
			disc(lot, 1.42, y, 0.19, "#6b7476");
			disc(lot, 1.42, y, 0.07, "#c3cac9");
		}
	},
};

/** One lagoon behind its earth bank, its water lighter toward the sun. */
function lagoon(lot: Lot, x: number, y: number, width: number, height: number, water: string) {
	let [[shadeX, shadeY]] = awayFromSun(lot, [[x, y]], 0.08) as [Spot];
	patch(lot, shadeX, shadeY, width, height, "#8b9a58", 0.7);
	patch(lot, x, y, width, height, "#cdbf95", 0.7);
	patch(lot, x + 0.28, y + 0.28, width - 0.56, height - 0.56, "#6f7350", 0.5);
	patch(lot, x + 0.36, y + 0.36, width - 0.64, height - 0.64, water, 0.45);
	let glints = Array.from({ length: 5 }, (_, index): Spot[] => {
		let top = y + 0.8 + ((height - 1.6) * index) / 4;
		let left = x + 0.8 + ((index * 5) % 3) * width * 0.16;
		return [
			[left, top],
			[left + width * 0.24, top],
		];
	});
	if (lot.detailed) lines(lot, glints, "rgba(255, 255, 255, 0.16)", 0.05);
}

/** Sewage lagoons: wide shallow ponds in a row, brown where sewage arrives and green where it leaves. */
const LAGOONS: Plan = {
	ground(lot) {
		ground(lot, "#a5bb70");
		patch(lot, 5.72, 0.3, 0.56, 11.7, "#cbbd98");
		lagoon(lot, 0.45, 0.45, 5, 5.2, WATERS.raw);
		lagoon(lot, 0.45, 6.1, 5, 5.4, "#75804f");
		lagoon(lot, 6.55, 0.45, 5, 7.5, "#5f8a5c");
		lagoon(lot, 6.55, 8.4, 5, 1.75, "#5b948a");
		pipes(
			lot,
			[
				[
					[2.95, 5.45],
					[2.95, 6.35],
				],
				[
					[5.2, 7.2],
					[6.8, 7.2],
				],
				[
					[9, 7.75],
					[9, 8.65],
				],
			],
			0.14,
			"#8a8478",
		);
		grove(
			lot,
			[
				[8.8, 10.95],
				[9.6, 11.2],
				[10.5, 10.9],
				[11.3, 11.25],
			],
			0.32,
		);
	},
	solids: [hall(6.7, 10.55, 1.2, 0.85, 3, ROOFS.brick)],
};

/** The small sewage plant: one clarifier, one bubbling tank and the blower house. */
const TREATMENT_SMALL: Plan = {
	ground(lot) {
		ground(lot, YARD);
		patch(lot, 0.25, 0.25, 3.5, 3.5, SERVICE, 0.1);
		patch(lot, 1.75, 3.7, 0.6, 0.3, SERVICE);
		fence(lot, 0.12, 0.12, 3.76, 3.76);
		pipes(
			lot,
			[
				[
					[1.3, 1.4],
					[1.3, 2.7],
				],
			],
			0.12,
			"#8a8478",
		);
	},
	solids: [
		clarifier(2.72, 2.52, 0.95, WATERS.settled),
		lanes(0.45, 0.45, 3.1, 0.95, 2, WATERS.aerated, true),
		slab(0.45, 2.35, 1, 1.1, 4, DECKS.brick, 1),
	],
};

/** The sewage plant: two raw clarifiers, a bank of aeration lanes, two final ones and the digesters. */
const TREATMENT: Plan = {
	ground(lot) {
		ground(lot, YARD);
		patch(lot, 0.3, 0.3, 7.4, 7.4, SERVICE, 0.2);
		patch(lot, 3.7, 7.6, 0.7, 0.4, SERVICE);
		fence(lot, 0.15, 0.15, 7.7, 7.7);
		pipes(
			lot,
			[
				[
					[1.55, 1.6],
					[1.55, 6.2],
				],
				[
					[3.8, 1.6],
					[3.8, 6.2],
				],
			],
			0.16,
			"#8a8478",
		);
		grove(
			lot,
			[
				[5.6, 7.35],
				[6.35, 7.4],
				[7.1, 7.32],
			],
			0.24,
		);
	},
	solids: [
		clarifier(1.55, 1.55, 1, WATERS.raw),
		clarifier(3.8, 1.55, 1, WATERS.raw),
		lanes(0.55, 2.9, 4.4, 1.9, 4, WATERS.aerated, true),
		clarifier(1.55, 6.2, 1.05, WATERS.settled),
		clarifier(3.8, 6.2, 1.05, WATERS.settled),
		slab(5.45, 5, 1.95, 1.5, 6, DECKS.brick, 2),
		digester(6.45, 1.35, 0.8),
		digester(6.45, 3.3, 0.8),
	],
};

/** The large sewage plant: whole ranks of tanks, raw to clear from the back to the front. */
const TREATMENT_LARGE: Plan = {
	ground(lot) {
		ground(lot, YARD);
		patch(lot, 0.4, 0.4, 15.2, 15.2, SERVICE, 0.3);
		patch(lot, 0.8, 0.8, 11, 14.4, "#b5cc82", 0.2);
		patch(lot, 0.8, 4.05, 11, 0.4, SERVICE);
		patch(lot, 0.8, 9.05, 11, 0.4, SERVICE);
		patch(lot, 7.6, 15.4, 0.9, 0.6, SERVICE);
		fence(lot, 0.2, 0.2, 15.6, 15.6);
		pipes(
			lot,
			[
				[
					[2.4, 2.4],
					[10.3, 2.4],
				],
				[
					[6.3, 2.4],
					[6.3, 5],
				],
				[
					[6.3, 8.6],
					[6.3, 13.5],
				],
				[
					[2.4, 11],
					[10.3, 11],
				],
				[
					[2.4, 13.6],
					[10.3, 13.6],
				],
			],
			0.2,
			"#8a8478",
		);
	},
	solids: [
		...[2.4, 6.3, 10.2].map((x) => clarifier(x, 2.4, 1.4, WATERS.raw)),
		lanes(1.1, 4.75, 4.95, 4, 5, WATERS.aerated, true),
		lanes(6.55, 4.75, 4.95, 4, 5, WATERS.aerated, true),
		...[2.35, 6.3, 10.25].flatMap((x) => [
			clarifier(x, 11, 1.25, WATERS.settled),
			clarifier(x, 13.75, 1.25, WATERS.settled),
		]),
		hall(12.5, 8.2, 2.7, 2.2, 9, ROOFS.blue, 3),
		slab(12.5, 11.1, 2.7, 1.6, 7, DECKS.brick, 3),
		...[1.7, 4.1, 6.5].map((y) => digester(13.85, y, 1)),
	],
	over(lot) {
		parking(lot, 12.6, 13.6, 8, "staff");
		grove(
			lot,
			[
				[12.8, 14.85],
				[13.7, 14.95],
				[14.6, 14.85],
			],
			0.32,
		);
	},
};

/** Pretreatment at the estuary: screen halls, long grit channels and the great pipe out to sea. */
const PRETREATMENT: Plan = {
	ground(lot) {
		ground(lot, YARD);
		patch(lot, 0.7, 0.7, 28.6, 22.6, SERVICE, 0.4);
		patch(lot, 1.5, 1.5, 27, 21, "#b5cc82", 0.3);
		patch(lot, 1.5, 6.6, 27, 0.8, SERVICE);
		patch(lot, 1.5, 16.6, 27, 0.8, SERVICE);
		patch(lot, 0, 25.2, 30, 0.5, CONCRETE);
		patch(lot, 0, 25.7, 30, 4.3, lot.water);
		patch(lot, 0, 25.7, 30, 0.2, "rgba(14, 36, 60, 0.35)");
		polygon(
			lot,
			[
				[13.6, 28.3],
				[16.4, 28.3],
				[18.4, 30],
				[11.6, 30],
			],
			"rgba(110, 98, 58, 0.45)",
		);
		pipes(
			lot,
			[
				[
					[6.5, 6],
					[6.5, 8.5],
				],
				[
					[15, 6],
					[15, 8.5],
				],
				[
					[23.5, 6],
					[23.5, 8.5],
				],
				[
					[2.35, 16],
					[2.35, 23.8],
					[15, 23.8],
				],
				[
					[27.55, 16],
					[27.55, 23.8],
					[15, 23.8],
				],
			],
			0.4,
			"#8a8478",
		);
	},
	solids: [
		lanes(2.2, 8.1, 8.1, 8, 6, WATERS.raw),
		lanes(10.95, 8.1, 8.1, 8, 6, WATERS.raw),
		lanes(19.7, 8.1, 8.1, 8, 6, WATERS.raw),
		slab(20, 18.4, 7, 3, 8, DECKS.brick, 5),
		hall(10.6, 18.1, 8.2, 3.6, 14, ROOFS.blue, 7),
		hall(2.6, 2.2, 7.6, 3.6, 12, ROOFS.green, 6),
		hall(11.2, 2.2, 7.6, 3.6, 12, ROOFS.green, 6),
		hall(19.8, 2.2, 7.6, 3.6, 12, ROOFS.green, 6),
		tank(4, 20, 1.35, 10, "#dfd8c4"),
		tank(7.6, 20, 1.35, 10, "#dfd8c4"),
	],
	over(lot) {
		pipes(
			lot,
			[
				[
					[15, 21.7],
					[15, 28.4],
				],
			],
			1,
			"#8a8478",
		);
		patch(lot, 13.9, 24.7, 2.2, 1.3, CONCRETE);
		patch(lot, 14.3, 28.1, 1.4, 0.4, "#2f2c26", 0.1);
		parking(lot, 20.2, 21.7, 16, "staff");
	},
};

/** A closed store of drinking water: one great pale tank on a lawn, with its valve house. */
const WATER_TANK: Plan = {
	ground(lot) {
		ground(lot, YARD);
		fence(lot, 0.12, 0.12, 3.76, 3.76);
		disc(lot, 1.85, 1.75, 1.55, CONCRETE);
		patch(lot, 2.95, 3.1, 0.55, 0.9, CONCRETE);
		pipes(
			lot,
			[
				[
					[1.85, 1.75],
					[3.2, 3.1],
				],
			],
			0.16,
		);
		grove(
			lot,
			[
				[0.55, 3.4],
				[1.1, 3.55],
				[3.5, 0.55],
			],
			0.24,
		);
	},
	solids: [slab(2.85, 2.8, 0.75, 0.6, 3, DECKS.brick), tank(1.85, 1.75, 1.38, 9)],
	over(lot) {
		if (!lot.detailed) return;
		let stair: Spot[] = Array.from({ length: 9 }, (_, index): Spot => {
			let turn = 2.1 + index * 0.11;
			return [1.85 + Math.cos(turn) * 1.44, 1.75 + Math.sin(turn) * 1.44];
		});
		lines(lot, [stair], "#6d787d", 0.09);
	},
};

/** An aqueduct's end: `count` great pipes from the back of the lot into a hall and its covered basin. */
function aqueduct(count: number): Plan {
	let mains = count === 1 ? [1.15] : [0.85, 1.6];
	return {
		ground(lot) {
			ground(lot, YARD);
			patch(lot, 0.25, 1.05, 3.5, 2.7, SERVICE, 0.08);
			patch(lot, 1.7, 3.7, 0.6, 0.3, SERVICE);
			fence(lot, 0.12, 0.12, 3.76, 3.76);
			pipes(
				lot,
				mains.map((x): Spot[] => [
					[x, 0],
					[x, 1.6],
				]),
				count === 1 ? 0.3 : 0.4,
			);
			if (count === 1)
				grove(
					lot,
					[
						[2.4, 0.55],
						[3, 0.6],
						[3.5, 0.5],
					],
					0.22,
				);
		},
		solids: [
			beds(2.4, count === 1 ? 1.35 : 0.4, 1.2, count === 1 ? 2.1 : 3.05, 1, count === 1 ? 2 : 3),
			hall(0.45, 1.3, 1.65, count === 1 ? 1.1 : 1.95, 7, count === 1 ? ROOFS.sand : ROOFS.slate, 3),
		],
		over(lot) {
			if (count === 1) skip(lot, 0.6, 2.85, "#8d999e", 0.7, 0.4);
			for (let x of mains) {
				patch(lot, x - 0.28, 0.55, 0.56, 0.22, "#eef0ee");
				disc(lot, x, 0.66, 0.09, "#d2483b");
			}
		},
	};
}

/** The estuary's starter module: a pump house on the shore side and one block of filter beds. */
const ESTUARY_STARTER: Plan = {
	ground(lot) {
		quay(lot, 0.6);
		patch(lot, 0.25, 0.25, 3.5, 2.75, SERVICE, 0.08);
	},
	solids: [
		beds(0.45, 0.45, 2, 1.55, 3, 2),
		slab(2.75, 0.45, 0.8, 1.55, 5, DECKS.white, 1),
		hall(1.35, 2.25, 1.3, 0.75, 5, ROOFS.blue),
	],
	over(lot) {
		pipes(
			lot,
			[
				[
					[2, 3],
					[2, 3.72],
				],
			],
			0.24,
		);
		patch(lot, 1.78, 3.6, 0.44, 0.24, "#59666c");
	},
};

/** The small estuary plant: two blocks of beds, a settling tank and the intake. */
const ESTUARY_SMALL: Plan = {
	ground(lot) {
		quay(lot, 0.8);
		patch(lot, 0.3, 0.3, 5.4, 4.45, SERVICE, 0.12);
	},
	solids: [
		beds(0.55, 0.55, 3, 1.5, 4, 2),
		lanes(0.55, 2.35, 3, 1.1, 2, WATERS.pale),
		slab(3.95, 0.55, 1.5, 1.4, 6, DECKS.white, 2),
		tank(4.7, 3.05, 0.72, 6),
		hall(1.2, 3.75, 1.9, 0.85, 6, ROOFS.blue, 2),
	],
	over(lot) {
		pipes(
			lot,
			[1.75, 2.55].map((x): Spot[] => [
				[x, 4.6],
				[x, 5.55],
			]),
			0.26,
		);
		patch(lot, 1.5, 5.4, 1.3, 0.28, "#59666c");
	},
};

/** The large estuary plant: long settling tanks feeding ranks of filter beds, and covered stores. */
const ESTUARY_LARGE: Plan = {
	ground(lot) {
		quay(lot, 1.7);
		patch(lot, 0.5, 0.5, 15, 12.9, SERVICE, 0.25);
		patch(lot, 0.9, 0.9, 14.2, 12.1, "#b5cc82", 0.2);
		patch(lot, 0.9, 5.25, 14.2, 0.5, SERVICE);
		patch(lot, 10.2, 0.9, 0.5, 12.1, SERVICE);
	},
	solids: [
		beds(1.3, 1.3, 4.1, 3.6, 5, 3),
		beds(5.8, 1.3, 4.1, 3.6, 5, 3),
		lanes(1.3, 6.1, 8.6, 3.6, 5, WATERS.pale),
		slab(11.1, 1.3, 3.6, 2.4, 9, DECKS.white, 4),
		tank(12, 6.6, 1.05, 7),
		tank(14, 6.6, 0.8, 7),
		slab(11.1, 8.6, 3.6, 1.2, 5, DECKS.glass, 0),
		hall(3, 10.6, 5.2, 1.9, 9, ROOFS.blue, 5),
	],
	over(lot) {
		pipes(
			lot,
			[4, 5.6, 7.2].map((x): Spot[] => [
				[x, 12.5],
				[x, 15.1],
			]),
			0.4,
		);
		patch(lot, 3.4, 14.9, 4.4, 0.5, "#59666c");
		parking(lot, 11.2, 10.6, 10, "staff");
		grove(
			lot,
			[
				[11.4, 12.4],
				[12.3, 12.5],
				[13.3, 12.4],
				[14.2, 12.5],
			],
			0.32,
		);
	},
};

/** One half of the great waterworks: settling tanks at the shore side and its filters behind them. */
function worksHalf(x: number): Solid[] {
	return [
		beds(x, 2, 5.7, 4.6, 6, 3),
		beds(x + 6.2, 2, 5.7, 4.6, 6, 3),
		beds(x, 7.4, 5.7, 4.6, 6, 3),
		beds(x + 6.2, 7.4, 5.7, 4.6, 6, 3),
		lanes(x, 13.6, 11.9, 6.6, 6, WATERS.pale),
	];
}

/** The great waterworks: both halves built, or the second one's ground still levelled and waiting. */
function waterworks(whole: boolean): Plan {
	return {
		ground(lot) {
			quay(lot, 3);
			patch(lot, 0.7, 0.7, 28.6, 25.4, SERVICE, 0.4);
			patch(lot, 1.4, 1.4, 27.2, 24, "#b5cc82", 0.3);
			patch(lot, 14.5, 1.4, 1, 24, SERVICE);
			patch(lot, 1.4, 12.4, 27.2, 0.8, SERVICE);
			patch(lot, 1.4, 20.6, 27.2, 0.8, SERVICE);
			if (whole) return;
			patch(lot, 16.2, 2, 11.9, 10, "#cdbb8f", 0.3);
			patch(lot, 16.2, 13.6, 11.9, 6.6, "#cdbb8f", 0.3);
			for (let [x, y, across, down] of [
				[16.8, 2.6, 5.1, 4],
				[22.4, 2.6, 5.1, 4],
				[16.8, 7.4, 5.1, 4],
				[22.4, 7.4, 5.1, 4],
				[16.8, 14.2, 10.7, 5.4],
			] as const) {
				outline(lot, x, y, across, down, "#a8946a", 0.12);
			}
		},
		solids: [
			...worksHalf(2),
			...(whole ? worksHalf(16.2) : []),
			hall(4.2, 22, 7, 2.9, 11, ROOFS.blue, 6),
			...(whole ? [hall(18.6, 22, 7, 2.9, 11, ROOFS.blue, 6)] : []),
			slab(12.6, 21.9, 4.6, 2.2, 9, DECKS.white, 4),
		],
		over(lot) {
			let intakes = whole ? [5.7, 7.7, 9.7, 20.1, 22.1, 24.1] : [5.7, 7.7, 9.7];
			pipes(
				lot,
				intakes.map((x): Spot[] => [
					[x, 24.9],
					[x, 28.6],
				]),
				0.6,
			);
			patch(lot, 4.9, 28.3, 5.6, 0.7, "#59666c");
			if (whole) patch(lot, 19.3, 28.3, 5.6, 0.7, "#59666c");
			parking(lot, 12.8, 24.5, 13, "staff");
		},
	};
}

/** Every water and sewage work, by type. */
export const WATER_PLANS: Readonly<Record<string, Plan>> = {
	well: WELL,
	wellField: WELL_FIELD,
	waterTank: WATER_TANK,
	aqueductStation: aqueduct(1),
	aqueductStationLarge: aqueduct(2),
	liftStation: LIFT_STATION,
	sewageLagoons: LAGOONS,
	treatmentPlantSmall: TREATMENT_SMALL,
	treatmentPlant: TREATMENT,
	treatmentPlantLarge: TREATMENT_LARGE,
};

/** The works that stand on a bank or shore, whose front is the side the water is on. */
export const BANK_PLANS: Readonly<Record<string, Plan>> = {
	waterPump: WATER_PUMP,
	sewageOutfall: OUTFALL,
	riverBarrier: BARRIER,
	riverAerator: AERATOR,
	pretreatmentWorks: PRETREATMENT,
	estuaryPlantStarter: ESTUARY_STARTER,
	estuaryPlantSmall: ESTUARY_SMALL,
	estuaryPlantLarge: ESTUARY_LARGE,
	estuaryWorksFirstStage: waterworks(false),
	estuaryWorks: waterworks(true),
};
