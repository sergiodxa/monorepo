/**
 * TypeID value type: a typed, prefixed identifier with a Base32-encoded
 * UUID suffix.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { UUID } from "@sdxc/uuid";

import type { Base32 } from "./lib/base32.js";

import { decode, decodeAt, encode, isSuffixAt } from "./lib/base32.js";
import {
	EmptyPrefixError,
	InvalidPrefixError,
	InvalidSuffixLengthError,
	MissingSeparatorError,
	PrefixMismatchError,
} from "./lib/errors.js";
import { isPrefixAt, isValidPrefix } from "./lib/is-valid-prefix.js";

/** Delimiter between a TypeID prefix and suffix. */
const SEPARATOR = "_";

/** Number of Base32 characters used to encode a UUID. */
const SUFFIX_LENGTH = 26;

/**
 * Represents a TypeID value with a typed prefix and Base32 suffix.
 *
 * @template prefix String literal type of the prefix, such as "user" or "post".
 * @example
 * let userId = TypeID.fromUUID("user", generateUUID());
 * userId.toString();
 * // "user_01h455vb4pex5vsknk084sn02q"
 */
export class TypeID<const prefix extends string> {
	#prefix: prefix;
	#suffix: Base32;
	/**
	 * The canonical string once known, `""` until then. Only a suffix already checked is stored
	 * beside its string, so a non-empty value also vouches for the suffix.
	 */
	#text: string;

	/**
	 * Creates a TypeID from a validated prefix and Base32 suffix.
	 *
	 * @param prefix TypeID prefix such as "user" or "post".
	 * @param suffix 26-character Base32 UUID suffix.
	 * @throws {InvalidPrefixError} If the prefix does not satisfy TypeID prefix rules.
	 * @example
	 * let value = new TypeID("user", "01h455vb4pex5vsknk084sn02q" as Base32);
	 * value.toString();
	 * // "user_01h455vb4pex5vsknk084sn02q"
	 */
	constructor(prefix: prefix, suffix: Base32) {
		if (!isValidPrefix(prefix)) throw new InvalidPrefixError(prefix);
		this.#prefix = prefix;
		this.#suffix = suffix;
		this.#text = "";
	}

	/**
	 * The prefix stored in this TypeID instance.
	 * @returns Prefix string, such as "user" or "post".
	 * @example
	 * let value = TypeID.fromString("user_01h455vb4pex5vsknk084sn02q");
	 * value.prefix;
	 * // "user"
	 */
	public get prefix() {
		return this.#prefix;
	}

	/**
	 * The Base32 suffix stored in this TypeID instance.
	 * @returns 26-character Base32 string encoding a UUID.
	 * @example
	 * let value = TypeID.fromString("user_01h455vb4pex5vsknk084sn02q");
	 * value.suffix;
	 * // "01h455vb4pex5vsknk084sn02q"
	 */
	public get suffix() {
		return this.#suffix;
	}

