/**
 * The refuges people settled in each stratum: which service is against the far wall, which ones take the near corners,
 * and what the ground and the odd things around them are. The stairs, the passage, the doors and the way between them
 * are clear in every one, so only the rest has to be found again in a new stratum.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "../types";

import type { Stratum } from "./types";

import { TILE } from "./geometry";

/** The services somebody attends in every refuge. */
export type SafeService = "banker" | "carrier" | "merchant" | "repairer" | "shelter";

/** Some solid tiles of a row, by the first and the last column. */
export interface Base {
	from: number;
	to: number;
	row: number;
}

/** A service in its place: where it is used, where whoever attends it stands, and what is solid under it. */
export interface Placed {
	spot: Vector;
	keeper: Vector;
	bases: ReadonlyArray<Base>;
}

/** Something that only stands there, on solid ground of one column, by the name of its drawing. */
export interface Prop {
	piece: "barrel" | "brazier" | "column-0" | "crate-full" | "lamp" | "sack";
	column: number;
	row: number;
	/** How tall its drawing is, in tiles. */
	rows: number;
}

/** What a refuge is laid out from, before the seed swaps its near side. */
export interface Camp {
	/** The services along the far wall, which the seed never moves. */
	far: Readonly<Partial<Record<SafeService, Placed>>>;
	/** The ones in the near corners. */
	near: Readonly<Partial<Record<SafeService, Placed>>>;
	/** The fire, by the foot of its logs, always in the near half. */
	fire: Vector;
	/** What stands along the far wall and what does in the near corners. */
	props: { far: ReadonlyArray<Prop>; near: ReadonlyArray<Prop> };
	/** What covers its ground, by the signs of any room, over an 18 by 8 tiles inside. */
	ground: ReadonlyArray<string> | null;
}

/** The feet of whoever stands in front of each kind of place, and of who attends it, in pixels. */
const FEET = {
	stall: { far: 78, near: 158 },
	counter: { far: { spot: 84, keeper: 55 }, near: { spot: 164, keeper: 135 } },
	forge: { spot: 82, keeper: 55 },
} as const;

/** The two rows of solid ground under what is against the far wall, and under what is in the near corners. */
const ROWS = { far: [3, 4], near: [8, 9] } as const;

/** The two rows of solid ground between two columns. */
function under(side: "far" | "near", from: number, to: number): Base[] {
	return ROWS[side].map((row) => ({ from, row, to }));
}

/** The counter of the bank, two tiles wide, by the line between them. */
function counter(side: "far" | "near", middle: number): Placed {
	let { keeper, spot } = FEET.counter[side];
	return {
		spot: { x: middle * TILE, y: spot },
		keeper: { x: middle * TILE, y: keeper },
		bases: under(side, middle - 1, middle),
	};
}

/** The forge, by the first column of its hearth, with the anvil at its right. */
function forge(hearth: number): Placed {
	return {
		spot: { x: (hearth + 2) * TILE, y: FEET.forge.spot },
		keeper: { x: (hearth + 3.5) * TILE, y: FEET.forge.keeper },
		bases: [
			{ from: hearth, to: hearth + 3, row: 3 },
			{ from: hearth + 2, to: hearth + 3, row: 4 },
		],
	};
}

/** A stall or the tent, three tiles wide, by its first column, with who attends it some pixels to its side. */
function stall(side: "far" | "near", column: number, aside: number): Placed {
	let x = (column + 1.5) * TILE;
	let y = FEET.stall[side];
	return {
		spot: { x, y },
		keeper: { x: x + aside, y: y + 2 },
		bases: under(side, column, column + 2),
	};
}

/** The barrel that is beside the shop of a corner. */
function barrel(column: number): Prop {
	return { piece: "barrel", column, row: 9, rows: 2 };
}

/** What stands past the passage, in the far corner. */
function past(piece: Prop["piece"], rows: number): Prop {
	return { piece, column: 18, row: 3, rows };
}

/** The undergrowth nobody cut around the refuge of the forest. */
const UNDERGROWTH: ReadonlyArray<string> = [
	"..................",
	"..................",
	'""..............""',
	'".................',
	"..................",
	"..................",
	'""................',
	'"""...""......""".',
];

