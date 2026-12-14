/**
 * LZ77 for VP8L: hash chains over pixel pairs find earlier runs to copy, always trying the
 * pixel to the left and the one above first since their distance codes are the cheapest, and
 * the color cache size that codes the remaining literals in the fewest bits is picked after.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The longest copy VP8L codes. */
const MAX_COPY = 4096;

/** Bits of the pixel-pair hash that indexes the chain heads. */
const HASH_BITS = 18;

/** The largest distance a copy may reach back, past the 120 neighborhood codes. */
const MAX_DISTANCE = (1 << 20) - 120;

/** The multiplier VP8L's color cache hashes pixels with. */
const CACHE_MULTIPLIER = 0x1e35a7bd;

/** The largest color cache, in bits. */
export const MAX_CACHE_BITS = 10;

/**
 * Tokens or pixels a whole-image pass visits between yields: a few milliseconds of the slowest
 * pass, so a large image's passes stay within the budget.
 */
export const TOKEN_STEP = 1 << 16;

/** Pixels the chain search parses between yields. */
const REFS_STEP = 4096;

/**
 * Chain candidates, plus every 16 pixels compared, the search tries between yields: a couple
 * of milliseconds, however long the chains a repetitive image builds.
 */
const PROBE_STEP = 1 << 16;

/** {@link TOKEN_STEP} minus one, which a token index masks to find each step's end. */
export const TOKEN_STEP_MASK = TOKEN_STEP - 1;

/** Distance codes 1–120 as `[dx, dy]` pairs: a neighbor `dx + dy * width` pixels back. */
// prettier-ignore
const NEIGHBORS = [
	0, 1, 1, 0, 1, 1, -1, 1, 0, 2, 2, 0, 1, 2, -1, 2, 2, 1, -2, 1, 2, 2, -2, 2, 0, 3, 3, 0, 1, 3, -1,
	3, 3, 1, -3, 1, 2, 3, -2, 3, 3, 2, -3, 2, 0, 4, 4, 0, 1, 4, -1, 4, 4, 1, -4, 1, 3, 3, -3, 3, 2, 4,
	-2, 4, 4, 2, -4, 2, 0, 5, 3, 4, -3, 4, 4, 3, -4, 3, 5, 0, 1, 5, -1, 5, 5, 1, -5, 1, 2, 5, -2, 5,
	5, 2, -5, 2, 4, 4, -4, 4, 3, 5, -3, 5, 5, 3, -5, 3, 0, 6, 6, 0, 1, 6, -1, 6, 6, 1, -6, 1, 2, 6,
	-2, 6, 6, 2, -6, 2, 4, 5, -4, 5, 5, 4, -5, 4, 3, 6, -3, 6, 6, 3, -6, 3, 0, 7, 7, 0, 1, 7, -1, 7,
	5, 5, -5, 5, 7, 1, -7, 1, 4, 6, -4, 6, 6, 4, -6, 4, 2, 7, -2, 7, 7, 2, -7, 2, 3, 7, -3, 7, 7, 3,
	-7, 3, 5, 6, -5, 6, 6, 5, -6, 5, 8, 0, 4, 7, -4, 7, 7, 4, -7, 4, 8, 1, 8, 2, 6, 6, -6, 6, 8, 3, 5,
	7, -5, 7, 7, 5, -7, 5, 8, 4, 6, 7, -6, 7, 7, 6, -7, 6, 8, 5, 7, 7, -7, 7, 8, 6, 8, 7,
];

/** The distance code of each neighbor, indexed `dy * 17 + dx + 8`; 0 where none exists. */
const NEIGHBOR_CODES = (() => {
	let codes = new Uint8Array(8 * 17);
	for (let code = 0; code < 120; code++) {
		let dx = NEIGHBORS[code * 2] as number;
		let dy = NEIGHBORS[code * 2 + 1] as number;
		codes[dy * 17 + dx + 8] = code + 1;
	}
	return codes;
})();

/**
 * The parsed image: one token per literal, copy or cache hit. `lengths` holds 0 for a literal
 * (its pixel in `values`), the copy length for a copy (its distance code in `values`), or -1
 * for a cache hit (its cache index in `values`).
 */
export interface Refs {
	lengths: Int32Array;
	values: Int32Array;
	count: number;
}

/** How hard {@link findRefs} looks for copies. */
export interface MatchOptions {
	/** Chain entries tried per pixel. */
	chain: number;
	/** How far back a copy may reach, in pixels. */
	window: number;
	/** A copy this long is taken without searching further. */
	nice: number;
	/** Whether a copy is deferred one pixel when the next pixel starts a longer one. */
	lazy: boolean;
}

