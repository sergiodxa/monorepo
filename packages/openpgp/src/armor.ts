/**
 * ASCII armor (RFC 9580 §6): base64 between `-----BEGIN PGP …-----` lines, with the
 * optional CRC24 footer written only on request and never held against a reader, as
 * §6.1 requires, so keys and signatures travel through text channels unchanged.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Bytes } from "@sdxc/crypto";
import type { Result } from "@sdxc/result";

import { Base64 } from "@sdxc/crypto";
import { failure, isFailure, isSuccess, success, wrap } from "@sdxc/result";

import { OpenPgpError } from "./errors.js";

/** What an armored block holds, named after its header line (RFC 9580 Table 16). */
export type ArmorType = "message" | "public-key" | "private-key" | "signature";

/** The header line text of each armor type. */
const LABELS: Record<ArmorType, string> = {
	message: "PGP MESSAGE",
	"public-key": "PGP PUBLIC KEY BLOCK",
	"private-key": "PGP PRIVATE KEY BLOCK",
	signature: "PGP SIGNATURE",
};

/** An armor header or tail line, capturing whether it begins or ends and its label. */
const ARMOR_LINE = /^-----(BEGIN|END) (PGP [A-Z ,/0-9]+)-----\s*$/;

/** An armor header: a key, a colon and a single space, then the value (§6.2.2). */
const HEADER_LINE = /^([^\s:]+): (.*)$/;

/** The CRC24 footer: `=` then four base64 characters. */
const CHECKSUM_LINE = /^=([A-Za-z0-9+/]{4})$/;

/** `Uint8Array` with the TC39 base64 decoder, which current Node, Bun and browsers ship. */
interface Base64ArrayConstructor {
	fromBase64(
		text: string,
		options: { alphabet: "base64"; lastChunkHandling: "strict" },
	): Uint8Array<ArrayBuffer>;
}

/** Whether the runtime decodes base64 natively, skipping ASCII whitespace as armor allows. */
const NATIVE_BASE64 = "fromBase64" in Uint8Array;

/** The native decoder's options: padded standard base64 with zero leftover bits. */
const STRICT_BASE64 = { alphabet: "base64", lastChunkHandling: "strict" } as const;

/** The base64 line width written; §6 caps it at 76. */
const LINE_WIDTH = 64;

/** An armored block, decoded. */
export interface Armored {
	type: ArmorType;
	/** Armor headers in order, as `[key, value]` pairs; none of them is signed. */
	headers: Array<[string, string]>;
	data: Bytes;
	/**
	 * What the CRC24 footer said: `missing` and `mismatch` are reported, never refused,
	 * because RFC 9580 §6.1 forbids rejecting an object over its checksum.
	 */
	checksum: "valid" | "missing" | "mismatch";
}

/** How a block is armored. */
export interface ArmorOptions {
	/** Armor headers to write; RFC 9580 discourages `Version`. */
	headers?: Array<[string, string]>;
	/**
	 * Writes the CRC24 footer, which RFC 9580 §6.1 reserves for readers that require it
	 * and forbids for version 6 keys and signatures.
	 *
	 * @default false
	 */
	checksum?: boolean;
}

/**
 * The CRC24 of each octet value shifted into an empty register, so the checksum advances a
 * whole octet per lookup instead of eight shifts.
 */
const CRC24_TABLE = Int32Array.from({ length: 256 }, (_, value) => {
	let crc = value << 16;
	for (let bit = 0; bit < 8; bit++) {
		crc <<= 1;
		if (crc & 0x1000000) crc ^= 0x864cfb;
	}
	return crc & 0xffffff;
});

/**
 * The CRC24 (RFC 9580 §6.1) over the octets, generator 0x864CFB, initial value 0xB704CE.
 *
 * @param data - The octets the footer covers, before base64.
 * @example
 * crc24(new Uint8Array()); // 0xb704ce
 */
export function crc24(data: Uint8Array): number {
	let crc = 0xb704ce;
	for (let index = 0; index < data.length; index++) {
		crc = ((crc << 8) & 0xffffff) ^ (CRC24_TABLE[((crc >>> 16) ^ (data[index] ?? 0)) & 0xff] ?? 0);
	}
	return crc;
}

/**
 * The CRC24 footer line for the octets.
 *
 * @param data - The armored octets.
 */
function checksumLine(data: Uint8Array): string {
	let crc = crc24(data);
	return `=${Base64.encode(Uint8Array.of((crc >> 16) & 0xff, (crc >> 8) & 0xff, crc & 0xff))}`;
}

/**
 * Armors binary OpenPGP data: header line, armor headers, a blank line, base64 in
 * 64-character lines, the CRC24 footer only when asked, and the tail line. Lines end
 * in LF and the text ends with a newline.
 *
 * @param type - What the data is.
 * @param data - The packets to armor.
 * @param options - Armor headers and whether to write the CRC24 footer.
 * @example
 * armor("signature", signaturePackets);
 */
export function armor(type: ArmorType, data: Uint8Array, options: ArmorOptions = {}): string {
	let label = LABELS[type];
	let lines = [`-----BEGIN ${label}-----`];
	for (let [key, value] of options.headers ?? []) lines.push(`${key}: ${value}`);
	lines.push("");

	let encoded = Base64.encode(data);
	for (let start = 0; start < encoded.length; start += LINE_WIDTH) {
		lines.push(encoded.slice(start, start + LINE_WIDTH));
	}
	if (options.checksum) lines.push(checksumLine(data));
	lines.push(`-----END ${label}-----`);
	return `${lines.join("\n")}\n`;
}

/**
 * The armor type a header label names, or `undefined` for a label this package does not
 * read (such as a multi-part `PGP MESSAGE, PART 1/2`).
 *
 * @param label - The text between the dashes, after `BEGIN `.
 */
