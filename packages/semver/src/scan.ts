/**
 * The one SemVer 2.0.0 grammar every export reads through, as a character scanner that
 * writes a version's elements into one of two shared records instead of building objects, so
 * sorting and comparing allocate nothing per call.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * A version's elements as {@link scan} writes them: `prereleaseStart` and `prereleaseEnd`
 * bound the prerelease within the scanned text, and a release stores -1 in both. A digit run
 * longer than 15 characters is read with `Number()`, so every element equals what `Number()`
 * gives its digits.
 */
export interface Scanned {
	major: number;
	minor: number;
	patch: number;
	prereleaseStart: number;
	prereleaseEnd: number;
}

/** Where the left-hand version of a comparison is written, read straight after {@link scan}. */
export const LEFT: Scanned = {
	major: 0,
	minor: 0,
	patch: 0,
	prereleaseStart: -1,
	prereleaseEnd: -1,
};

/** Where the right-hand version of a comparison is written, read straight after {@link scan}. */
export const RIGHT: Scanned = {
	major: 0,
	minor: 0,
	patch: 0,
	prereleaseStart: -1,
	prereleaseEnd: -1,
};

/** The longest digit run summed by hand, which stays below 2^53. */
const EXACT_DIGITS = 15;

/** The class of a digit, which numeric identifiers are made of alone. */
const DIGIT = 1;

/** The class of a letter or `-`, either of which makes an identifier textual. */
export const WORD = 2;

/** Each ASCII code unit's class, zero for every character outside the identifier alphabet. */
export const CLASSES = new Uint8Array(128);
CLASSES.fill(DIGIT, 48, 58);
CLASSES.fill(WORD, 65, 91);
CLASSES.fill(WORD, 97, 123);
CLASSES[45] = WORD;

/**
 * Read `text` as a version into `into`: an optional `v`, three canonical core
 * elements (`0` or digits without a leading zero), an optional prerelease and optional build
 * metadata, which is checked and then ignored. Identifiers are non-empty runs of ASCII letters,
 * digits and `-`, and a prerelease identifier made only of digits carries no leading zero.
 *
 * @returns Whether `text` is a version; `into` holds its elements only when it is, and may
 *   hold some of a rejected text's.
 */
export function scan(text: string, into: Scanned): boolean {
	let length = text.length;
	let index = text.charCodeAt(0) === 118 ? 1 : 0;
	for (let part = 0; part < 3; part++) {
		if (index >= length) return false;
		let start = index;
		let code = text.charCodeAt(index++);
		let value = code - 48;
		if (code === 48) {
			if (index < length) {
				code = text.charCodeAt(index);
				if (code >= 48 && code <= 57) return false;
			}
		} else if (code >= 49 && code <= 57) {
			while (index < length) {
				code = text.charCodeAt(index);
				if (code < 48 || code > 57) break;
				value = value * 10 + code - 48;
				index++;
			}
			if (index - start > EXACT_DIGITS) value = Number(text.slice(start, index));
		} else return false;
		if (part === 0) into.major = value;
		else if (part === 1) into.minor = value;
		else into.patch = value;
		if (part < 2) {
			if (index >= length || text.charCodeAt(index) !== 46) return false;
			index++;
		}
	}
	let prereleaseStart = -1;
	let prereleaseEnd = -1;
	if (index < length) {
		let code = text.charCodeAt(index++);
		let prerelease = code === 45;
		if (prerelease) prereleaseStart = index;
		else if (code !== 43) return false;
		for (;;) {
			let first = index;
			let digits = true;
			while (index < length) {
				code = text.charCodeAt(index);
				let kind = code < 128 ? CLASSES[code] : 0;
				if (kind === 0) break;
				if (kind === WORD) digits = false;
				index++;
			}
			if (index === first) return false;
			if (prerelease && digits && index - first > 1 && text.charCodeAt(first) === 48) {
				return false;
			}
			if (index === length) break;
			code = text.charCodeAt(index++);
			if (code === 46) continue;
			if (!prerelease || code !== 43) return false;
			prerelease = false;
			prereleaseEnd = index - 1;
		}
		if (prereleaseStart >= 0 && prereleaseEnd < 0) prereleaseEnd = length;
	}
	into.prereleaseStart = prereleaseStart;
	into.prereleaseEnd = prereleaseEnd;
	return true;
}

