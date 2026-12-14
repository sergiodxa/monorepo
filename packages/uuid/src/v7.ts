/**
 * Time-ordered UUID generation: version 7 values whose string order follows the order they
 * were generated in, including several in the same millisecond, so primary keys append to
 * their index and an id alone can page a listing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { BYTE_HEX, ENTROPY, take } from "./lib/entropy.js";

import type { UUID } from "./index.js";

/** Largest value the 12-bit `rand_a` counter holds before the timestamp has to advance. */
const COUNTER_MAX = 0xfff;

/**
 * The last timestamp written, the counter beside it, and the timestamp's hyphenated hex, which
 * every value of that millisecond starts with. Keeping the timestamp from going backwards is
 * what makes each value sort after the last.
 */
const CLOCK = { timestamp: -1, counter: 0, prefix: "" };

/**
 * Generates a version 7 UUID (RFC 9562): a 48-bit Unix millisecond timestamp, a 12-bit
 * counter that increments within a millisecond, and 62 random bits. Each value sorts after
 * the previous one from the same isolate, even while `Date.now()` stays put.
 *
 * @returns A UUIDv7, narrowed to {@link UUID}.
 * @example
 * let first = generateUUID();
 * let second = generateUUID();
 * first < second; // true
 */
export function generateUUID(): UUID {
	advance(Date.now());

	let at = take(8);
	let bytes = ENTROPY.bytes;
	let counter = CLOCK.counter;

	return (CLOCK.prefix +
		BYTE_HEX[0x70 | (counter >> 8)]! +
		BYTE_HEX[counter & 0xff]! +
		"-" +
		BYTE_HEX[0x80 | (bytes[at]! & 0x3f)]! +
		BYTE_HEX[bytes[at + 1]!]! +
		"-" +
		BYTE_HEX[bytes[at + 2]!]! +
		BYTE_HEX[bytes[at + 3]!]! +
		BYTE_HEX[bytes[at + 4]!]! +
		BYTE_HEX[bytes[at + 5]!]! +
		BYTE_HEX[bytes[at + 6]!]! +
		BYTE_HEX[bytes[at + 7]!]!) as UUID;
}

/**
 * The Unix millisecond timestamp a version 7 UUID starts with: the moment it was generated.
 * The first 48 bits carry it for v7 only, so check `getVersion` first for a UUID of
 * unknown origin.
 *
 * @param id - A version 7 UUID
 * @returns Milliseconds since the Unix epoch.
 * @example
 * new Date(getTimestamp(generateUUID())); // now
 */
export function getTimestamp(id: UUID): number {
	return Number.parseInt(id.slice(0, 8) + id.slice(9, 13), 16);
}

/**
 * Moves the clock to `now`, or past the last timestamp when `now` is not later than it.
 * A new millisecond seeds the counter randomly below its midpoint, leaving at least 2048
 * increments; exhausting them moves the timestamp one millisecond ahead, as RFC 9562 allows.
 *
 * @param now Current Unix time in milliseconds.
 */
function advance(now: number) {
	if (now > CLOCK.timestamp) {
		start(now);
		return;
	}

	CLOCK.counter++;
	if (CLOCK.counter <= COUNTER_MAX) return;

	start(CLOCK.timestamp + 1);
}

/**
 * Moves the clock to a new millisecond: writes its `xxxxxxxx-xxxx-` prefix once for every value
 * it stamps, and seeds the counter.
 *
 * @param timestamp The new Unix time in milliseconds, later than the last.
 */
function start(timestamp: number) {
	let hex = timestamp.toString(16).padStart(12, "0");
	CLOCK.timestamp = timestamp;
	CLOCK.prefix = `${hex.slice(0, 8)}-${hex.slice(8)}-`;
	CLOCK.counter = seed();
}

/**
 * Picks a random starting counter with its top bit clear, so the first value of a
 * millisecond is unpredictable and still leaves half the counter's range to increment into.
 *
 * @returns An integer in `[0, 0x7ff]`.
 */
function seed() {
	let at = take(2);
	return ((ENTROPY.bytes[at]! << 8) | ENTROPY.bytes[at + 1]!) & 0x7ff;
}
