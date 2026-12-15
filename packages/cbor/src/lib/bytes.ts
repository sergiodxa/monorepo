/**
 * Byte-string helpers shared by the decoder and the encoder: the bytewise order deterministic
 * map keys sort in, and a string form of bytes for use as a set key.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * Orders two ranges of one buffer bytewise, a shorter prefix first, as deterministic map keys
 * sort.
 *
 * @returns Negative, zero or positive as the left range sorts before, equal to or after the right.
 */
export function compareRanges(
	bytes: Uint8Array,
	leftStart: number,
	leftEnd: number,
	rightStart: number,
	rightEnd: number,
): number {
	let leftLength = leftEnd - leftStart;
	let rightLength = rightEnd - rightStart;
	let shared = Math.min(leftLength, rightLength);
	for (let index = 0; index < shared; index++) {
		let difference = (bytes[leftStart + index] as number) - (bytes[rightStart + index] as number);
		if (difference !== 0) return difference;
	}
	return leftLength - rightLength;
}

/**
 * A string with one character per byte, used as a set key for encoded map keys.
 *
 * @param bytes Any bytes.
 */
export function latin1(bytes: Uint8Array): string {
	let text = "";
	for (let index = 0; index < bytes.length; index += 0x1000) {
		text += String.fromCharCode(...bytes.subarray(index, index + 0x1000));
	}
	return text;
}
