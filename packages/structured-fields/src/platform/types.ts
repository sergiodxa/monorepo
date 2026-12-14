/**
 * The contract every `#platform/base64` variant meets. TypeScript checks each variant file
 * against it, so the runtime-specific codecs keep one signature and the tests can name
 * which variant a runtime resolved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** One runtime's fastest base64 codec for Byte Sequences. */
export interface Base64Platform {
	/** The file the runtime resolved, which the per-variant tests assert. */
	variant: "node" | "web";
	/**
	 * Decodes the text between a Byte Sequence's colons, already restricted to the base64
	 * alphabet and `=`, by the forgiving base64 algorithm: missing padding and nonzero pad
	 * bits are accepted, and `null` answers padding anywhere but the end or a length that
	 * leaves a lone trailing character. The bytes are a plain `Uint8Array` of their own.
	 */
	decode: (text: string) => Uint8Array | null;
	/** Encodes bytes as padded standard base64, the canonical form RFC 9651 serializes. */
	encode: (bytes: Uint8Array) => string;
}
