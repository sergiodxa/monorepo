/**
 * Tests for ASCII armor: the CRC24 check value, the footer written only on request,
 * the decoder tolerating a missing or wrong footer and stray whitespace, and the packet
 * framer's length encodings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { utf8 } from "./lib/bytes.js";

import { armor, crc24, dearmor, readPackets, writePacket } from "./index.js";

describe("crc24", () => {
	test("matches the CRC-24/OPENPGP check value and initial value", () => {
		expect(crc24(utf8("123456789"))).toBe(0x21cf02);
		expect(crc24(new Uint8Array(0))).toBe(0xb704ce);
	});

	test("equals the bit-at-a-time definition at every length and offset", () => {
		let source = new Uint8Array(320).map((_, index) => (index * 151 + (index >> 3)) & 0xff);
		for (let offset = 0; offset < 8; offset++) {
			for (let length = 0; length <= 300; length++) {
				let view = source.subarray(offset, offset + length);
				expect(crc24(view)).toBe(bitwiseCrc24(view));
			}
		}
		expect(crc24(new Uint8Array(1000).fill(0xff))).toBe(
			bitwiseCrc24(new Uint8Array(1000).fill(0xff)),
		);
	});
});

/**
 * CRC24 one bit at a time, as RFC 9580 §6.1 writes it, to hold the fast version to.
 *
 * @param data - The octets.
 */
function bitwiseCrc24(data: Uint8Array): number {
	let crc = 0xb704ce;
	for (let byte of data) {
		crc ^= byte << 16;
		for (let bit = 0; bit < 8; bit++) {
			crc <<= 1;
			if (crc & 0x1000000) crc = (crc & 0xffffff) ^ 0x864cfb;
		}
	}
	return crc & 0xffffff;
}

describe("armor", () => {
	test("round-trips data with headers, and writes the footer only on request", () => {
		let data = Uint8Array.from({ length: 100 }, (_, index) => index);
		let text = armor("signature", data, { headers: [["Comment", "test"]] });
		expect(text).toMatch(/^-----BEGIN PGP SIGNATURE-----\nComment: test\n\n/);
		expect(text).not.toMatch(/^=/m);
		expect(text.endsWith("-----END PGP SIGNATURE-----\n")).toBe(true);
		expect(unwrap(dearmor(text))).toEqual({
			type: "signature",
			headers: [["Comment", "test"]],
			data,
			checksum: "missing",
		});

		let withFooter = armor("public-key", data, { checksum: true });
		expect(unwrap(dearmor(withFooter)).checksum).toBe("valid");
	});

	test("reports a wrong footer without refusing the data", () => {
		let data = utf8("OpenPGP");
		let text = armor("message", data, { checksum: true }).replace(/^=.*$/m, "=AAAA");
		expect(unwrap(dearmor(text))).toMatchObject({ data, checksum: "mismatch" });
	});

	test("skips surrounding text and whitespace inside the body", () => {
		let data = utf8("hello world, this is armored");
		let body = armor("message", data).replace(/\n([A-Za-z0-9+/=]+)\n/, "\n  $1  \n");
		expect(unwrap(dearmor(`Some preamble\n${body}trailing`)).data).toEqual(data);
	});

	test("fails without a tail line or on an unknown label", () => {
		expect(dearmor("-----BEGIN PGP MESSAGE-----\n\nAAAA\n").status).toBe("failure");
		let unknown = dearmor(
			"-----BEGIN PGP ARMORED FILE-----\n\nAAAA\n-----END PGP ARMORED FILE-----\n",
		);
		expect(unknown.status === "failure" && unknown.error.code).toBe("unsupported");
	});
});

