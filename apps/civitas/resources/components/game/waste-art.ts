/**
 * The city's waste works and the bus depot from above. Each shows what it handles: lorries in their stalls, an
 * open tip's loose heaps, sorted bays and bales, a furnace hall under its chimney, a landfill's lined cells
 * beside the hill already covered with grass.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Lot, Plan, Spot } from "./lot";

import { YARD } from "./drawing";
import {
	DECKS,
	ROOFS,
	awayFromSun,
	blob,
	bus,
	chimney,
	disc,
	fans,
	fence,
	ground,
	grove,
	hall,
	lines,
	litter,
	mound,
	outline,
	parking,
	patch,
	pick,
	pitch,
	polygon,
	refuseTruck,
	ring,
	skip,
	slab,
	stalls,
	tipper,
	track,
} from "./lot";

/** Tarmac a yard full of lorries is laid with. */
const TARMAC = "#9a9fa3";

/** Concrete aprons, paler than the tarmac so the way in reads. */
const APRON = "#c3c5c1";

/** What loose rubbish looks like from above: bags, card, plastic and cloth. */
const RUBBISH: ReadonlyArray<string> = ["#f0ede4", "#3d4247", "#c9a46b", "#5f93b8", "#b9574a"];

/** A yard's tarmac inside its fence, with a planted edge at the back and the gate at the front. */
function yard(lot: Lot, gate: number) {
	let { width, height } = lot;
	ground(lot, YARD);
	patch(lot, 0.12, 0.12, width - 0.24, height - 0.24, TARMAC);
	patch(lot, gate, height - 0.3, 0.8, 0.3, TARMAC);
	fence(lot, 0.12, 0.12, width - 0.24, height - 0.24);
}

/** Lorries side by side in marked stalls, `out` of them away on their rounds. */
function fleet(lot: Lot, x: number, y: number, count: number, step: number, out: number) {
	stalls(lot, x - (step - 0.3) / 2, y - 0.06, count, step, 1);
	let away = pick(lot, count, "away");
	for (let index = 0; index < count; index++) {
		if (index >= away && index < away + out) continue;
		refuseTruck(lot, [x + index * step, y], "down");
	}
}

/** A collection depot: the garage at the back and its four lorries in front, nose to the gate. */
const DEPOT: Plan = {
	ground(lot) {
		yard(lot, 1.55);
	},
	solids: [
		hall(0.35, 0.35, 3.3, 1.2, 8, ROOFS.green, 5),
		slab(2.75, 2.95, 0.85, 0.65, 4, DECKS.white, 1),
	],
	over(lot) {
		fleet(lot, 0.6, 1.78, 4, 0.72, 0);
		skip(lot, 0.4, 3.1, "#d98a3a");
		skip(lot, 0.4, 3.48, "#4d86ab");
	},
};

/** The large depot: two garages with twenty lorries in two rows between them, a wash bay and offices. */
const LARGE_DEPOT: Plan = {
	ground(lot) {
		yard(lot, 3.6);
		patch(lot, 5.3, 6.2, 1.2, 1.15, "#b9cdd6");
	},
	solids: [
		hall(0.45, 0.4, 7.1, 1.7, 9, ROOFS.green, 9),
		hall(0.45, 5.95, 2.6, 1.5, 7, ROOFS.steel, 3),
		slab(5.5, 6.4, 0.8, 0.75, 4, DECKS.glass),
		slab(6.75, 5.95, 0.8, 1.5, 7, DECKS.white, 1),
	],
	over(lot) {
		fleet(lot, 0.72, 2.45, 10, 0.69, 1);
		fleet(lot, 0.72, 4.3, 10, 0.69, 0);
		if (lot.detailed) {
			lines(
				lot,
				[
					[
						[3.45, 5.7],
						[3.45, 7.5],
					],
					[
						[4.75, 5.7],
						[4.75, 7.5],
					],
				],
				"rgba(255, 255, 255, 0.5)",
				0.04,
			);
		}
	},
};