/**
 * The distance code VP8L stores for a copy `distance` pixels back in an image `width` wide:
 * the smallest neighborhood code naming that pixel, or `distance + 120`.
 */
export function distanceCode(distance: number, width: number): number {
	let dy = Math.floor(distance / width);
	let dx = distance - dy * width;
	let best = distance + 120;
	if (dx <= 8 && dy < 8) {
		let code = NEIGHBOR_CODES[dy * 17 + dx + 8] as number;
		if (code > 0 && code < best) best = code;
	}
	if (dx >= width - 8 && dy < 7) {
		let code = NEIGHBOR_CODES[(dy + 1) * 17 + dx - width + 8] as number;
		if (code > 0 && code < best) best = code;
	}
	return best;
}

/** How many pixels from `from` match those from `at`, up to `limit`. */
function matchLength(pixels: Uint32Array, from: number, at: number, limit: number): number {
	let length = 0;
	while (length < limit && pixels[from + length] === pixels[at + length]) length++;
	return length;
}

/** The chain key of the pixel pair starting at `at`. */
function pairHash(pixels: Uint32Array, at: number): number {
	return (
		(Math.imul(pixels[at] as number, 0x1e35a7bd) +
			Math.imul(pixels[at + 1] as number, 0x6b43a9b5)) >>>
		(32 - HASH_BITS)
	);
}

/**
 * Parses `pixels`, `width` wide, into literals and copies, yielding the pixels covered after
 * every {@link REFS_STEP} or {@link PROBE_STEP} so a caller can pace it. Copies of 3 or more pixels from the left
 * or above, and of 4 or more from elsewhere, are taken; ties keep the cheaper distance.
 *
 * @yields The pixels parsed since the last yield
 */
export function* findRefs(
	pixels: Uint32Array,
	width: number,
	options: MatchOptions,
): Generator<number, Refs> {
	let size = pixels.length;
	let lengths = new Int32Array(size);
	let values = new Int32Array(size);
	let count = 0;
	let chainLimit = options.chain;
	let window = Math.min(options.window, MAX_DISTANCE);
	let nice = Math.min(options.nice, MAX_COPY);
	let lazy = options.lazy;
	let head = chainLimit > 0 ? new Int32Array(1 << HASH_BITS).fill(-1) : new Int32Array(0);
	let previous = chainLimit > 0 ? new Int32Array(size) : new Int32Array(0);
	let inserted = 0;
	let result = { length: 0, distance: 0 };
	let reported = 0;
	let probes = 0;
	let at = 0;

	/** Adds every position before `to` to the chains. */
	let insertUpTo = (to: number) => {
		let end = Math.min(to, size - 1);
		for (; inserted < end; inserted++) {
			let key = pairHash(pixels, inserted);
			previous[inserted] = head[key] as number;
			head[key] = inserted;
		}
	};

	/** The longest copy for position `position` into `result`. */
	let search = (position: number) => {
		let limit = Math.min(MAX_COPY, size - position);
		let best = 0;
		let bestDistance = 0;
		if (position >= 1) {
			let length = matchLength(pixels, position - 1, position, limit);
			if (length >= 3) {
				best = length;
				bestDistance = 1;
			}
		}
		if (position >= width && best < nice) {
			let length = matchLength(pixels, position - width, position, limit);
			if (length >= 3 && length > best) {
				best = length;
				bestDistance = width;
			}
		}
		if (chainLimit > 0 && best < nice && limit >= 2) {
			insertUpTo(position);
			let candidate = head[pairHash(pixels, position)] as number;
			let tries = chainLimit;
			let floor = position - window;
			while (candidate >= 0 && candidate >= floor && tries-- > 0) {
				probes++;
				if (pixels[candidate + best] === pixels[position + best]) {
					let length = matchLength(pixels, candidate, position, limit);
					probes += length >> 4;
					if (length > best && length >= 4) {
						best = length;
						bestDistance = position - candidate;
						if (length >= nice) break;
					}
				}
				candidate = previous[candidate] as number;
			}
		}
		result.length = best;
		result.distance = bestDistance;
	};

	while (at < size) {
		search(at);
		let length = result.length;
		let distance = result.distance;
		if (length > 0 && lazy && length < nice && at + 1 < size) {
			search(at + 1);
			if (result.length > length + 1) {
				lengths[count] = 0;
				values[count++] = pixels[at] as number;
				at++;
				length = result.length;
				distance = result.distance;
			}
		}
		if (length > 0) {
			lengths[count] = length;
			values[count++] = distanceCode(distance, width);
			at += length;
		} else {
			lengths[count] = 0;
			values[count++] = pixels[at] as number;
			at++;
		}
		if (at - reported >= REFS_STEP || probes >= PROBE_STEP) {
			yield at - reported;
			reported = at;
			probes = 0;
		}
	}
	return { lengths, values, count };
}