describe("dearmor edge cases", () => {
	let data = Uint8Array.from({ length: 70 }, (_, index) => (index * 7) & 255);
	let sig = armor("signature", data);
	let foot = armor("signature", data, { checksum: true });
	let [b1 = "", b2 = ""] = sig.split("\n").slice(2, 4);
	let footer = foot.split("\n").find((line) => line.startsWith("=")) ?? "";
	let padded = armor("signature", Uint8Array.of(1, 2, 3, 4)).split("\n")[2] ?? "";
	let H = "-----BEGIN PGP SIGNATURE-----";
	let T = "-----END PGP SIGNATURE-----";
	let cases: Array<[string, string, string]> = [
		[
			"CRLF line endings",
			sig.replace(/\n/g, "\r\n"),
			'{"type":"signature","headers":[],"data":"00070e151c232a31383f464d\u202670","checksum":"missing"}',
		],
		[
			"a header line, then a blank line",
			`${H}\nComment: a: b\nVersion: x\n\n${b1}\n${b2}\n${T}\n`,
			'{"type":"signature","headers":[["Comment","a: b"],["Version","x"]],"data":"00070e151c232a31383f464d\u202670","checksum":"missing"}',
		],
		[
			"no blank line after the headers",
			`${H}\nComment: x\n${b1}\n${b2}\n${T}\n`,
			'{"type":"signature","headers":[["Comment","x"]],"data":"00070e151c232a31383f464d\u202670","checksum":"missing"}',
		],
		[
			"no headers and no blank line",
			`${H}\n${b1}\n${b2}\n${T}\n`,
			'{"type":"signature","headers":[],"data":"00070e151c232a31383f464d\u202670","checksum":"missing"}',
		],
		[
			"a header without its space",
			`${H}\nComment:x\n\n${b1}\n${b2}\n${T}\n`,
			"malformed: The armor body is not base64.",
		],
		[
			"spaces and tabs inside body lines",
			`${H}\n\n${b1.slice(0, 10)} \t ${b1.slice(10)}\n\t${b2}  \n${T}\n`,
			'{"type":"signature","headers":[],"data":"00070e151c232a31383f464d\u202670","checksum":"missing"}',
		],
		[
			"a no-break space and a vertical tab inside the body",
			`${H}\n\n${b1.slice(0, 10)} ${b1.slice(10)}\n${b2}\u000b\n${T}\n`,
			'{"type":"signature","headers":[],"data":"00070e151c232a31383f464d\u202670","checksum":"missing"}',
		],
		[
			"the checksum line before the last body line",
			`${H}\n\n${b1}\n${footer}\n${b2}\n${T}\n`,
			'{"type":"signature","headers":[],"data":"00070e151c232a31383f464d\u202670","checksum":"valid"}',
		],
		[
			"two checksum lines",
			`${H}\n\n${b1}\n${b2}\n=AAAA\n${footer}\n${T}\n`,
			'{"type":"signature","headers":[],"data":"00070e151c232a31383f464d\u202670","checksum":"valid"}',
		],
		[
			"an indented checksum line",
			`${H}\n\n${b1}\n${b2}\n  ${footer}\n${T}\n`,
			'{"type":"signature","headers":[],"data":"00070e151c232a31383f464d\u202670","checksum":"valid"}',
		],
		[
			"an indented tail line",
			`${H}\n\n${b1}\n${b2}\n   ${T}   \n`,
			'{"type":"signature","headers":[],"data":"00070e151c232a31383f464d\u202670","checksum":"missing"}',
		],
		[
			"a tail line indented by a no-break space",
			`${H}\n\n${b1}\n${b2}\n ${T}\n`,
			'{"type":"signature","headers":[],"data":"00070e151c232a31383f464d\u202670","checksum":"missing"}',
		],
		[
			"a tail with another label",
			`${H}\n\n${b1}\n${b2}\n-----END PGP MESSAGE-----\n`,
			'malformed: The armor has no "-----END PGP SIGNATURE-----" line.',
		],
		[
			"a BEGIN line inside the body",
			`${H}\n\n${b1}\n-----BEGIN PGP MESSAGE-----\n${b2}\n${T}\n`,
			'malformed: The armor has no "-----END PGP SIGNATURE-----" line.',
		],
		[
			"a dash line that is not armor inside the body",
			`${H}\n\n${b1}\n-- not armor\n${b2}\n${T}\n`,
			"malformed: The armor body is not base64.",
		],
		[
			"an indented header line",
			`  ${H}\n\n${b1}\n${b2}\n${T}\n`,
			"malformed: No armor header line.",
		],
		[
			"a header line with trailing spaces",
			`${H}   \n\n${b1}\n${b2}\n${T}\n`,
			'{"type":"signature","headers":[],"data":"00070e151c232a31383f464d\u202670","checksum":"missing"}',
		],
		[
			"a header line in the middle of a line",
			`text ${H}\n\n${b1}\n${b2}\n${T}\n`,
			"malformed: No armor header line.",
		],
		[
			"text before and a second block after",
			`preamble\n-- x --\n${sig}${armor("message", Uint8Array.of(1))}`,
			'{"type":"signature","headers":[],"data":"00070e151c232a31383f464d\u202670","checksum":"missing"}',
		],
		[
			"padding wrapped onto its own line",
			`${H}\n\n${padded.slice(0, -2)}\n==\n${T}\n`,
			'{"type":"signature","headers":[],"data":"01020304","checksum":"missing"}',
		],
		[
			"a body that is not base64",
			`${H}\n\n${b1}*\n${b2}\n${T}\n`,
			"malformed: The armor body is not base64.",
		],
		[
			"a body with a misplaced padding",
			`${H}\n\nAA==AAAA\n${T}\n`,
			"malformed: The armor body is not base64.",
		],
		[
			"a body with leftover bits",
			`${H}\n\nAB==\n${T}\n`,
			"malformed: The armor body is not base64.",
		],
		[
			"an empty body",
			`${H}\n\n${T}\n`,
			'{"type":"signature","headers":[],"data":"","checksum":"missing"}',
		],
		[
			"a lone carriage return line ending",
			`${H}\r\r\n\n${b1}\r\n${b2}\n${T}\n`,
			'{"type":"signature","headers":[],"data":"00070e151c232a31383f464d\u202670","checksum":"missing"}',
		],
		[
			"a body line with a carriage return inside",
			`${H}\n\n${b1.slice(0, 5)}\r${b1.slice(5)}\n${b2}\n${T}\n`,
			'{"type":"signature","headers":[],"data":"00070e151c232a31383f464d\u202670","checksum":"missing"}',
		],
		[
			"a form feed inside the body",
			`${H}\n\n${b1}\f\n${b2}\n${T}\n`,
			'{"type":"signature","headers":[],"data":"00070e151c232a31383f464d\u202670","checksum":"missing"}',
		],
		[
			"no tail line",
			`${H}\n\n${b1}\n${b2}\n`,
			'malformed: The armor has no "-----END PGP SIGNATURE-----" line.',
		],
		["no header line", `${b1}\n${b2}\n${T}\n`, "malformed: No armor header line."],
	];

	test.each(cases)("%s", (_, text, expected) => {
		expect(summarize(text)).toBe(expected);
	});
});