/** An open dump: bare trodden earth, loose heaps with nothing under or over them, and a black pool. */
const OPEN_DUMP: Plan = {
	ground(lot) {
		ground(lot, "#a9b06f");
		polygon(lot, blob(lot, 4, 4, 3.72, 3.72, "edge", 0.025), "#bba67e");
		polygon(lot, blob(lot, 4, 3.95, 3.35, 3.3, "trodden", 0.04), "#a58d66");
		let way: Spot[] = Array.from({ length: 12 }, (_, index): Spot => {
			let along = index / 11;
			return [4.2 + Math.sin(along * 5) * 0.28, 7.72 - along * 3.3];
		});
		patch(lot, 3.95, 7.6, 0.5, 0.4, "#c8b48c");
		track(lot, way, "#c8b48c", 0.5);
		let pool = blob(lot, 1.95, 6.05, 0.8, 0.48, "pool", 0.1);
		polygon(lot, awayFromSun(lot, pool, -0.06), "#84704e");
		polygon(lot, pool, "#4a4438");
	},
	solids: [],
	over(lot) {
		let colors = { shade: "#6b5a41", steps: ["#8a785b", "#988668", "#a69577"], lit: "#c0b08f" };
		let heaps = [
			{ x: 2.35, y: 2.6, radiusX: 1.75, radiusY: 1.85, salt: "west" },
			{ x: 5.65, y: 2.2, radiusX: 1.7, radiusY: 1.35, salt: "east" },
			{ x: 6.35, y: 5.35, radiusX: 1.05, radiusY: 1.3, salt: "south" },
		];
		for (let heap of heaps) {
			mound(lot, { ...heap, rough: 0.1 }, colors);
			litter(lot, heap, 26, 0.09, RUBBISH);
		}
		litter(lot, { x: 4, y: 4.4, radiusX: 3.5, radiusY: 3.2, salt: "blown" }, 2, 0.07, RUBBISH);
		disc(lot, 3.35, 5.05, 0.34, "rgba(40, 34, 30, 0.45)");
		disc(lot, 3.35, 5.05, 0.18, "rgba(28, 24, 22, 0.6)");
		tipper(lot, [4.55, 5.05], "up", "#d9a531", "#8a785b");
	},
};

/** Bays between concrete walls, each holding one sorted material. */
function bays(lot: Lot, x: number, y: number, colors: ReadonlyArray<readonly [string, string]>) {
	colors.forEach(([color, light], index) => {
		let left = x + index * 1.02;
		patch(lot, left, y, 1.02, 1.05, "#8c9195");
		patch(lot, left + 0.08, y + 0.08, 0.86, 0.97, "#b5b7b3");
		let heap = { x: left + 0.51, y: y + 0.5, radiusX: 0.37, radiusY: 0.38, salt: `bay-${index}` };
		mound(lot, heap, { shade: "rgba(30, 32, 30, 0.35)", steps: [color, light], lit: light });
		litter(lot, heap, 60, 0.05, [light, color]);
	});
}

/** Pressed bales in rows, one colour a row. */
function bales(lot: Lot, x: number, y: number, columns: number, colors: ReadonlyArray<string>) {
	colors.forEach((color, row) => {
		let top = y + row * 0.36;
		patch(lot, x + 0.04, top + 0.04, columns * 0.3, 0.28, "rgba(20, 24, 26, 0.28)");
		patch(lot, x, top, columns * 0.3, 0.28, color);
		if (!lot.detailed) return;
		let seams = Array.from({ length: columns - 1 }, (_, index): Spot[] => [
			[x + (index + 1) * 0.3, top],
			[x + (index + 1) * 0.3, top + 0.28],
		]);
		lines(lot, seams, "rgba(30, 34, 36, 0.4)", 0.03);
	});
}

/** A sorting plant: one wide hall, bays of sorted material fed from it and bales waiting for a lorry. */
const RECYCLING: Plan = {
	ground(lot) {
		yard(lot, 2.6);
		patch(lot, 0.12, 2.9, 5.76, 1.75, APRON);
	},
	solids: [
		hall(0.4, 0.4, 5.2, 2.35, 11, ROOFS.blue, 7),
		slab(4.55, 4.95, 1, 0.65, 4, DECKS.white, 1),
	],
	over(lot) {
		bays(lot, 0.45, 3.2, [
			["#c49a5f", "#dcb881"],
			["#5b9cc7", "#8cc0df"],
			["#5fa06c", "#8cc296"],
		]);
		bales(lot, 3.95, 3.25, 5, ["#b98d54", "#7fa9c4", "#a7adb0"]);
		refuseTruck(lot, [2.85, 4.75], "up");
		skip(lot, 0.45, 4.85, "#d98a3a");
		skip(lot, 0.45, 5.25, "#5b9cc7");
		skip(lot, 1.2, 4.85, "#5fa06c");
	},
};

