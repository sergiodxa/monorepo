/**
 * The numeric form every address and range in the package is built on: the address as
 * its 16-bit groups. Parsing text into it, printing it as RFC 5952 canonical text and
 * matching it against a prefix live here, so both classes agree on one spelling.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * An address as its 16-bit groups, most significant first: two for IPv4, eight for
 * IPv6, so the length is the version. Every group stays a small integer, which keeps
 * parsing, masking and comparison in integer arithmetic on every engine.
 */
export type Address = number[];

/** How many bits an address of each version holds. */
export const ADDRESS_BITS = { 4: 32, 6: 128 } as const;

/** Character codes the parsers compare against. */
const DOT = 46;
const COLON = 58;
const ZERO = 48;
const NINE = 57;
const OPEN_BRACKET = 91;
const CLOSE_BRACKET = 93;

/**
 * The value of a hexadecimal digit by character code, or `-1` for any other character,
 * covering every code below 128 so a lookup never leaves the table for ASCII text.
 */
const HEX_VALUES: Int8Array = buildHexValues();

/** Fills {@link HEX_VALUES}: digits and both cases of `a`–`f`. */
function buildHexValues(): Int8Array {
	let table = new Int8Array(128).fill(-1);
	for (let digit = 0; digit < 10; digit++) table[ZERO + digit] = digit;
	for (let letter = 0; letter < 6; letter++) {
		table[97 + letter] = 10 + letter;
		table[65 + letter] = 10 + letter;
	}
	return table;
}

/**
 * The version an address's group count stands for.
 *
 * @param address - The address's groups.
 * @returns `4` for two groups, `6` for eight.
 */
export function versionOf(address: Address): 4 | 6 {
	return address.length === 2 ? 4 : 6;
}

/**
 * Reads a dotted quad between `start` and `end` and appends it to `groups` as two groups.
 * Octets are decimal as `URL` prints them, without a leading zero, so `010` is refused
 * rather than read as ten by one parser and eight by another.
 *
 * @param text - The text holding the quad.
 * @param start - Where the quad starts.
 * @param end - Where it must end.
 * @param groups - The groups to append to.
 * @returns Whether the text was exactly four octets; octal, hex and bare integers fail.
 */
function readIPv4(text: string, start: number, end: number, groups: Address): boolean {
	let index = start;
	let high = 0;
	for (let octets = 1; octets <= 4; octets++) {
		if (index >= end) return false;
		let code = text.charCodeAt(index++);
		if (code < ZERO || code > NINE) return false;
		let octet = code - ZERO;
		if (octet !== 0) {
			for (let digits = 1; digits < 3 && index < end; digits++) {
				code = text.charCodeAt(index);
				if (code < ZERO || code > NINE) break;
				octet = octet * 10 + code - ZERO;
				index++;
			}
			if (octet > 255) return false;
		}

		if (octets === 2) groups.push(high * 256 + octet);
		else if (octets === 4) groups.push(high * 256 + octet);
		else high = octet;

		if (octets === 4) return index === end;
		if (index >= end || text.charCodeAt(index) !== DOT) return false;
		index++;
	}
	return false;
}

/**
 * Reads IPv6 text between `start` and `end`. A `::` must stand for at least one group, a
 * dotted quad may only end the address, and a zone identifier (`%eth0`) fails, since no
 * URL a Worker fetches carries one.
 *
 * @param text - The text holding the address, without brackets.
 * @param start - Where the address starts.
 * @param end - Where it must end.
 * @returns The eight groups, or `null` when the text is not an address.
 */
function readIPv6(text: string, start: number, end: number): Address | null {
	let groups: Address = [];
	let compressAt = -1;
	let index = start;

	if (index + 1 < end && text.charCodeAt(index) === COLON) {
		if (text.charCodeAt(index + 1) !== COLON) return null;
		compressAt = 0;
		index += 2;
	}

	while (index < end || compressAt === -1) {
		let groupStart = index;
		let value = 0;
		while (index < end) {
			let code = text.charCodeAt(index);
			let digit = code < 128 ? (HEX_VALUES[code] ?? -1) : -1;
			if (digit === -1) break;
			value = value * 16 + digit;
			index++;
		}

		let digits = index - groupStart;
		if (digits === 0) return null;
		if (index < end && text.charCodeAt(index) === DOT) {
			if (groups.length > 6 || !readIPv4(text, groupStart, end, groups)) return null;
			break;
		}
		if (digits > 4 || groups.length === 8) return null;
		groups.push(value);

		if (index === end) break;
		if (text.charCodeAt(index++) !== COLON) return null;
		if (index < end && text.charCodeAt(index) === COLON) {
			if (compressAt !== -1) return null;
			compressAt = groups.length;
			index++;
		} else if (index === end) {
			return null;
		}
	}

	if (compressAt === -1) return groups.length === 8 ? groups : null;
	let missing = 8 - groups.length;
	if (missing < 1) return null;
	groups.splice(compressAt, 0, ...ZERO_RUNS[missing]!);
	return groups;
}