/** Bits of the single-entry hash table {@link greedyRefs} looks copies up in. */
const GREEDY_HASH_BITS = 14;

/**
 * Parses `pixels`, `width` wide, in one greedy pass for the fastest effort: the left and upper
 * neighbors plus one hash candidate per pixel, with literals a `cacheBits`-bit color cache
 * holds already turned into cache hits, so the tokens are ready to count and write.
 *
 * @yields The pixels parsed since the last yield, about one row at a time
 */
export function* greedyRefs(
	pixels: Uint32Array,
	width: number,
	cacheBits: number,
): Generator<number, Refs> {
	let size = pixels.length;
	let lengths = new Int32Array(size);
	let values = new Int32Array(size);
	let count = 0;
	let head = new Int32Array(1 << GREEDY_HASH_BITS).fill(-1);
	let shift = 32 - GREEDY_HASH_BITS;
	let cache = new Int32Array(1 << cacheBits);
	let cacheShift = 32 - cacheBits;
	let useCache = cacheBits > 0;
	let reported = 0;
	let at = 0;
	while (at < size) {
		let pixel = pixels[at] as number;
		let limit = Math.min(MAX_COPY, size - at);
		let best = 0;
		let distance = 0;
		if (at >= 1 && pixels[at - 1] === pixel) {
			let length = matchLength(pixels, at - 1, at, limit);
			if (length >= 3) {
				best = length;
				distance = 1;
			}
		}
		if (at >= width && best < limit && pixels[at - width] === pixel) {
			let length = matchLength(pixels, at - width, at, limit);
			if (length >= 3 && length > best) {
				best = length;
				distance = width;
			}
		}
		if (limit >= 2) {
			let key =
				(Math.imul(pixel, 0x1e35a7bd) + Math.imul(pixels[at + 1] as number, 0x6b43a9b5)) >>> shift;
			let candidate = head[key] as number;
			head[key] = at;
			if (
				candidate >= 0 &&
				at - candidate <= MAX_DISTANCE &&
				best < limit &&
				pixels[candidate + best] === pixels[at + best]
			) {
				let length = matchLength(pixels, candidate, at, limit);
				if (length > best && length >= 4) {
					best = length;
					distance = at - candidate;
				}
			}
		}
		if (best > 0) {
			lengths[count] = best;
			values[count++] = distanceCode(distance, width);
			let end = at + best;
			if (useCache) {
				for (let position = at; position < end; position++) {
					let copied = pixels[position] as number;
					cache[Math.imul(copied, CACHE_MULTIPLIER) >>> cacheShift] = copied;
				}
			}
			at = end;
		} else {
			if (useCache) {
				let slot = Math.imul(pixel, CACHE_MULTIPLIER) >>> cacheShift;
				if (cache[slot] === (pixel | 0)) {
					lengths[count] = -1;
					values[count++] = slot;
					at++;
					continue;
				}
				cache[slot] = pixel;
			}
			lengths[count] = 0;
			values[count++] = pixel;
			at++;
		}
		if (at - reported >= width) {
			yield at - reported;
			reported = at;
		}
	}
	return { lengths, values, count };
}

/**
 * The color cache size, in bits from 0 to {@link MAX_CACHE_BITS}, that codes the literals of
 * `refs` in the fewest bits by an entropy estimate. Candidates are tried largest first, and the
 * search stops once two in a row cost more than the best, as the cost falls toward one size.
 *
 * @yields Pixels visited, every {@link TOKEN_STEP}
 */
export function* chooseCacheBits(
	refs: Refs,
	pixels: Uint32Array,
	candidates: ReadonlyArray<number>,
): Generator<number, number> {
	if (candidates.length === 0) return 0;
	if (candidates.length === 1) return candidates[0] as number;
	let histograms = {
		green: new Uint32Array(256 + (1 << MAX_CACHE_BITS)),
		red: new Uint32Array(256),
		blue: new Uint32Array(256),
		alpha: new Uint32Array(256),
	};
	let cache = new Int32Array(1 << MAX_CACHE_BITS);
	let best = 0;
	let bestCost = Infinity;
	let worse = 0;
	for (let bits of [...candidates].sort((a, b) => b - a)) {
		let cost = yield* cacheCost(refs, pixels, bits, histograms, cache);
		if (cost < bestCost) {
			bestCost = cost;
			best = bits;
			worse = 0;
		} else if (++worse === 2) {
			break;
		}
	}
	return best;
}