/** A waste-to-energy plant: the ramp and tipping hall, the tall furnace block, filters, chimney and fans. */
const INCINERATOR: Plan = {
	ground(lot) {
		ground(lot, YARD);
		patch(lot, 0.4, 0.9, 9.2, 8.1, APRON, 0.15);
		patch(lot, 1.3, 7.2, 3.4, 1.8, TARMAC);
		patch(lot, 2.4, 8.8, 1.1, 1.2, TARMAC);
		patch(lot, 7.1, 8.1, 2.3, 0.9, TARMAC);
		fence(lot, 0.4, 0.9, 9.2, 8.1);
		grove(
			lot,
			[
				[0.7, 0.45],
				[1.9, 0.4],
				[3.2, 0.48],
				[4.6, 0.42],
				[6, 0.48],
				[7.4, 0.4],
				[8.8, 0.46],
				[0.7, 9.5],
				[5, 9.5],
				[6.3, 9.55],
			],
			0.32,
		);
	},
	solids: [
		hall(1, 5.35, 4, 1.9, 14, ROOFS.steel, 5),
		slab(5.3, 5.35, 1.5, 2.5, 12, DECKS.sand, 2),
		slab(5, 2.5, 1.9, 1.9, 22, DECKS.dark, 0),
		slab(1, 1.6, 4, 3.75, 40, { deck: "#e0c48d", edge: "#a98a54" }, 3),
		fans(7.35, 5.1, 1.8, 2.6, 16, 2, 3),
		chimney(8.1, 3.3, 0.48, 80),
	],
	over(lot) {
		for (let x of [1.5, 2.45, 3.4]) {
			patch(lot, x, 2.75, 0.62, 2.1, "#b79a66");
			patch(lot, x + 0.07, 2.82, 0.48, 1.96, "#cfe3ec");
			lines(
				lot,
				[3.31, 3.8, 4.29].map((y): Spot[] => [
					[x + 0.07, y],
					[x + 0.55, y],
				]),
				"#8fa9b6",
				0.04,
			);
		}
		lines(
			lot,
			[
				[
					[6.9, 3.3],
					[7.65, 3.3],
				],
			],
			"#7d868b",
			0.32,
		);
		ring(lot, 8.1, 3.3, 0.62, "#a9aeb0", 0.08);
		for (let [x, y] of [
			[5.48, 2.85],
			[6.02, 2.85],
			[5.48, 3.5],
			[6.02, 3.5],
		] as const) {
			patch(lot, x, y, 0.42, 0.48, "#c2c9cc");
			patch(lot, x + 0.09, y + 0.1, 0.24, 0.28, "#717b80");
		}
		refuseTruck(lot, [1.7, 7.45], "up");
		refuseTruck(lot, [2.8, 7.75], "up");
		refuseTruck(lot, [3.9, 7.45], "up");
		parking(lot, 7.25, 8.25, 6, "staff");
	},
};

/** The rows a compactor leaves across a cell that is being filled. */
function tracks(lot: Lot, x: number, y: number, width: number, height: number, color: string) {
	let step = pitch(lot, 0.45);
	let rows = Array.from({ length: Math.floor(height / step) }, (_, index): Spot[] => [
		[x, y + (index + 0.5) * step],
		[x + width, y + (index + 0.5) * step],
	]);
	lines(lot, rows, color, 0.05);
}

/** One step of a covered hill: a rounded rectangle lit toward the sun and shaded away from it. */
function terrace(lot: Lot, x: number, y: number, width: number, height: number, color: string) {
	let [[shadeX, shadeY]] = awayFromSun(lot, [[x, y]], 0.13) as [Spot];
	let [[litX, litY]] = awayFromSun(lot, [[x, y]], -0.09) as [Spot];
	patch(lot, shadeX, shadeY, width, height, "#5f8543", 1);
	patch(lot, litX, litY, width, height, "#c6dd97", 1);
	patch(lot, x, y, width, height, color, 1);
}

