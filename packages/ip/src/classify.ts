/**
 * Longest-prefix classification against the special-purpose table, including the
 * three IPv6 forms that carry an IPv4 address inside. `IP` reads classification
 * through these helpers so the published table stays free of matching logic.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Address } from "./address.js";
import type { Classification } from "./special-purpose.js";

import { ADDRESS_BITS, maskAddress, parseAddress } from "./address.js";
import { SPECIAL_PURPOSE_RANGES } from "./special-purpose.js";

/**
 * The IPv6 prefixes that carry an IPv4 address, and the bit offset it starts at:
 * IPv4-mapped (RFC 4291), NAT64 (RFC 6052) and 6to4 (RFC 3056).
 */
const EMBEDDING_RANGES: readonly { range: string; offset: number }[] = [
	{ range: "::ffff:0:0/96", offset: 96 },
	{ range: "64:ff9b::/96", offset: 96 },
	{ range: "2002::/16", offset: 16 },
];

/** A row with its range parsed, ready to match against. */
interface ParsedRow {
	network: Address;
	prefix: number;
	classification: Classification;
}

/**
 * The parsed table, longest prefix first so the first match is the most specific.
 * Filled on first use, keeping module evaluation free of work.
 */
const PARSED_ROWS: ParsedRow[] = [];

/** The parsed embedding prefixes, filled on first use. */
const PARSED_EMBEDDINGS: { network: Address; prefix: number; offset: number }[] = [];

/**
 * Splits a table row's `network/prefix` text. The tables are written by hand and
 * their tests classify the first and last address of every row, which fails for a
 * row this drops.
 *
 * @param range - A range from one of the tables.
 * @returns The network and prefix length, or an empty list for a malformed row.
 */
function parseRow(range: string): { network: Address; prefix: number }[] {
	let [text = "", prefix = ""] = range.split("/");
	let network = parseAddress(text);
	return network === null ? [] : [{ network, prefix: Number(prefix) }];
}

/**
 * Whether an address sits inside a network.
 *
 * @param address - The address to test.
 * @param network - The network's first address.
 * @param prefix - The network's prefix length.
 * @returns `true` for the same version and the same leading `prefix` bits.
 */
function inNetwork(address: Address, network: Address, prefix: number): boolean {
	return (
		address.version === network.version && maskAddress(address, prefix).value === network.value
	);
}

/**
 * The IPv4 address an IPv6 address carries inside it, so an address like
 * `::ffff:169.254.169.254` is judged by the IPv4 it reaches.
 *
 * @param address - Any address.
 * @returns The embedded IPv4, or `null` for IPv4 and for IPv6 outside the three prefixes.
 */
export function embeddedIPv4(address: Address): Address | null {
	if (address.version === 4) return null;

	if (PARSED_EMBEDDINGS.length === 0) {
		for (let row of EMBEDDING_RANGES) {
			PARSED_EMBEDDINGS.push(
				...parseRow(row.range).map((parsed) => ({ ...parsed, offset: row.offset })),
			);
		}
	}

	for (let { network, prefix, offset } of PARSED_EMBEDDINGS) {
		if (!inNetwork(address, network, prefix)) continue;
		let shift = BigInt(ADDRESS_BITS[6] - offset - ADDRESS_BITS[4]);
		return { version: 4, value: (address.value >> shift) & 0xffff_ffffn };
	}

	return null;
}

/**
 * Classifies an address by its most specific row, after unwrapping an embedded
 * IPv4, so `::ffff:10.0.0.1` is `private` and `::ffff:8.8.8.8` is `public`.
 *
 * @param address - Any address.
 * @returns The classification of the most specific row, or `public` when none matches.
 */
export function classify(address: Address): Classification {
	let inner = embeddedIPv4(address);
	if (inner !== null) return classify(inner);

	if (PARSED_ROWS.length === 0) {
		let rows = SPECIAL_PURPOSE_RANGES.flatMap((row) =>
			parseRow(row.range).map((parsed) => ({ ...parsed, classification: row.classification })),
		);
		PARSED_ROWS.push(...rows.sort((a, b) => b.prefix - a.prefix));
	}

	let row = PARSED_ROWS.find(({ network, prefix }) => inNetwork(address, network, prefix));
	return row?.classification ?? "public";
}
