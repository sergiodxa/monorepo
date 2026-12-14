/**
 * What VP8 symbols cost to code, in 1/256 bit: a bit at a given probability, the intra modes
 * from their fixed trees, and DCT levels per token context, from which the encoder's
 * rate-distortion choices and its decisions to update token probabilities are made.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import {
	BANDS,
	CATEGORY_PROBABILITIES,
	SUBBLOCK_MODE_PROBABILITIES,
	SUBBLOCK_MODE_TREE,
} from "../vp8/tables.js";

/** The cost of a 0 bit coded with probability `p / 256` of being 0, `-log2(p / 256) * 256`. */
export const ENTROPY_COST = Uint16Array.from({ length: 256 }, (_, p) =>
	p === 0 ? 2048 : Math.round(-Math.log2(p / 256) * 256),
);

/** The cost of coding `bit` with probability `probability / 256` of a 0. */
export function bitCost(bit: number, probability: number): number {
	return ENTROPY_COST[bit ? 255 - probability : probability] as number;
}

/** The largest level whose cost varies with the token probabilities; above it only extra bits grow. */
export const MAX_VARIABLE_LEVEL = 67;

/** The largest quantized level VP8 codes. */
export const MAX_LEVEL = 2047;

/** Token probabilities per block type: 8 bands, 3 contexts, 11 nodes. */
export const TYPE_SIZE = 8 * 3 * 11;

/** Where each sub-block mode's tree path goes, as `[probability index, bit]` pairs per mode. */
export const SUBBLOCK_MODE_PATHS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = (() => {
	let paths: Array<Array<readonly [number, number]>> = Array.from({ length: 10 }, () => []);

	/** Walks the tree from `node`, recording the path to every leaf. */
	let walk = (node: number, path: Array<readonly [number, number]>) => {
		for (let bit = 0; bit < 2; bit++) {
			let next = SUBBLOCK_MODE_TREE[node + bit] as number;
			let step = [...path, [node >> 1, bit] as const];
			if (next > 0) walk(next, step);
			else paths[-next] = step;
		}
	};
	walk(0, []);
	return paths;
})();

/**
 * The cost of each sub-block mode in each context, indexed `(above * 10 + left) * 10 + mode`,
 * from the key-frame sub-block probabilities.
 */
export const SUBBLOCK_MODE_COSTS = (() => {
	let costs = new Uint16Array(1000);
	for (let context = 0; context < 100; context++) {
		for (let mode = 0; mode < 10; mode++) {
			let cost = 0;
			for (let [index, bit] of SUBBLOCK_MODE_PATHS[mode] as ReadonlyArray<
				readonly [number, number]
			>) {
				cost += bitCost(bit, SUBBLOCK_MODE_PROBABILITIES[context * 9 + index] as number);
			}
			costs[context * 10 + mode] = cost;
		}
	}
	return costs;
})();

/** The cost of each 16×16 luma mode (DC, TM, VE, HE), the 16×16 flag included. */
export const LUMA_MODE_COSTS = Uint16Array.of(
	bitCost(1, 145) + bitCost(0, 156) + bitCost(0, 163),
	bitCost(1, 145) + bitCost(1, 156) + bitCost(1, 128),
	bitCost(1, 145) + bitCost(0, 156) + bitCost(1, 163),
	bitCost(1, 145) + bitCost(1, 156) + bitCost(0, 128),
);

/** The cost of the flag choosing sub-block prediction. */
export const SPLIT_COST = bitCost(0, 145);

/** The cost of each chroma mode (DC, TM, VE, HE). */
export const CHROMA_MODE_COSTS = Uint16Array.of(
	bitCost(0, 142),
	bitCost(1, 142) + bitCost(1, 114) + bitCost(1, 183),
	bitCost(1, 142) + bitCost(0, 114),
	bitCost(1, 142) + bitCost(1, 114) + bitCost(0, 183),
);

/**
 * The cost of each level's bits coded at fixed probabilities: the sign, the bits of levels
 * 5–10 and the extra bits of the larger categories.
 */
export const FIXED_LEVEL_COSTS = (() => {
	let costs = new Uint16Array(MAX_LEVEL + 1);
	for (let level = 1; level <= MAX_LEVEL; level++) {
		let cost = 256;
		if (level >= 5 && level <= 6) cost += bitCost(level === 6 ? 1 : 0, 159);
		else if (level >= 7 && level <= 10) {
			cost += bitCost(level >= 9 ? 1 : 0, 165) + bitCost(level & 1 ? 0 : 1, 145);
		} else if (level >= 11) {
			let category = categoryOf(level);
			let extra = level - (3 + (8 << category));
			let probabilities = CATEGORY_PROBABILITIES[category] as Uint8Array;
			let count = probabilities.length - 1;
			for (let bit = 0; bit < count; bit++) {
				cost += bitCost((extra >> (count - 1 - bit)) & 1, probabilities[bit] as number);
			}
		}
		costs[level] = cost;
	}
	return costs;
})();