	/**
	 * Decodes this TypeID suffix back into a UUID string.
	 * @returns UUID string represented by this TypeID suffix.
	 * @throws {InvalidBase32CharacterError} If the suffix contains characters outside the TypeID Base32 alphabet.
	 * @throws {InvalidBase32StringError} If the suffix overflows 128 bits or is not a valid TypeID Base32 value.
	 * @example
	 * let userId = TypeID.fromString("user_01h455vb4pex5vsknk084sn02q");
	 * userId.toUUID();
	 * // "8e03978e-40d5-43e8-bc93-6894a57f9324"
	 */
	toUUID(): UUID {
		if (this.#text === "") return decode(this.#suffix) as UUID;
		return decodeAt(this.#suffix, 0) as UUID;
	}

	/**
	 * The creation time a UUIDv7 suffix carries in its first 48 bits, to the millisecond.
	 * Other UUID versions hold no Unix timestamp, so they answer `null`.
	 * @returns Date the id was generated, or `null` when the UUID is not version 7.
	 * @throws {InvalidBase32StringError} If the suffix cannot be decoded to a valid 128-bit value.
	 * @example
	 * TypeID.fromString("user_01h455vb4pex5vsknk084sn02q").toDate()?.toISOString();
	 * // "2023-06-30T03:34:18.518Z"
	 */
	toDate(): Date | null {
		let uuid = this.toUUID();
		if (uuid[14] !== "7") return null;
		return new Date(Number.parseInt(uuid.slice(0, 8) + uuid.slice(9, 13), 16));
	}

	/**
	 * Serializes this TypeID into its canonical string representation.
	 * @returns String representation of this TypeID, such as "user_01h455vb4pex5vsknk084sn02q".
	 * @throws {InvalidBase32CharacterError} If the suffix contains invalid Base32 characters while decoding.
	 * @throws {InvalidBase32StringError} If the suffix cannot be decoded to a valid 128-bit value.
	 * @throws {InvalidUUIDFormatError} If decoded content cannot be represented as a canonical UUID.
	 * @throws {InvalidUUIDLengthError} If decoded content has an invalid UUID length.
	 * @throws {InvalidUUIDTypeError} If decoded content is not a string UUID value.
	 * @example
	 * let userId = TypeID.fromString("user_01h455vb4pex5vsknk084sn02q");
	 * userId.toString();
	 * // "user_01h455vb4pex5vsknk084sn02q"
	 */
	toString() {
		let text = this.#text;
		if (text !== "") return text;
		text = join(this.#prefix, encode(this.toUUID()));
		this.#text = text;
		return text;
	}

	/**
	 * Parses a TypeID string and optionally enforces the expected prefix.
	 *
	 * @template prefix String literal prefix type to enforce.
	 * @param value Incoming TypeID string.
	 * @param prefix Optional expected prefix to enforce.
	 * @returns Parsed TypeID instance.
	 * @throws {EmptyPrefixError} If the value includes a separator but has an empty prefix.
	 * @throws {InvalidBase32CharacterError} If the suffix includes invalid Base32 characters.
	 * @throws {InvalidBase32StringError} If the suffix overflows 128 bits or is otherwise invalid.
	 * @throws {InvalidPrefixError} If the parsed prefix does not satisfy TypeID prefix rules.
	 * @throws {InvalidSuffixLengthError} If the suffix length is not exactly 26 characters.
	 * @throws {MissingSeparatorError} If a non-empty prefix is present without the separator.
	 * @throws {PrefixMismatchError} If the parsed prefix does not match the expected prefix.
	 * @example
	 * let value = TypeID.fromString("user_01h455vb4pex5vsknk084sn02q", "user");
	 * value.prefix;
	 * // "user"
	 */
	static fromString<const prefix extends string>(value: string, prefix?: prefix): TypeID<prefix> {
		let separator = value.lastIndexOf(SEPARATOR);
		let start = separator + 1;

		if (separator === -1) {
			if (value.length === SUFFIX_LENGTH && isSuffixAt(value, 0)) {
				return TypeID.#checked("" as prefix, value as Base32, value);
			}
		} else if (
			separator > 0 &&
			value.length - start === SUFFIX_LENGTH &&
			isSuffixAt(value, start)
		) {
			if (!prefix) {
				return TypeID.#checked(
					value.slice(0, separator) as prefix,
					value.slice(start) as Base32,
					value,
				);
			}
			if (separator === prefix.length && value.startsWith(prefix)) {
				return TypeID.#checked(prefix, value.slice(start) as Base32, value);
			}
		}

		return TypeID.#reject(value, prefix);
	}

	/**
	 * A TypeID whose suffix is already checked and whose canonical string is `text`; the
	 * constructor still refuses an invalid prefix.
	 */
	static #checked<const prefix extends string>(
		prefix: prefix,
		suffix: Base32,
		text: string,
	): TypeID<prefix> {
		let value = new TypeID(prefix, suffix);
		value.#text = text;
		return value;
	}

	/**
	 * Parses a string the fast path refused, checking its parts in their documented order so it
	 * throws the error the first broken rule earns.
	 */
	static #reject<const prefix extends string>(value: string, prefix?: prefix): TypeID<prefix> {
		let separator = value.lastIndexOf(SEPARATOR);

		if (separator === -1) {
			if (value.length < SUFFIX_LENGTH) throw new InvalidSuffixLengthError(value.length);
			if (value.length > SUFFIX_LENGTH) throw new MissingSeparatorError(value);
			decode(value as Base32);
			return new TypeID("" as prefix, value as Base32);
		}

		let actualPrefix = value.slice(0, separator);
		let suffix = value.slice(separator + 1);
		if (!actualPrefix) throw new EmptyPrefixError(value);
		if (suffix.length !== SUFFIX_LENGTH) throw new InvalidSuffixLengthError(suffix.length);
		if (prefix && actualPrefix !== prefix) throw new PrefixMismatchError(prefix, actualPrefix);
		decode(suffix as Base32);
		return new TypeID(actualPrefix as prefix, suffix as Base32);
	}