function typeOf(label: string): ArmorType | undefined {
	return (Object.keys(LABELS) as ArmorType[]).find((type) => LABELS[type] === label);
}

/** One armored block, split: its type, headers, base64 body text and footer. */
interface ArmorParts {
	type: ArmorType;
	headers: Array<[string, string]>;
	/** The body lines as written, line breaks and any whitespace included, without the footer. */
	body: string;
	footer: string | null;
}

/**
 * Where the line starting at `start` ends: the index of its LF, or the text's length.
 *
 * @param text - The armored text.
 * @param start - Where the line starts.
 */
function lineEnd(text: string, start: number): number {
	let end = text.indexOf("\n", start);
	return end === -1 ? text.length : end;
}

/**
 * The line between `start` and `end`, without the CR of a CR LF ending.
 *
 * @param text - The armored text.
 * @param start - Where the line starts.
 * @param end - Where it ends.
 */
function lineAt(text: string, start: number, end: number): string {
	let crlf = end < text.length && end > start && text.charCodeAt(end - 1) === 0x0d;
	return text.slice(start, crlf ? end - 1 : end);
}

/**
 * Whether a body line starting with this character code is plain base64, which can be
 * neither a tail line (`-`), the footer (`=`) nor indented by whitespace.
 *
 * @param code - The line's first character code.
 */
function startsBase64(code: number): boolean {
	return (
		(code >= 0x41 && code <= 0x5a) ||
		(code >= 0x61 && code <= 0x7a) ||
		(code >= 0x30 && code <= 0x39) ||
		code === 0x2b ||
		code === 0x2f
	);
}

/**
 * Splits the first armored block in the text into its parts. Text before the header line is
 * skipped; a header that is not `Key: Value` ends the headers early so a block missing its
 * blank line still decodes. Lines end in LF or CR LF.
 *
 * @param text - Text holding an armored block.
 */
function splitBlock(text: string): Result<ArmorParts, OpenPgpError> {
	let begin: RegExpExecArray | null = null;
	let cursor = 0;
	for (let at = text.indexOf("-----BEGIN "); at !== -1; at = text.indexOf("-----BEGIN ", at + 1)) {
		if (at !== 0 && text.charCodeAt(at - 1) !== 0x0a) continue;
		let end = lineEnd(text, at);
		let match = ARMOR_LINE.exec(lineAt(text, at, end));
		if (match?.[1] === "BEGIN") {
			begin = match;
			cursor = end + 1;
			break;
		}
	}
	if (!begin) return failure(new OpenPgpError("malformed", "No armor header line."));

	let label = begin[2] ?? "";
	let type = typeOf(label);
	if (type === undefined) {
		return failure(new OpenPgpError("unsupported", `Armor of type "${label}" is not supported.`));
	}

	let headers: Array<[string, string]> = [];
	while (cursor <= text.length) {
		let end = lineEnd(text, cursor);
		let line = lineAt(text, cursor, end);
		if (line.trim() === "") {
			cursor = end + 1;
			break;
		}
		let header = HEADER_LINE.exec(line);
		if (!header) break;
		headers.push([header[1] ?? "", header[2] ?? ""]);
		cursor = end + 1;
	}

	let body = "";
	let bodyStart = cursor;
	let footer: string | null = null;
	while (cursor <= text.length) {
		let end = lineEnd(text, cursor);
		if (startsBase64(text.charCodeAt(cursor))) {
			cursor = end + 1;
			continue;
		}
		let line = lineAt(text, cursor, end).trim();
		let tail = ARMOR_LINE.exec(line);
		if (tail) {
			if (tail[1] !== "END" || tail[2] !== label) break;
			return success({ type, headers, body: body + text.slice(bodyStart, cursor), footer });
		}
		let checksum = CHECKSUM_LINE.exec(line);
		if (checksum) {
			footer = checksum[1] ?? null;
			body += text.slice(bodyStart, cursor);
			bodyStart = end + 1;
		}
		cursor = end + 1;
	}
	return failure(new OpenPgpError("malformed", `The armor has no "-----END ${label}-----" line.`));
}

/**
 * The octets an armor body spells. The runtime's base64 decoder skips the line breaks and
 * spaces between the characters itself; a body it refuses, or one holding other whitespace,
 * is read with all whitespace removed, so both paths accept exactly the same bodies.
 *
 * @param body - The body lines as written.
 */
function decodeBody(body: string): Result<Bytes, Error> {
	if (NATIVE_BASE64) {
		let native = wrap(() =>
			(Uint8Array as unknown as Base64ArrayConstructor).fromBase64(body, STRICT_BASE64),
		);
		if (isSuccess(native)) return native;
	}
	return Base64.decode(body.replace(/\s+/g, ""));
}

/**
 * Decodes the first armored block in the text. Whitespace inside the base64 is ignored,
 * and the CRC24 footer is checked and reported but never fails the decode.
 *
 * @param text - Text holding an armored block, possibly with other text around it.
 * @example
 * let block = dearmor(armoredKey);
 * if (isSuccess(block)) block.data.type; // "public-key"
 */
export function dearmor(text: string): Result<Armored, OpenPgpError> {
	let block = splitBlock(text);
	if (isFailure(block)) return block;

	let { type, headers, body, footer } = block.data;
	let data = decodeBody(body);
	if (isFailure(data)) {
		return failure(
			new OpenPgpError("malformed", "The armor body is not base64.", { cause: data.error }),
		);
	}

	let checksum: Armored["checksum"] = "missing";
	if (footer !== null) checksum = checksumLine(data.data) === `=${footer}` ? "valid" : "mismatch";
	return success({ type, headers, data: data.data, checksum });
}