/**
 * What `dearmor` answered, as one line: the error, or the type, headers, leading hex and
 * length of the data, and the checksum status.
 *
 * @param text - The armored text.
 */
function summarize(text: string): string {
	let result = dearmor(text);
	if (result.status === "failure") return `${result.error.code}: ${result.error.message}`;
	let hex = Array.from(result.data.data, (byte) => byte.toString(16).padStart(2, "0")).join("");
	return JSON.stringify({
		type: result.data.type,
		headers: result.data.headers,
		data: hex.length > 24 ? `${hex.slice(0, 24)}…${result.data.data.length}` : hex,
		checksum: result.data.checksum,
	});
}

describe("packets", () => {
	test("frames 1-, 2- and 5-octet lengths and reads them back", () => {
		for (let length of [0, 191, 192, 1723, 8383, 8384, 100_000]) {
			let body = new Uint8Array(length).fill(7);
			let framed = writePacket(13, body);
			expect(unwrap(readPackets(framed))).toEqual([{ type: 13, body }]);
		}
		expect(writePacket(13, new Uint8Array(1723)).subarray(0, 3)).toEqual(
			Uint8Array.of(0xcd, 0xc5, 0xfb),
		);
	});

	test("joins partial body lengths", () => {
		let body = new Uint8Array(512 + 3).map((_, index) => index & 0xff);
		let stream = Uint8Array.of(0xcb, 0xe9, ...body.subarray(0, 512), 3, ...body.subarray(512));
		expect(unwrap(readPackets(stream))).toEqual([{ type: 11, body }]);
	});

	test("fails on a length past the end", () => {
		let packets = readPackets(Uint8Array.of(0xcd, 10, 1, 2));
		expect(packets.status === "failure" && packets.error.code).toBe("malformed");
	});
});