/**
 * Order the identifiers of two prereleases, `left[leftStart, leftEnd)` against
 * `right[rightStart, rightEnd)`: numerically where both are numeric, by character otherwise,
 * a numeric identifier below a textual one, and a list that runs out first below the other.
 */
function prerelease(
	left: string,
	leftStart: number,
	leftEnd: number,
	right: string,
	rightStart: number,
	rightEnd: number,
): number {
	let one = leftStart;
	let other = rightStart;
	for (;;) {
		if (one >= leftEnd) return other >= rightEnd ? 0 : -1;
		if (other >= rightEnd) return 1;
		let oneEnd = one;
		let oneNumeric = true;
		while (oneEnd < leftEnd) {
			let code = left.charCodeAt(oneEnd);
			if (code === 46) break;
			if (code < 48 || code > 57) oneNumeric = false;
			oneEnd++;
		}
		let otherEnd = other;
		let otherNumeric = true;
		while (otherEnd < rightEnd) {
			let code = right.charCodeAt(otherEnd);
			if (code === 46) break;
			if (code < 48 || code > 57) otherNumeric = false;
			otherEnd++;
		}
		if (oneNumeric && otherNumeric) {
			if (oneEnd - one > EXACT_DIGITS || otherEnd - other > EXACT_DIGITS) {
				if (textual(left, one, oneEnd, right, other, otherEnd) !== 0) {
					return Number(left.slice(one, oneEnd)) - Number(right.slice(other, otherEnd));
				}
			} else {
				let order = numeric(left, one, oneEnd, right, other, otherEnd);
				if (order !== 0) return order;
			}
		} else if (oneNumeric) return -1;
		else if (otherNumeric) return 1;
		else {
			let order = textual(left, one, oneEnd, right, other, otherEnd);
			if (order !== 0) return order;
		}
		one = oneEnd + 1;
		other = otherEnd + 1;
	}
}

/** The difference between two numeric identifiers short enough to sum exactly. */
function numeric(
	left: string,
	leftStart: number,
	leftEnd: number,
	right: string,
	rightStart: number,
	rightEnd: number,
): number {
	let one = 0;
	for (let index = leftStart; index < leftEnd; index++)
		one = one * 10 + left.charCodeAt(index) - 48;
	let other = 0;
	for (let index = rightStart; index < rightEnd; index++) {
		other = other * 10 + right.charCodeAt(index) - 48;
	}
	return one - other;
}

/** Order two textual identifiers by UTF-16 code unit, a prefix ranking first. */
function textual(
	left: string,
	leftStart: number,
	leftEnd: number,
	right: string,
	rightStart: number,
	rightEnd: number,
): number {
	let length = Math.min(leftEnd - leftStart, rightEnd - rightStart);
	for (let offset = 0; offset < length; offset++) {
		let one = left.charCodeAt(leftStart + offset);
		let other = right.charCodeAt(rightStart + offset);
		if (one !== other) return one < other ? -1 : 1;
	}
	let difference = leftEnd - leftStart - (rightEnd - rightStart);
	if (difference === 0) return 0;
	return difference < 0 ? -1 : 1;
}

/**
 * Order the two versions last scanned into {@link LEFT} and {@link RIGHT}: the core elements
 * first, then the prerelease, with a prerelease ranking below the release it leads to.
 *
 * @returns A negative number when `left` comes first, zero when the two rank equally.
 */
export function precedence(left: string, right: string): number {
	if (LEFT.major !== RIGHT.major) return LEFT.major - RIGHT.major;
	if (LEFT.minor !== RIGHT.minor) return LEFT.minor - RIGHT.minor;
	if (LEFT.patch !== RIGHT.patch) return LEFT.patch - RIGHT.patch;
	let leftStart = LEFT.prereleaseStart;
	let rightStart = RIGHT.prereleaseStart;
	if (leftStart < 0) return rightStart < 0 ? 0 : 1;
	if (rightStart < 0) return -1;
	return prerelease(left, leftStart, LEFT.prereleaseEnd, right, rightStart, RIGHT.prereleaseEnd);
}
