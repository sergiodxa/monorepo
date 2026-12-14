/**
 * Percent-encoding for template expansion: values keep only unreserved characters, or for
 * `+` and `#` also reserved characters and existing percent-encodings, and literal text
 * keeps everything a URI may hold.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Bit set in {@link KEEP} for an RFC 3986 unreserved character, which every expansion keeps. */
const UNRESERVED = 1;

/** Bit set in {@link KEEP} for an RFC 3986 reserved character, which `+` and `#` expansion keeps. */
const RESERVED = 2;

/** For every ASCII code, the bits of the expansions that write it as it is. */
const KEEP = buildKeepTable();

/** The five characters `encodeURIComponent` keeps that are not unreserved, so values encode them. */
const COMPONENT_EXTRAS = /[!'()*]/g;

/** Whether a value holds any of {@link COMPONENT_EXTRAS}, tested without a global regex's state. */
const HAS_COMPONENT_EXTRAS = /[!'()*]/;

/** Whether a value holds a character whose `encodeURI` form {@link URI_EXTRAS} restores. */
const HAS_URI_EXTRAS = /[%[\]]/;

/**
 * What `encodeURI` writes that reserved expansion keeps: `[`, `]` and a `%` that starts a
 * percent-encoded octet in the value, each found in its encoded form.
 */
const URI_EXTRAS = /%25([0-9A-Fa-f]{2})|%5B|%5D/g;

/** The `%XX` form of every byte, uppercase as RFC 3986 recommends. */
const PERCENT_BYTES = Array.from(
	{ length: 256 },
	(_, byte) => `%${byte.toString(16).toUpperCase().padStart(2, "0")}`,
);

/** The {@link KEEP} table, built once from the two RFC 3986 character sets. */
function buildKeepTable(): Uint8Array {
	let table = new Uint8Array(128);
	for (let char of "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~") {
		table[char.charCodeAt(0)] = UNRESERVED | RESERVED;
	}
	for (let char of ":/?#[]@!$&'()*+,;=") table[char.charCodeAt(0)] = RESERVED;
	return table;
}

/** The ES2024 string method that repairs lone surrogates, which every supported runtime ships. */
interface WellFormedString {
	toWellFormed(): string;
}

/**
 * `encode(text)`, with each lone surrogate first replaced by U+FFFD, which is what UTF-8 can
 * carry for it. The native encoders refuse a lone surrogate, so only such text pays the repair.
 */
function encodeWellFormed(text: string, encode: (text: string) => string): string {
	try {
		return encode(text);
	} catch {
		return encode((text as unknown as WellFormedString).toWellFormed());
	}
}

/**
 * A variable's value as an expansion writes it. A value that needs no encoding comes back as
 * the same string, and a lone surrogate encodes as U+FFFD.
 *
 * @param value - The string value.
 * @param allowReserved - Whether reserved characters and `%XX` triplets pass through.
 */
export function encodeValue(value: string, allowReserved: boolean): string {
	let mask = allowReserved ? RESERVED : UNRESERVED;
	let length = value.length;
	let index = 0;
	while (index < length) {
		let code = value.charCodeAt(index);
		if (code >= 128 || ((KEEP[code] as number) & mask) === 0) break;
		index++;
	}
	if (index === length) return value;
	if (!allowReserved) {
		let encoded = encodeWellFormed(value, encodeURIComponent);
		return HAS_COMPONENT_EXTRAS.test(value)
			? encoded.replaceAll(COMPONENT_EXTRAS, (char) => PERCENT_BYTES[char.charCodeAt(0)] as string)
			: encoded;
	}
	let encoded = encodeWellFormed(value, encodeURI);
	return HAS_URI_EXTRAS.test(value) ? encoded.replaceAll(URI_EXTRAS, keepReserved) : encoded;
}

/** The character or octet {@link URI_EXTRAS} found encoded, as reserved expansion writes it. */
function keepReserved(match: string, octet: string | undefined): string {
	if (octet !== undefined) return `%${octet}`;
	return match === "%5B" ? "[" : "]";
}

/**
 * Literal template text as expansion copies it: the characters section 2.1 allows stay, and
 * the non-ASCII ones a URI cannot hold are percent-encoded as UTF-8.
 *
 * @param text - Literal text that the parser already checked against section 2.1.
 */
export function encodeLiteral(text: string): string {
	for (let index = 0; index < text.length; index++) {
		if (text.charCodeAt(index) >= 128) return encodeNonAscii(text);
	}
	return text;
}

/** {@link encodeLiteral} for text holding non-ASCII characters. */
function encodeNonAscii(text: string): string {
	let out = "";
	let start = 0;
	let index = 0;
	while (index < text.length) {
		if (text.charCodeAt(index) < 128) {
			index++;
			continue;
		}
		let end = index + 1;
		while (end < text.length && text.charCodeAt(end) >= 128) end++;
		out += text.slice(start, index) + encodeURIComponent(text.slice(index, end));
		start = end;
		index = end;
	}
	return out + text.slice(start);
}