/** Scratch counts for {@link cacheCost}, reused across candidates. */
interface CacheHistograms {
	green: Uint32Array;
	red: Uint32Array;
	blue: Uint32Array;
	alpha: Uint32Array;
}

/**
 * The estimated bits for the literals of `refs` under a `bits`-bit color cache, plus a charge
 * for the cache's larger green code. Every pixel, copied or literal, enters the simulated
 * cache, as it does in the decoder's.
 *
 * @yields Pixels visited, every {@link TOKEN_STEP}
 */
function* cacheCost(
	refs: Refs,
	pixels: Uint32Array,
	bits: number,
	histograms: CacheHistograms,
	cache: Int32Array,
): Generator<number, number> {
	let { green, red, blue, alpha } = histograms;
	green.fill(0);
	red.fill(0);
	blue.fill(0);
	alpha.fill(0);
	let size = bits > 0 ? 1 << bits : 0;
	cache.fill(0, 0, Math.max(1, size));
	let shift = 32 - bits;
	let lengths = refs.lengths;
	let position = 0;
	let step = TOKEN_STEP;
	for (let index = 0; index < refs.count; index++) {
		if (position >= step) {
			yield TOKEN_STEP;
			step = position + TOKEN_STEP;
		}
		let length = lengths[index] as number;
		if (length > 0) {
			if (size > 0) {
				for (let end = position + length; position < end; position++) {
					let pixel = pixels[position] as number;
					cache[Math.imul(pixel, CACHE_MULTIPLIER) >>> shift] = pixel;
				}
			} else {
				position += length;
			}
			continue;
		}
		let pixel = pixels[position++] as number;
		if (size > 0) {
			let key = Math.imul(pixel, CACHE_MULTIPLIER) >>> shift;
			if (cache[key] === (pixel | 0)) {
				green[256 + key] = (green[256 + key] as number) + 1;
				continue;
			}
			cache[key] = pixel;
		}
		let g = (pixel >>> 8) & 0xff;
		green[g] = (green[g] as number) + 1;
		let r = (pixel >>> 16) & 0xff;
		red[r] = (red[r] as number) + 1;
		let b = pixel & 0xff;
		blue[b] = (blue[b] as number) + 1;
		let a = pixel >>> 24;
		alpha[a] = (alpha[a] as number) + 1;
	}
	return (
		entropyBits(green) + entropyBits(red) + entropyBits(blue) + entropyBits(alpha) + size * 0.5
	);
}

/**
 * Turns the literals of `refs` that a `bits`-bit color cache holds into cache hits.
 *
 * @yields Pixels visited, every {@link TOKEN_STEP}
 */
export function* applyCache(
	refs: Refs,
	pixels: Uint32Array,
	bits: number,
): Generator<number, void> {
	if (bits === 0) return;
	let cache = new Int32Array(1 << bits);
	let shift = 32 - bits;
	let position = 0;
	let step = TOKEN_STEP;
	for (let index = 0; index < refs.count; index++) {
		if (position >= step) {
			yield TOKEN_STEP;
			step = position + TOKEN_STEP;
		}
		let length = refs.lengths[index] as number;
		if (length > 0) {
			for (let end = position + length; position < end; position++) {
				let pixel = pixels[position] as number;
				cache[Math.imul(pixel, CACHE_MULTIPLIER) >>> shift] = pixel;
			}
			continue;
		}
		let pixel = pixels[position++] as number;
		let key = Math.imul(pixel, CACHE_MULTIPLIER) >>> shift;
		if (cache[key] === (pixel | 0)) {
			refs.lengths[index] = -1;
			refs.values[index] = key;
		} else {
			cache[key] = pixel;
		}
	}
}

/** Bits to code a symbol stream with these counts at its Shannon entropy. */
export function entropyBits(counts: ArrayLike<number>): number {
	let total = 0;
	let sum = 0;
	for (let index = 0; index < counts.length; index++) {
		let count = counts[index] as number;
		if (count === 0) continue;
		total += count;
		sum += count * Math.log2(count);
	}
	return total === 0 ? 0 : total * Math.log2(total) - sum;
}
