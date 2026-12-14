/**
 * The `#platform/base64` variant Bun, workerd, browsers and unknown runtimes resolve: the
 * runtime's `Uint8Array.fromBase64` and `toBase64` where it has them, which are native code
 * and the fastest there, and `atob` and `btoa` where it does not.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Base64Platform } from "./types.js";

/** Bytes converted per `String.fromCharCode` call, well under engines' argument limits. */
const CHUNK_SIZE = 0x8000;

/** The runtime's `Uint8Array` base64 methods, which current Node, Bun and browsers carry. */
interface NativeBase64 {
	fromBase64?: (text: string) => Uint8Array;
	prototype: { toBase64?: () => string };
}

/** `Uint8Array` with the base64 methods typed where the runtime has them. */
const NATIVE_ARRAY = Uint8Array as unknown as NativeBase64;

/** Whether this runtime decodes and encodes base64 straight to and from bytes. */
const NATIVE: boolean =
	typeof NATIVE_ARRAY.fromBase64 === "function" &&
	typeof NATIVE_ARRAY.prototype.toBase64 === "function";

/**
 * Encodes bytes through a binary string and `btoa`, for runtimes without
 * `Uint8Array.prototype.toBase64`.
 *
 * @param bytes - The Byte Sequence
 * @returns Its base64 text
 */
export function encodeBinary(bytes: Uint8Array): string {
	let binary = "";
	for (let offset = 0; offset < bytes.length; offset += CHUNK_SIZE) {
		binary += String.fromCharCode(...bytes.subarray(offset, offset + CHUNK_SIZE));
	}
	return btoa(binary);
}

/**
 * Decodes through `atob` and a binary string, for runtimes without `Uint8Array.fromBase64`.
 *
 * @param text - The text between a Byte Sequence's colons
 * @returns The bytes, or `null` where the contract answers `null`
 */
export function decodeBinary(text: string): Uint8Array | null {
	try {
		let binary = atob(text);
		let bytes = new Uint8Array(binary.length);
		for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
		return bytes;
	} catch {
		return null;
	}
}

/**
 * @param text - The text between a Byte Sequence's colons
 * @returns The bytes, or `null` where the contract answers `null`
 */
function decodeNative(text: string): Uint8Array | null {
	try {
		return NATIVE_ARRAY.fromBase64!(text);
	} catch {
		return null;
	}
}

/**
 * @param bytes - The Byte Sequence
 * @returns Its base64 text
 */
function encodeNative(bytes: Uint8Array): string {
	return (bytes as Uint8Array & { toBase64(): string }).toBase64();
}

/** Decodes and encodes through the runtime's native methods when it has both. */
export default {
	variant: "web",
	decode: NATIVE ? decodeNative : decodeBinary,
	encode: NATIVE ? encodeNative : encodeBinary,
} satisfies Base64Platform;
