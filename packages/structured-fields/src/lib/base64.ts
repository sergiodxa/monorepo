/**
 * Base64 for Byte Sequences over the platform's `Uint8Array` base64 methods where the
 * runtime has them, and `atob` and `btoa` elsewhere. Decoding follows the forgiving base64
 * algorithm, so missing padding and nonzero pad bits are accepted, as RFC 9651 section
 * 4.2.7 asks of parsers; both paths answer alike on the characters a Byte Sequence allows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Bytes converted per `String.fromCharCode` call, well under engines' argument limits. */
const CHUNK_SIZE = 0x8000;

/** The runtime's `Uint8Array` base64 methods, which current Node, Bun and browsers carry. */
interface NativeBase64 {
	fromBase64?: (text: string) => Uint8Array;
	prototype: { toBase64?: () => string };
}

/** Whether this runtime decodes and encodes base64 straight to and from bytes. */
const NATIVE: boolean =
	typeof (Uint8Array as unknown as NativeBase64).fromBase64 === "function" &&
	typeof (Uint8Array as unknown as NativeBase64).prototype.toBase64 === "function";

/**
 * Encodes bytes as padded standard base64, the canonical form RFC 9651 serializes.
 *
 * @param bytes - The Byte Sequence
 * @returns Its base64 text
 */
export function encodeBase64(bytes: Uint8Array): string {
	if (NATIVE) return (bytes as Uint8Array & { toBase64(): string }).toBase64();
	return encodeBase64Binary(bytes);
}

/**
 * Encodes bytes through a binary string and `btoa`, for runtimes without
 * `Uint8Array.prototype.toBase64`.
 *
 * @param bytes - The Byte Sequence
 * @returns Its base64 text
 */
export function encodeBase64Binary(bytes: Uint8Array): string {
	let binary = "";
	for (let offset = 0; offset < bytes.length; offset += CHUNK_SIZE) {
		binary += String.fromCharCode(...bytes.subarray(offset, offset + CHUNK_SIZE));
	}
	return btoa(binary);
}

/**
 * Decodes standard base64 text whose characters the caller already restricted to the
 * base64 alphabet and `=`.
 *
 * @param text - The text between a Byte Sequence's colons
 * @returns The bytes, or `null` when padding sits anywhere but the end or the length
 *   leaves a lone trailing character
 */
export function decodeBase64(text: string): Uint8Array | null {
	if (!NATIVE) return decodeBase64Binary(text);
	try {
		return (Uint8Array as unknown as Required<Pick<NativeBase64, "fromBase64">>).fromBase64(text);
	} catch {
		return null;
	}
}

/**
 * Decodes through `atob` and a binary string, for runtimes without `Uint8Array.fromBase64`.
 *
 * @param text - The text between a Byte Sequence's colons
 * @returns The bytes, or `null` where `decodeBase64` answers `null`
 */
export function decodeBase64Binary(text: string): Uint8Array | null {
	try {
		let binary = atob(text);
		let bytes = new Uint8Array(binary.length);
		for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
		return bytes;
	} catch {
		return null;
	}
}
