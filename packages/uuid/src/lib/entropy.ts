/**
 * The random bytes and hex table the generators write values from: one large Web Crypto draw
 * handed out a few bytes at a time, so a value costs a slice of a draw rather than a call into
 * the runtime, and every byte is spelled by one table read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Every byte as two lowercase hex digits. */
export const BYTE_HEX = Array.from({ length: 256 }, (_, byte) =>
	byte.toString(16).padStart(2, "0"),
);

/**
 * The pool's bytes and the first unread one; `offset` past the end means the next take refills
 * it. Read the bytes at the offset {@link take} answers, before the next take.
 */
export const ENTROPY = { bytes: new Uint8Array(4096), offset: 4096 };

/**
 * Reserves `count` unread random bytes, refilling the pool when too few are left, so no byte is
 * ever handed out twice.
 *
 * @param count Bytes to reserve, at most the pool's 4096.
 * @returns The offset of the first reserved byte in `ENTROPY.bytes`.
 */
export function take(count: number): number {
	if (ENTROPY.offset + count > ENTROPY.bytes.length) {
		crypto.getRandomValues(ENTROPY.bytes);
		ENTROPY.offset = 0;
	}
	let at = ENTROPY.offset;
	ENTROPY.offset += count;
	return at;
}