/** Runs of zero groups by length, so expanding a `::` copies a ready list. */
const ZERO_RUNS: readonly (readonly number[])[] = Array.from({ length: 9 }, (_, length) =>
	Array.from({ length }, () => 0),
);

/**
 * Reads the text a URL host, a header or a DNS answer carries into an address, between
 * `start` and `end` so a range's address is read in place. Brackets are accepted around
 * IPv6 only, the way a URL host spells it.
 *
 * @param text - The address as written.
 * @param start - Where the address starts.
 * @param end - Where it ends.
 * @returns The address, or `null` when the text is not one.
 */
export function parseAddress(text: string, start = 0, end: number = text.length): Address | null {
	if (
		end - start >= 2 &&
		text.charCodeAt(start) === OPEN_BRACKET &&
		text.charCodeAt(end - 1) === CLOSE_BRACKET
	) {
		return readIPv6(text, start + 1, end - 1);
	}

	let colon = text.indexOf(":", start);
	if (colon !== -1 && colon < end) return readIPv6(text, start, end);

	let groups: Address = [];
	return readIPv4(text, start, end, groups) ? groups : null;
}

/** IPv4-mapped addresses (`::ffff:0:0/96`) print their last 32 bits as a dotted quad. */
function isMapped(address: Address): boolean {
	return (
		address[0] === 0 &&
		address[1] === 0 &&
		address[2] === 0 &&
		address[3] === 0 &&
		address[4] === 0 &&
		address[5] === 0xffff
	);
}

/**
 * Prints two groups as a dotted quad.
 *
 * @param high - The first two octets.
 * @param low - The last two octets.
 * @returns Four decimal octets.
 */
function formatIPv4(high: number, low: number): string {
	return `${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`;
}

/**
 * Prints eight groups as RFC 5952 text: lowercase, no leading zeros, and the longest run
 * of two or more zero groups compressed, the first one on a tie. An IPv4-mapped address
 * ends in a dotted quad, as section 5 of the RFC recommends.
 *
 * @param address - The IPv6 address.
 * @returns The canonical text.
 */
function formatIPv6(address: Address): string {
	if (isMapped(address)) return `::ffff:${formatIPv4(address[6]!, address[7]!)}`;

	let bestStart = -1;
	let bestLength = 1;
	let runStart = -1;
	for (let index = 0; index <= 8; index++) {
		if (index < 8 && address[index] === 0) {
			if (runStart === -1) runStart = index;
			continue;
		}
		if (runStart !== -1 && index - runStart > bestLength) {
			bestStart = runStart;
			bestLength = index - runStart;
		}
		runStart = -1;
	}

	if (bestStart === -1) return joinGroups(address, 0, 8);
	return `${joinGroups(address, 0, bestStart)}::${joinGroups(address, bestStart + bestLength, 8)}`;
}

/**
 * Prints groups `from` to `to` in lowercase hex joined by colons.
 *
 * @returns The groups, or an empty string for an empty span.
 */
function joinGroups(address: Address, from: number, to: number): string {
	if (from >= to) return "";
	let text = address[from]!.toString(16);
	for (let index = from + 1; index < to; index++) text += `:${address[index]!.toString(16)}`;
	return text;
}

/**
 * Prints an address as its one canonical spelling, so two spellings of the same
 * address always print the same string.
 *
 * @param address - The address to print.
 * @returns Dotted decimal for IPv4, RFC 5952 text for IPv6, without brackets.
 */
export function formatAddress(address: Address): string {
	return address.length === 2 ? formatIPv4(address[0]!, address[1]!) : formatIPv6(address);
}

/**
 * Clears every bit past the first `prefix`, giving the first address of the network
 * an address sits in.
 *
 * @param address - The address to mask.
 * @param prefix - How many leading bits to keep, already within the version's width.
 * @returns The network address, a new list.
 */
export function maskAddress(address: Address, prefix: number): Address {
	let masked = address.slice();
	let full = prefix >> 4;
	let rest = prefix & 15;
	if (full < masked.length) {
		masked[full] = rest === 0 ? 0 : masked[full]! & ((0xffff << (16 - rest)) & 0xffff);
		for (let index = full + 1; index < masked.length; index++) masked[index] = 0;
	}
	return masked;
}

/**
 * Whether an address shares its first `prefix` bits with a network of the same version.
 *
 * @param address - The address to test.
 * @param network - The network's first address.
 * @param prefix - The network's prefix length.
 * @returns `false` across versions, so an IPv4-mapped address is outside every IPv4 network.
 */
export function inNetwork(address: Address, network: Address, prefix: number): boolean {
	if (address.length !== network.length) return false;
	let full = prefix >> 4;
	for (let index = 0; index < full; index++) {
		if (address[index] !== network[index]) return false;
	}
	let rest = prefix & 15;
	return rest === 0 || (address[full]! ^ network[full]!) >> (16 - rest) === 0;
}

/**
 * Whether two addresses are the same version and the same value.
 *
 * @returns `true` when every group matches.
 */
export function sameAddress(left: Address, right: Address): boolean {
	if (left.length !== right.length) return false;
	for (let index = 0; index < left.length; index++) {
		if (left[index] !== right[index]) return false;
	}
	return true;
}