	/**
	 * Builds a TypeID from an existing UUID and prefix.
	 *
	 * @template prefix String literal prefix type to apply.
	 * @param prefix Prefix to apply.
	 * @param uuid UUID to encode.
	 * @returns TypeID instance for the provided prefix.
	 * @throws {InvalidPrefixError} If the prefix does not satisfy TypeID prefix rules.
	 * @throws {InvalidUUIDFormatError} If the UUID is not in canonical lowercase format.
	 * @throws {InvalidUUIDLengthError} If the UUID does not have 36 characters.
	 * @throws {InvalidUUIDTypeError} If the UUID is not a string.
	 * @example
	 * let userId = TypeID.fromUUID("user", "01890a5d-ac96-774b-bcce-b302099a8057");
	 * userId.toString();
	 * // "user_01h455vb4pex5vsknk084sn02q"
	 */
	static fromUUID<const prefix extends string>(prefix: prefix, uuid: UUID) {
		let suffix = encode(uuid);
		return TypeID.#checked(prefix, suffix, join(prefix, suffix));
	}

	/**
	 * Returns whether a value is a valid TypeID string.
	 *
	 * When `prefix` is provided, this also validates that the parsed prefix matches it.
	 *
	 * @template prefix String literal prefix type to enforce.
	 * @param value Value to validate.
	 * @param prefix Optional expected prefix.
	 * @returns Whether the value is valid.
	 * @example
	 * TypeID.isValid("user_01h455vb4pex5vsknk084sn02q", "user");
	 * // true
	 * TypeID.isValid("user_01h455vb4pex5vsknk084sn02q", "org");
	 * // false
	 */
	static isValid<const prefix extends string>(value: string, prefix?: prefix): boolean {
		if (typeof value === "string" && (prefix === undefined || typeof prefix === "string")) {
			let separator = value.lastIndexOf(SEPARATOR);
			if (separator === -1) return value.length === SUFFIX_LENGTH && isSuffixAt(value, 0);
			if (separator === 0 || value.length - separator - 1 !== SUFFIX_LENGTH) return false;
			if (prefix && (separator !== prefix.length || !value.startsWith(prefix))) return false;
			return isSuffixAt(value, separator + 1) && isPrefixAt(value, separator);
		}
		try {
			TypeID.fromString(value, prefix);
			return true;
		} catch {
			return false;
		}
	}
}

/** The canonical string of a prefix and a suffix: the suffix alone when the prefix is empty. */
function join(prefix: string, suffix: string) {
	return prefix.length === 0 ? suffix : `${prefix}${SEPARATOR}${suffix}`;
}

/**
 * Creates a prefix-specific TypeID factory.
 *
 * @template prefix String literal prefix type to lock into the factory.
 * @param prefix Prefix to lock into the factory.
 * @returns Function that accepts a UUID and returns a TypeID.
 * @throws {InvalidPrefixError} If the captured prefix is invalid when the returned function is called.
 * @throws {InvalidUUIDFormatError} If the UUID passed to the returned function is invalid.
 * @throws {InvalidUUIDLengthError} If the UUID passed to the returned function has invalid length.
 * @throws {InvalidUUIDTypeError} If the UUID passed to the returned function is not a string.
 * @example
 * let createInvoiceId = typeid("invoice");
 * let invoiceId = createInvoiceId(generateUUID());
 */
export function typeid<prefix extends string>(prefix: prefix) {
	return (uuid: UUID) => TypeID.fromUUID(prefix, uuid);
}
