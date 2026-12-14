/**
 * Pins what the parsers accept and refuse, and how each accepted address prints,
 * classifies and unwraps, on the edge spellings a hand-written parser gets wrong: every
 * place a dotted quad, a `::`, a bracket or a stray character can sit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { IP } from "./index.js";

/** Accepted text with its version, canonical text, classification and embedded IPv4. */
const ACCEPTED: readonly (readonly [string, 4 | 6, string, IP.Classification, string | null])[] = [
	["[::ffff:1.2.3.4]", 6, "::ffff:1.2.3.4", "public", "1.2.3.4"],
	["::1.2.3.4", 6, "::102:304", "reserved", null],
	["1::1.2.3.4", 6, "1::102:304", "reserved", null],
	["1:2:3:4:5::1.2.3.4", 6, "1:2:3:4:5:0:102:304", "reserved", null],
	["ABCD:EF01::", 6, "abcd:ef01::", "reserved", null],
	["0000:0000::0000", 6, "::", "unspecified", null],
	["0:0:0:0:0:ffff:7f00:1", 6, "::ffff:127.0.0.1", "loopback", "127.0.0.1"],
	["::FFFF:127.0.0.1", 6, "::ffff:127.0.0.1", "loopback", "127.0.0.1"],
	["::ffff:0:0", 6, "::ffff:0.0.0.0", "unspecified", "0.0.0.0"],
	["::fffe:a00:1", 6, "::fffe:a00:1", "reserved", null],
	["2002:a00:1::", 6, "2002:a00:1::", "private", "10.0.0.1"],
	["2002:808:808::1", 6, "2002:808:808::1", "public", "8.8.8.8"],
	["64:ff9b::7f00:1", 6, "64:ff9b::7f00:1", "loopback", "127.0.0.1"],
	["64:ff9b::808:808", 6, "64:ff9b::808:808", "public", "8.8.8.8"],
	["64:ff9b:1::1", 6, "64:ff9b:1::1", "reserved", null],
	["100::1", 6, "100::1", "discard", null],
	["100:0:0:1::1", 6, "100:0:0:1::1", "reserved", null],
	["2001::1", 6, "2001::1", "teredo", null],
	["2001:1::1", 6, "2001:1::1", "public", null],
	["2001:1::4", 6, "2001:1::4", "reserved", null],
	["2001:db8:ffff::", 6, "2001:db8:ffff::", "documentation", null],
	["fe7f:ffff::", 6, "fe7f:ffff::", "reserved", null],
	["fec0::", 6, "fec0::", "reserved", null],
	["febf::", 6, "febf::", "link-local", null],
	["ff00::", 6, "ff00::", "multicast", null],
	["fbff::", 6, "fbff::", "reserved", null],
	["fc00::", 6, "fc00::", "unique-local", null],
	["1:0:0:2:0:0:0:3", 6, "1:0:0:2::3", "reserved", null],
	["1:0:0:2:0:0:3:4", 6, "1::2:0:0:3:4", "reserved", null],
	["0:1:0:0:0:1:0:0", 6, "0:1::1:0:0", "reserved", null],
	["1:0:0:0:1:0:0:0", 6, "1::1:0:0:0", "reserved", null],
	["0:0:1:0:0:1:0:0", 6, "::1:0:0:1:0:0", "reserved", null],
	["1:0:1:0:1:0:1:0", 6, "1:0:1:0:1:0:1:0", "reserved", null],
	["255.255.255.255", 4, "255.255.255.255", "reserved", null],
	["0.0.0.0", 4, "0.0.0.0", "unspecified", null],
	["192.0.0.8", 4, "192.0.0.8", "reserved", null],
	["192.0.0.9", 4, "192.0.0.9", "public", null],
	["192.0.0.11", 4, "192.0.0.11", "reserved", null],
	["198.17.255.255", 4, "198.17.255.255", "public", null],
	["198.20.0.0", 4, "198.20.0.0", "public", null],
	["100.63.255.255", 4, "100.63.255.255", "public", null],
	["100.128.0.0", 4, "100.128.0.0", "public", null],
	["223.255.255.255", 4, "223.255.255.255", "public", null],
	["9.255.255.255", 4, "9.255.255.255", "public", null],
	["172.15.255.255", 4, "172.15.255.255", "public", null],
	["172.32.0.0", 4, "172.32.0.0", "public", null],
	["[fe80::1]", 6, "fe80::1", "link-local", null],
	["1:2:3:4:5:6:7:8", 6, "1:2:3:4:5:6:7:8", "reserved", null],
	["01:2::", 6, "1:2::", "reserved", null],
	["0001:2::", 6, "1:2::", "reserved", null],
];

