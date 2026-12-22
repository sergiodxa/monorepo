/**
 * Save files as bytes: a short header naming the engine and save version, then the world's state
 * as gzipped JSON. The header reads without decompressing, so a page picks a save's engine before
 * it starts a worker, and a million-resident city stores in about a twentieth of its JSON size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SavedWorldState } from "~/app/services/simulation/types";

import type { SaveFile } from "./catalog";

import { readSaveFile } from "./catalog";

/** The four bytes every binary save starts with, `CIVS` in ASCII. */
const MAGIC = [0x43, 0x49, 0x56, 0x53];

/** The envelope version a binary save carries; JSON save files are format 1. */
const BINARY_FORMAT = 2;

/** Magic, format byte, and the engine name's two-byte length, before the name itself. */
const FIXED_HEADER = MAGIC.length + 1 + 2;

/** What a binary save's header says, read without touching its compressed state. */
export interface SaveHeader {
	format: 2;
	engine: string;
	/** The world's save version, which the engine migrates from. */
	version: number;
	/** Where the gzipped state starts. */
	offset: number;
}

/**
 * Encodes a world `state` written by `engine` as a binary save. The engine name is capped at
 * 65,535 bytes of UTF-8, far beyond any version string.
 */
export async function encodeSave(engine: string, state: SavedWorldState): Promise<Uint8Array> {
	let name = new TextEncoder().encode(engine);
	let body = await gzip(new TextEncoder().encode(JSON.stringify(state)));
	let bytes = new Uint8Array(FIXED_HEADER + name.length + 4 + body.length);
	let view = new DataView(bytes.buffer);
	bytes.set(MAGIC, 0);
	bytes[MAGIC.length] = BINARY_FORMAT;
	view.setUint16(MAGIC.length + 1, name.length);
	bytes.set(name, FIXED_HEADER);
	view.setUint32(FIXED_HEADER + name.length, state.version);
	bytes.set(body, FIXED_HEADER + name.length + 4);
	return bytes;
}

/** A binary save's header, or null when `bytes` is not a complete binary save header. */
export function readSaveHeader(bytes: Uint8Array): SaveHeader | null {
	if (bytes.length < FIXED_HEADER) return null;
	if (MAGIC.some((byte, index) => bytes[index] !== byte)) return null;
	if (bytes[MAGIC.length] !== BINARY_FORMAT) return null;
	let view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	let length = view.getUint16(MAGIC.length + 1);
	let offset = FIXED_HEADER + length + 4;
	if (bytes.length < offset) return null;
	let engine = new TextDecoder().decode(bytes.subarray(FIXED_HEADER, FIXED_HEADER + length));
	let version = view.getUint32(FIXED_HEADER + length);
	return { format: BINARY_FORMAT, engine, version, offset };
}

/**
 * Any stored or imported save as a save file: binary bytes, the text or bytes of a JSON save file
 * or bare state, or an already-parsed one. Null when it is none of these or will not decompress,
 * so a corrupt save is refused rather than restored.
 */
export async function decodeSave(input: Uint8Array | string | object): Promise<SaveFile | null> {
	if (typeof input === "string") return readSaveFile(parseJSON(input));
	if (!(input instanceof Uint8Array)) return readSaveFile(input);
	let header = readSaveHeader(input);
	if (header === null) return readSaveFile(parseJSON(new TextDecoder().decode(input)));
	let text = await gunzip(input.slice(header.offset));
	if (text === null) return null;
	let file = readSaveFile({ format: 1, engine: header.engine, state: parseJSON(text) });
	return file === null ? null : { ...file, engine: header.engine };
}

/** `text` parsed as JSON, or null when it is not JSON. */
function parseJSON(text: string): unknown {
	try {
		return JSON.parse(text);
	} catch {
		return null;
	}
}

/** `bytes` gzipped through the platform's compression stream. */
async function gzip(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
	let stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"));
	return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Gzipped `bytes` as text, or null when they are truncated or not gzip. */
async function gunzip(bytes: Uint8Array<ArrayBuffer>): Promise<string | null> {
	try {
		let stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
		return await new Response(stream).text();
	} catch {
		return null;
	}
}