/** The puddles in the refuge of the ruins, along its walls and clear of the stalls on either side. */
const PUDDLES: ReadonlyArray<string> = [
	"..................",
	"..................",
	"~~.............~~~",
	"~...............~~",
	"..................",
	"..................",
	"..................",
	"....~........~....",
];

/** The snow that gathered in the refuge of the ice, away from its fires and its stalls. */
const SNOW: ReadonlyArray<string> = [
	"..................",
	"..................",
	"nnn............nnn",
	"nn..............nn",
	"..................",
	"..................",
	"n................n",
	"n................n",
];

/** The refuge of each stratum and of the Abyss. */
export const CAMPS: Readonly<Record<Stratum["id"], Camp>> = {
	/** The bank and the forge behind, the shop and the trips in one corner and the tent in the other. */
	caves: {
		far: { banker: counter("far", 6), repairer: forge(11) },
		near: {
			merchant: {
				spot: { x: 56, y: 158 },
				keeper: { x: 90, y: 160 },
				bases: under("near", 2, 4),
			},
			carrier: { spot: { x: 120, y: 158 }, keeper: { x: 142, y: 161 }, bases: under("near", 6, 8) },
			shelter: {
				spot: { x: 258, y: 158 },
				keeper: { x: 291, y: 160 },
				bases: under("near", 15, 17),
			},
		},
		fire: { x: 214, y: 157 },
		props: { far: [past("crate-full", 2)], near: [barrel(1)] },
		ground: null,
	},
	/** A camp among the trees: the tent under the wall, the fire alone in a clearing, the counter beside it. */
	forest: {
		far: { shelter: stall("far", 5, 22), repairer: forge(11) },
		near: {
			banker: counter("near", 7),
			carrier: stall("near", 11, -22),
			merchant: stall("near", 15, -34),
		},
		fire: { x: 56, y: 157 },
		props: { far: [past("sack", 2)], near: [barrel(18)] },
		ground: UNDERGROWTH,
	},
	/** Between two columns: the forge by the stairs, the bank by the passage, and the shop next to the tent. */
	ruins: {
		far: { repairer: forge(5), banker: counter("far", 13) },
		near: {
			shelter: stall("near", 2, -26),
			merchant: stall("near", 6, 22),
			carrier: stall("near", 15, 22),
		},
		fire: { x: 214, y: 157 },
		props: {
			far: [past("column-0", 3)],
			near: [{ piece: "column-0", column: 18, row: 9, rows: 3 }],
		},
		ground: PUDDLES,
	},
	/** Around the largest fire they have: the forge and the shop share the far wall, and the bank keeps to a corner. */
	forge: {
		far: { repairer: forge(5), merchant: stall("far", 11, 22) },
		near: {
			banker: counter("near", 3),
			carrier: stall("near", 6, 22),
			shelter: stall("near", 15, 26),
		},
		fire: { x: 214, y: 157 },
		props: {
			far: [past("crate-full", 2)],
			near: [{ piece: "sack", column: 1, row: 9, rows: 2 }],
		},
		ground: null,
	},
	/** Close to the warmth: the tent and its fire in one corner, a brazier past the passage, the trips by the stairs. */
	frozen: {
		far: { carrier: stall("far", 5, 22), repairer: forge(11) },
		near: {
			shelter: stall("near", 2, -26),
			banker: counter("near", 13),
			merchant: stall("near", 15, 26),
		},
		fire: { x: 106, y: 157 },
		props: { far: [past("brazier", 3)], near: [] },
		ground: SNOW,
	},
	/** The last people before the dark: lamps at both ends, and the tent within reach of the way back. */
	abyss: {
		far: { repairer: forge(5), shelter: stall("far", 11, 22) },
		near: {
			merchant: stall("near", 2, 34),
			banker: counter("near", 8),
			carrier: stall("near", 15, 22),
		},
		fire: { x: 214, y: 157 },
		props: {
			far: [past("lamp", 3)],
			near: [barrel(1), { piece: "lamp", column: 18, row: 9, rows: 3 }],
		},
		ground: null,
	},
};