/** The extra-bit category, 0 to 3 for categories 3 to 6, of a level of 11 or more. */
export function categoryOf(level: number): number {
	if (level < 19) return 0;
	if (level < 35) return 1;
	return level < 67 ? 2 : 3;
}

/** The cost of a level's tree bits after "non-zero" under the node probabilities at `p`. */
function variableCost(level: number, probabilities: Uint8Array, p: number): number {
	if (level === 1) return bitCost(0, probabilities[p + 2] as number);
	let cost = bitCost(1, probabilities[p + 2] as number);
	if (level <= 4) {
		cost += bitCost(0, probabilities[p + 3] as number);
		cost += bitCost(level !== 2 ? 1 : 0, probabilities[p + 4] as number);
		if (level !== 2) cost += bitCost(level === 4 ? 1 : 0, probabilities[p + 5] as number);
		return cost;
	}
	cost += bitCost(1, probabilities[p + 3] as number);
	if (level <= 10) {
		cost += bitCost(0, probabilities[p + 6] as number);
		cost += bitCost(level > 6 ? 1 : 0, probabilities[p + 7] as number);
		return cost;
	}
	cost += bitCost(1, probabilities[p + 6] as number);
	let category = categoryOf(level);
	cost += bitCost(category >> 1, probabilities[p + 8] as number);
	cost += bitCost(category & 1, probabilities[p + 9 + (category >> 1)] as number);
	return cost;
}

/**
 * Level cost tables for every type, band and context, `MAX_VARIABLE_LEVEL + 1` entries each:
 * entry 0 is a zero, entry `v` a level `v` without its fixed bits. A context after a
 * non-zero level also pays the "more coefficients" bit, which follows only those.
 */
export function levelCosts(probabilities: Uint8Array): Uint16Array {
	let tables = new Uint16Array(4 * 8 * 3 * (MAX_VARIABLE_LEVEL + 1));
	for (let index = 0; index < 4 * 8 * 3; index++) {
		let p = index * 11;
		let context = index % 3;
		let more = context > 0 ? bitCost(1, probabilities[p] as number) : 0;
		let base = index * (MAX_VARIABLE_LEVEL + 1);
		tables[base] = bitCost(0, probabilities[p + 1] as number) + more;
		let nonZero = bitCost(1, probabilities[p + 1] as number) + more;
		for (let level = 1; level <= MAX_VARIABLE_LEVEL; level++) {
			tables[base + level] = nonZero + variableCost(level, probabilities, p);
		}
	}
	return tables;
}

/**
 * The start of the level cost table, or of the token probabilities divided by 11, for each
 * type and scan position: `type * 16 + n` gives `(type * 8 + band) * 3`.
 */
export const POSITION_TABLES = Int32Array.from(
	{ length: 4 * 17 },
	(_, index) => (Math.floor(index / 17) * 8 + (BANDS[index % 17] as number)) * 3,
);

/**
 * The bits to code one block's levels, in scan order at `levels[at..at + 16]`, from `first`
 * through `last` (-1 when all are zero), after neighbors giving context `context`.
 */
export function residualCost(
	levels: Int16Array,
	at: number,
	first: number,
	last: number,
	type: number,
	context: number,
	costs: Uint16Array,
	probabilities: Uint8Array,
): number {
	let row = type * 17;
	let start = (POSITION_TABLES[row + first] as number) + context;
	if (last < 0) return bitCost(0, probabilities[start * 11] as number);
	let cost = context === 0 ? bitCost(1, probabilities[start * 11] as number) : 0;
	let ctx = context;
	for (let n = first; n <= last; n++) {
		let value = levels[at + n] as number;
		if (value < 0) value = -value;
		let table = ((POSITION_TABLES[row + n] as number) + ctx) * (MAX_VARIABLE_LEVEL + 1);
		cost +=
			(FIXED_LEVEL_COSTS[value] as number) +
			(costs[table + (value > MAX_VARIABLE_LEVEL ? MAX_VARIABLE_LEVEL : value)] as number);
		ctx = value >= 2 ? 2 : value;
	}
	if (last < 15) {
		let next = (POSITION_TABLES[row + last + 1] as number) + ctx;
		cost += bitCost(0, probabilities[next * 11] as number);
	}
	return cost;
}