/** Text that is not an address, though a lenient parser reads some of it as one. */
const REFUSED: readonly string[] = [
	"1:2:3:4:5:6::1.2.3.4",
	"1.2.3.04",
	"1.2.3.",
	"..1.2.3",
	".1.2.3",
	"1..2.3",
	"::1.2.3",
	"::1.2.3.256",
	"::01.2.3.4",
	"1:2:3:4:5:6:7:1.2.3.4",
	"12345::",
	"::ffff:1.2.3.4.5",
	"[::1]]",
	"[[::1]",
	"::1]",
	"[]",
	"[",
	"1.2.3.4]",
	"1.2.3.4\n",
	"١.٢.٣.٤",
	"１.2.3.4",
	"+1.2.3.4",
	"1.2.3.-4",
	"1e2.0.0.1",
	":",
	"::::",
	"1:::2",
	"::1:",
	"-1::",
	"0x1::",
	"1:2:3:4:5:6:7:8%1",
	"g::",
	"1.2.3.4:",
	"::1.2.3.4.",
	"1.2.3.4::1",
	"::1.2.3.4:1",
	"fe80::1%25eth0",
	"00001:2::",
];

/** Range text with the canonical range it parses to, or the code it fails with. */
const RANGES: readonly (readonly [string, string])[] = [
	["[::1]/128", "::1/128"],
	["::ffff:10.0.0.0/104", "::ffff:10.0.0.0/104"],
	["::ffff:10.0.0.0/103", "::ffff:10.0.0.0/103"],
	["10.0.0.0/32 ", "invalid-range"],
	["10.0.0.0/+8", "invalid-range"],
	["10.0.0.0/1e1", "invalid-range"],
	["0.0.0.0/000", "invalid-range"],
	["::/0128", "invalid-range"],
	["/", "invalid-range"],
	["10.0.0.0//8", "invalid-range"],
	["10.0.0.0/32", "10.0.0.0/32"],
	["0.0.0.0/1", "0.0.0.0/1"],
	["128.0.0.0/1", "128.0.0.0/1"],
	["128.0.0.0/0", "host-bits-set"],
	["fe80::/9", "fe80::/9"],
	["fe80::/10", "fe80::/10"],
	["8000::/1", "8000::/1"],
	["::1/127", "host-bits-set"],
	["::/127", "::/127"],
	["2001:db8:0:1::/63", "host-bits-set"],
	["2001:db8:0:1::/64", "2001:db8:0:1::/64"],
	["1:2:3:4:5:6:7:8/128", "1:2:3:4:5:6:7:8/128"],
	["1:2:3:4:5:6:7:8/127", "1:2:3:4:5:6:7:8/127"],
	["10.0.0.0/8 ", "invalid-range"],
	["10.0.0.0 /8", "invalid-range"],
	["1.2.3.4/0x10", "invalid-range"],
];

describe("IP.parse pins", () => {
	test.each(ACCEPTED)("reads %j", (text, version, canonical, classification, embedded) => {
		let ip = unwrap(IP.parse(text));

		expect(ip.version).toBe(version);
		expect(ip.toString()).toBe(canonical);
		expect(ip.classification).toBe(classification);
		expect(ip.embeddedIPv4?.toString() ?? null).toBe(embedded);
		expect(unwrap(IP.parse(canonical)).equals(ip)).toBe(true);
	});

	test.each(REFUSED)("refuses %j", (text) => {
		expect(isFailure(IP.parse(text))).toBe(true);
	});
});

describe("IP.Range.parse pins", () => {
	test.each(RANGES)("reads %j as %s", (text, expected) => {
		let result = IP.Range.parse(text);

		if (isSuccess(result)) expect(result.data.toString()).toBe(expected);
		else expect(result.error.code).toBe(expected);
	});
});