/** A sanitary landfill: a grassed hill of full cells, the cell in use, a lined one waiting, and its pond. */
const LANDFILL: Plan = {
	ground(lot) {
		ground(lot, "#a9bd74");
		patch(lot, 0.35, 0.35, 15.3, 15.3, "#cbbd98", 0.6);
		patch(lot, 0.95, 0.95, 14.1, 14.1, "#a9bd74", 0.4);
		patch(lot, 8.55, 0.95, 0.6, 15.05, "#cbbd98");
		patch(lot, 0.95, 9.15, 14.1, 0.6, "#cbbd98");
		fence(lot, 0.15, 0.15, 15.7, 15.7);
		terrace(lot, 1.35, 1.35, 6.8, 7.4, "#8fb45f");
		terrace(lot, 2.15, 2.15, 5.2, 5.8, "#9abd69");
		terrace(lot, 2.95, 2.95, 3.6, 4.2, "#a6c775");
		let wells: ReadonlyArray<Spot> = [
			[2.2, 3.2],
			[2.2, 6.8],
			[4.75, 3.6],
			[4.75, 6.4],
			[7.3, 3.2],
			[7.3, 6.8],
		];
		lines(
			lot,
			[
				[
					[2.2, 3.2],
					[2.2, 6.8],
					[7.3, 6.8],
					[7.3, 3.2],
				],
				[
					[4.75, 3.6],
					[4.75, 6.8],
				],
			],
			"rgba(240, 240, 230, 0.75)",
			0.07,
		);
		for (let [x, y] of wells) disc(lot, x, y, 0.16, "#f0eee2");

		patch(lot, 9.55, 1.35, 5.1, 7.4, "#6f6049", 0.35);
		patch(lot, 9.8, 1.6, 4.6, 6.9, "#93825f", 0.3);
		patch(lot, 9.8, 1.6, 4.6, 2.6, "#c0a77a", 0.3);
		tracks(lot, 10, 1.75, 4.2, 2.3, "rgba(110, 88, 56, 0.35)");

		patch(lot, 9.55, 10.15, 5.1, 3.1, "#d8cba6", 0.3);
		patch(lot, 9.85, 10.45, 4.5, 2.5, "#3b4145", 0.2);
		patch(lot, 10.35, 10.95, 3.5, 1.5, "#2c3135", 0.15);
		tracks(lot, 9.85, 10.45, 4.5, 2.5, "rgba(255, 255, 255, 0.1)");

		patch(lot, 1.35, 10.15, 4.1, 3, "#d8cba6", 0.7);
		patch(lot, 1.65, 10.45, 3.5, 2.4, "#4d5a45", 0.5);
		patch(lot, 1.8, 10.6, 2.2, 0.9, "#5f6d55", 0.4);
	},
	solids: [
		slab(6.1, 13.4, 1.8, 0.95, 4, DECKS.white, 1),
		hall(1.4, 13.6, 3.2, 1.2, 7, ROOFS.green, 4),
		slab(6.3, 10.4, 0.9, 0.9, 4, DECKS.dark),
	],
	over(lot) {
		let face = { x: 12.1, y: 6.2, radiusX: 2.1, radiusY: 1.9, salt: "face" };
		mound(
			lot,
			{ ...face, rough: 0.07 },
			{
				shade: "#5c4e39",
				steps: ["#857355", "#968465"],
				lit: "#b5a481",
			},
		);
		litter(lot, face, 26, 0.12, RUBBISH);
		tipper(lot, [10.1, 4.4], "down", "#e0ab32", "#8f7f63");
		refuseTruck(lot, [13.4, 4.35], "up");
		refuseTruck(lot, [8.7, 11.4], "up");
		outline(lot, 8.6, 13.5, 0.5, 1.1, "#e8e4d6", 0.07);
		grove(
			lot,
			[
				[12.2, 14.2],
				[13.1, 14.3],
				[14, 14.1],
				[10.4, 14.3],
				[11.3, 14.15],
			],
			0.36,
		);
	},
};

/** Bus liveries, as varied as the companies that run them. */
const LIVERIES: ReadonlyArray<string> = ["#c8443a", "#2f7fb8", "#3c9a5f", "#e0a43a", "#7a5aa0"];

/** A bus depot: the open-fronted shed at the back and buses drawn up under one livery. */
const BUS_DEPOT: Plan = {
	ground(lot) {
		yard(lot, 0.35);
		if (lot.detailed) stalls(lot, 0.33, 1.6, 6, 0.4, 1.2);
	},
	solids: [
		hall(0.28, 0.3, 2.44, 1.1, 7, ROOFS.steel, 4),
		slab(1.9, 3.15, 0.8, 0.55, 4, DECKS.white, 1),
	],
	over(lot) {
		let livery = LIVERIES[pick(lot, LIVERIES.length, "livery")]!;
		for (let index = 0; index < 6; index++) bus(lot, [0.38 + index * 0.4, 1.66], "down", livery);
		bus(lot, [0.55, 3.2], "left", livery);
	},
};

/** Every waste work and the depot, by type. */
export const WASTE_PLANS: Readonly<Record<string, Plan>> = {
	wasteDepot: DEPOT,
	wasteDepotLarge: LARGE_DEPOT,
	openDump: OPEN_DUMP,
	recyclingPlant: RECYCLING,
	incinerator: INCINERATOR,
	landfill: LANDFILL,
	"bus-depot": BUS_DEPOT,
};
