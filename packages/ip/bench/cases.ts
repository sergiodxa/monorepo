/**
 * Every case the IP benchmarks time: validating and canonicalizing client addresses,
 * classifying them before a server-side fetch, and parsing and matching an allow list of
 * CIDR rules, against ipaddr.js, ip-address and is-ip. `bun run bench --only ip` reads this.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, Suite } from "@sdxc/bench";

import { defineCase } from "@sdxc/bench";
import { isSuccess, unwrap } from "@sdxc/result";
import { Address4, Address6 } from "ip-address";
import ipaddr from "ipaddr.js";
import { isIP } from "is-ip";

import { IP } from "../src/index.js";

import { cidrRules, clientAddresses, guardedAddresses } from "./corpus.js";

/** How many client addresses each per-address case reads in one call. */
const ADDRESSES = 20_000;

/** How many rules the allow list holds. */
const RULES = 300;

/** How many addresses the allow-list case matches against every rule in one call. */
const MATCHED = 4_000;

/** How many times the rule-parsing case reads the whole list in one call. */
const TIMES = 40;

/** An allow-list case's input: the addresses to check and the rules, parsed by each library. */
interface MatchInput {
	addresses: string[];
	ours: IP.Range[];
	ipaddr: [ipaddr.IPv4 | ipaddr.IPv6, number][];
	ipAddress: (Address4 | Address6)[];
}

/**
 * Compares two outputs element by element, so a verdict names the first input on which
 * a library answers differently.
 */
function compare(output: unknown, reference: unknown): string | undefined {
	if (!Array.isArray(output) || !Array.isArray(reference)) return "not a list";
	if (output.length !== reference.length)
		return `${output.length} answers, not ${reference.length}`;
	for (let index = 0; index < reference.length; index++) {
		if (output[index] !== reference[index]) {
			return `answers ${JSON.stringify(output[index])} at ${index}, not ${JSON.stringify(reference[index])}`;
		}
	}
	return undefined;
}

/**
 * Runs `work` {@link TIMES} times and answers the last result, so a call stays long enough
 * to time steadily.
 */
function repeat<T>(work: () => T): T {
	let result = work();
	for (let round = 1; round < TIMES; round++) result = work();
	return result;
}

/** ip-address's class for the text, chosen the way its callers do, by the colon. */
function ipAddress(text: string): Address4 | Address6 {
	return text.includes(":") ? new Address6(text) : new Address4(text);
}

/** Validating header values, a tenth of which are no address at all. */
const VALIDATE_CASE: BenchCase = defineCase({
	name: `validate ${ADDRESSES.toLocaleString("en")} client addresses`,
	input: () => clientAddresses(ADDRESSES, { invalid: true, mapped: true }),
	libraries: [
		{ name: "@sdxc/ip", run: (input) => input.map((text) => isSuccess(IP.parse(text))) },
		{
			name: "ipaddr.js",
			package: "ipaddr.js",
			run: (input) => input.map((text) => ipaddr.isValid(text)),
		},
		{
			name: "ip-address",
			package: "ip-address",
			run: (input) => input.map((text) => Address4.isValid(text) || Address6.isValid(text)),
		},
		{ name: "is-ip", package: "is-ip", run: (input) => input.map((text) => isIP(text)) },
	],
});

/** Parsing addresses and printing the one spelling a log, a map key or a column stores. */
const CANONICAL_CASE: BenchCase = defineCase({
	name: `canonicalize ${ADDRESSES.toLocaleString("en")} client addresses`,
	input: () => clientAddresses(ADDRESSES, { invalid: false, mapped: false }),
	libraries: [
		{
			name: "@sdxc/ip",
			run: (input) => input.map((text) => unwrap(IP.parse(text)).toString()),
		},
		{
			name: "ipaddr.js",
			package: "ipaddr.js",
			run: (input) => input.map((text) => ipaddr.parse(text).toString()),
		},
		{
			name: "ip-address",
			package: "ip-address",
			run: (input) => input.map((text) => ipAddress(text).correctForm()),
		},
	],
});

/** Deciding whether each address is on the public internet, as an outbound-request guard does. */
const CLASSIFY_CASE: BenchCase = defineCase({
	name: `classify ${ADDRESSES.toLocaleString("en")} addresses as public or not`,
	input: () => guardedAddresses(ADDRESSES),
	libraries: [
		{
			name: "@sdxc/ip",
			run: (input) => input.map((text) => unwrap(IP.parse(text)).isPublic),
		},
		{
			name: "ipaddr.js",
			package: "ipaddr.js",
			run: (input) => input.map((text) => ipaddr.process(text).range() === "unicast"),
		},
	],
});

/** Reading an allow list from configuration into ranges. */
const PARSE_RULES_CASE: BenchCase = defineCase({
	name: `parse ${RULES} CIDR rules, ×${TIMES}`,
	input: () => cidrRules(RULES),
	libraries: [
		{
			name: "@sdxc/ip",
			run: (input) => repeat(() => input.map((text) => unwrap(IP.Range.parse(text)).toString())),
		},
		{
			name: "ipaddr.js",
			package: "ipaddr.js",
			run: (input) =>
				repeat(() =>
					input.map((text) => {
						let [network, prefix] = ipaddr.parseCIDR(text);
						return `${network.toString()}/${prefix}`;
					}),
				),
		},
		{
			name: "ip-address",
			package: "ip-address",
			run: (input) =>
				repeat(() =>
					input.map((text) => {
						let range = ipAddress(text);
						return `${range.correctForm()}/${range.subnetMask}`;
					}),
				),
		},
	],
});

/**
 * Builds the allow-list case's input: client addresses with one in four taken from inside
 * a rule, so both answers occur, and the rules parsed by each library ahead of timing.
 */
function matchInput(): MatchInput {
	let rules = cidrRules(RULES);
	let addresses = clientAddresses(MATCHED, { invalid: false, mapped: false }).map((text, index) =>
		index % 4 === 0 ? ((rules[index % RULES] ?? "").split("/")[0] ?? "") : text,
	);
	return {
		addresses,
		ours: rules.map((text) => unwrap(IP.Range.parse(text))),
		ipaddr: rules.map((text) => ipaddr.parseCIDR(text)),
		ipAddress: rules.map((text) => ipAddress(text)),
	};
}

/** Checking each client address against every rule of an allow list. */
const MATCH_CASE: BenchCase = defineCase({
	name: `match ${MATCHED.toLocaleString("en")} addresses against ${RULES} CIDR rules`,
	input: matchInput,
	libraries: [
		{
			name: "@sdxc/ip",
			run: (input) =>
				input.addresses.map((text) => {
					let ip = unwrap(IP.parse(text));
					return input.ours.some((range) => range.contains(ip));
				}),
		},
		{
			name: "ipaddr.js",
			package: "ipaddr.js",
			run: (input) =>
				input.addresses.map((text) => {
					let ip = ipaddr.parse(text);
					return input.ipaddr.some(
						([network, prefix]) => ip.kind() === network.kind() && ip.match(network, prefix),
					);
				}),
		},
		{
			name: "ip-address",
			package: "ip-address",
			run: (input) =>
				input.addresses.map((text) => {
					let ip = ipAddress(text);
					return input.ipAddress.some(
						(range) => ip.v4 === range.v4 && ip.isInSubnet(range as Address4 & Address6),
					);
				}),
		},
	],
});

export const SUITE: Suite = {
	layout: "tables",
	verify: compare,
	cases: [VALIDATE_CASE, CANONICAL_CASE, CLASSIFY_CASE, PARSE_RULES_CASE, MATCH_CASE],
};
