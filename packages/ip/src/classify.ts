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

import { inNetwork, parseAddress } from "./address.js";
import { SPECIAL_PURPOSE_RANGES } from "./special-purpose.js";

/** A row with its range parsed, ready to match against. */
interface ParsedRow {
	network: Address;
	prefix: number;
	classification: Classification;
}

/**
 * The parsed table per version, longest prefix first so the first match is the most
 * specific. Filled on first use, keeping module evaluation free of work.
 */
const PARSED_ROWS: { 4: ParsedRow[]; 6: ParsedRow[] } = { 4: [], 6: [] };

/**
 * Parses the table into {@link PARSED_ROWS}. The tables are written by hand and their
 * tests classify the first and last address of every row, which fails for a row this drops.
 */
function parseTable(): void {
	let rows: ParsedRow[] = [];
	for (let row of SPECIAL_PURPOSE_RANGES) {
		let slash = row.range.indexOf("/");
		let network = parseAddress(row.range, 0, slash);
		if (network === null) continue;
		rows.push({
			network,
			prefix: Number(row.range.slice(slash + 1)),
			classification: row.classification,
		});
	}
	rows.sort((a, b) => b.prefix - a.prefix);
	for (let row of rows) PARSED_ROWS[row.network.length === 2 ? 4 : 6].push(row);
}

/**
 * The IPv4 address an IPv6 address carries inside it, so an address like
 * `::ffff:169.254.169.254` is judged by the IPv4 it reaches: IPv4-mapped
 * (`::ffff:0:0/96`, RFC 4291), NAT64 (`64:ff9b::/96`, RFC 6052) and 6to4 (`2002::/16`,
 * RFC 3056).
 *
 * @param address - Any address.
 * @returns The embedded IPv4, or `null` for IPv4 and for IPv6 outside the three prefixes.
 */
export function embeddedIPv4(address: Address): Address | null {
	if (address.length === 2) return null;
	let first = address[0];
	if (first === 0x2002) return [address[1]!, address[2]!];
	if (address[2] !== 0 || address[3] !== 0 || address[4] !== 0) return null;
	let mapped = first === 0 && address[1] === 0 && address[5] === 0xffff;
	let nat64 = first === 0x64 && address[1] === 0xff9b && address[5] === 0;
	if (mapped || nat64) return [address[6]!, address[7]!];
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

	if (PARSED_ROWS[4].length === 0) parseTable();
	let rows = PARSED_ROWS[address.length === 2 ? 4 : 6];
	for (let row of rows) {
		if (inNetwork(address, row.network, row.prefix)) return row.classification;
	}
	return "public";
}
