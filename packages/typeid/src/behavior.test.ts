/**
 * Pins what TypeID accepts, rejects and returns across every character position of a suffix,
 * a prefix and a UUID, so a faster encoder, decoder or validator must answer exactly as the
 * reference implementation did: same values, same error class, same message, same order.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createHash } from "node:crypto";

import type { UUID } from "@sdxc/uuid";

import { describe, expect, test } from "vitest";

import type { Base32 } from "./lib/base32.js";

import { decode, encode, isBase32 } from "./lib/base32.js";

import { TypeID } from "./index.js";

/** A valid UUIDv7 suffix and the UUID it encodes, the base every mutation starts from. */
const SUFFIX = "01h455vb4pex5vsknk084sn02q";

/** The UUID {@link SUFFIX} encodes. */
const UUID_TEXT = "01890a5d-ac96-774b-bcce-b302099a8057";

/**
 * Every character a mutation writes into one position: all of ASCII, then non-ASCII code units
 * that case-folding or a careless table could mistake for an alphabet letter, and a lone
 * surrogate.
 */
const CHARACTERS: string[] = [
	...Array.from({ length: 128 }, (_, code) => String.fromCharCode(code)),
	"é",
	"İ",
	"ı",
	"K",
	"İ",
	"\uD800",
	"０",
	String.fromCharCode(0x100 + 48),
];

/** Replaces the character at `index` of `text` with `character`. */
function replaceAt(text: string, index: number, character: string) {
	return text.slice(0, index) + character + text.slice(index + 1);
}

/** What a call answered: its value, or the class and message of what it threw. */
function outcome(run: () => unknown): string {
	try {
		return `ok:${String(run())}`;
	} catch (error) {
		return error instanceof Error ? `${error.name}:${error.message}` : `throw:${String(error)}`;
	}
}

/** Everything a parsed TypeID reports, read in one string so a digest covers all of it. */
function describeParsed(value: TypeID<string>) {
	return `${value.prefix}|${value.suffix}|${value.toUUID()}|${value.toString()}|${value.toDate()?.getTime() ?? "null"}`;
}

/** The SHA-256 of `lines`, so thousands of pinned outcomes fit in one expectation. */
function digest(lines: string[]) {
	return createHash("sha256").update(lines.join("\n")).digest("hex");
}

/** Strings `fromString` reads, each tried with no expected prefix, the right one and a wrong one. */
function parseInputs(): string[] {
	let inputs = [
		SUFFIX,
		`user_${SUFFIX}`,
		`user_profile_${SUFFIX}`,
		`a_${SUFFIX}`,
		`${"a".repeat(63)}_${SUFFIX}`,
		`${"a".repeat(64)}_${SUFFIX}`,
		`_${SUFFIX}`,
		`__${SUFFIX}`,
		`user__${SUFFIX}`,
		`_user_${SUFFIX}`,
		`User_${SUFFIX}`,
		`user1_${SUFFIX}`,
		`user-x_${SUFFIX}`,
		`user${SUFFIX}`,
		`user_${SUFFIX.toUpperCase()}`,
		SUFFIX.toUpperCase(),
		`user_${SUFFIX}_`,
		`user_${SUFFIX}x`,
		`user_${SUFFIX.slice(1)}`,
		"",
		"_",
		"user_",
		"user",
		"123",
		`user_7${"z".repeat(25)}`,
		`user_8${"z".repeat(25)}`,
		`user_8${"z".repeat(24)}i`,
		`user_z${"z".repeat(24)}i`,
		`user_i${"z".repeat(25)}`,
		`User_8${"z".repeat(25)}`,
		`User_${SUFFIX.slice(1)}`,
		`user_${"0".repeat(26)}`,
		"0".repeat(26),
		`7${"z".repeat(25)}`,
		`8${"0".repeat(25)}`,
		"0".repeat(25),
		"0".repeat(27),
	];

	for (let index = 0; index < 26; index++) {
		for (let character of CHARACTERS) inputs.push(`user_${replaceAt(SUFFIX, index, character)}`);
	}
	for (let character of CHARACTERS) {
		inputs.push(`${character}_${SUFFIX}`);
		inputs.push(`a${character}_${SUFFIX}`);
		inputs.push(`a${character}b_${SUFFIX}`);
		inputs.push(replaceAt(SUFFIX, 0, character));
		inputs.push(replaceAt(SUFFIX, 25, character));
	}
	for (let length = 0; length <= 65; length++) inputs.push(`${"a".repeat(length)}_${SUFFIX}`);
	return inputs;
}

/** UUID strings `fromUUID` reads: the valid one, then every character of it replaced in turn. */
function uuidInputs(): string[] {
	let inputs = [
		UUID_TEXT,
		UUID_TEXT.toUpperCase(),
		"00000000-0000-0000-0000-000000000000",
		"ffffffff-ffff-ffff-ffff-ffffffffffff",
		UUID_TEXT.slice(1),
		`${UUID_TEXT}0`,
		UUID_TEXT.replaceAll("-", ""),
		"",
	];
	for (let index = 0; index < 36; index++) {
		for (let character of CHARACTERS) inputs.push(replaceAt(UUID_TEXT, index, character));
	}
	return inputs;
}

describe("pinned TypeID behavior", () => {
	test("fromString answers every pinned input as before", () => {
		let lines: string[] = [];
		for (let input of parseInputs()) {
			for (let prefix of [undefined, "user", "org"]) {
				let parsed = outcome(() => describeParsed(TypeID.fromString(input, prefix)));
				let valid = TypeID.isValid(input, prefix);
				expect(valid, `isValid(${JSON.stringify(input)}, ${prefix})`).toBe(
					parsed.startsWith("ok:"),
				);
				lines.push(`${JSON.stringify(input)} ${prefix} ${parsed}`);
			}
		}
		expect(lines.length).toBe(12_957);
		expect(digest(lines)).toBe("14fe209838f69a1f930a549c3e9ef46b94eb0925ff5928becfbf4144ed3ac127");
	});

	test("fromUUID answers every pinned input as before", () => {
		let lines: string[] = [];
		for (let input of uuidInputs()) {
			for (let prefix of ["user", "", "User"]) {
				lines.push(
					`${JSON.stringify(input)} ${prefix} ${outcome(() => describeParsed(TypeID.fromUUID(prefix, input as UUID)))}`,
				);
			}
		}
		expect(lines.length).toBe(14_712);
		expect(digest(lines)).toBe("3189317f86aa74cf9cdd318c5e90d021b9827ba6f529ac28be4b69fc729c661d");
	});

	test("base32 helpers answer every pinned input as before", () => {
		let lines: string[] = [];
		for (let input of uuidInputs())
			lines.push(`encode ${JSON.stringify(input)} ${outcome(() => encode(input))}`);
		for (let input of parseInputs()) {
			let suffix = input.startsWith("user_") ? input.slice(5) : input;
			lines.push(`decode ${JSON.stringify(suffix)} ${outcome(() => decode(suffix as Base32))}`);
			lines.push(`isBase32 ${JSON.stringify(suffix)} ${isBase32(suffix)}`);
		}
		expect(digest(lines)).toBe("044a3fb6548ed8ae3c88d276279517bfae7cb214b5babddeb3730ac0a9508acd");
	});

	test("reads the error a malformed suffix gives in position order", () => {
		expect(outcome(() => TypeID.fromString(`user_8${"z".repeat(24)}i`))).toBe(
			"InvalidBase32StringError:Invalid base32 string",
		);
		expect(outcome(() => TypeID.fromString(`user_i${"z".repeat(25)}`))).toBe(
			"InvalidBase32CharacterError:Invalid base32 character: i",
		);
		expect(outcome(() => TypeID.fromString(`User_8${"z".repeat(25)}`))).toBe(
			"InvalidBase32StringError:Invalid base32 string",
		);
		expect(outcome(() => TypeID.fromString(`User_${SUFFIX}`))).toBe(
			'InvalidPrefixError:Invalid prefix "User". Must be at most 63 ASCII letters [a-z_]',
		);
		expect(outcome(() => TypeID.fromString(`user_${SUFFIX.toUpperCase()}`))).toBe(
			"InvalidBase32CharacterError:Invalid base32 character: H",
		);
	});

	test("answers values that are not strings as before", () => {
		let values = [null, undefined, 123, {}, ["user"], new String(`user_${SUFFIX}`)];
		let lines = values.map((value) => {
			let input = value as unknown as string;
			return [
				outcome(() => encode(input)),
				outcome(() => TypeID.fromUUID("user", input as UUID).toString()),
				outcome(() => TypeID.isValid(input)),
				outcome(() => TypeID.isValid(input, "user")),
				outcome(() => TypeID.isValid(`user_${SUFFIX}`, input)),
				outcome(() => isBase32(value)),
			].join(" ");
		});
		expect(lines).toMatchInlineSnapshot(`
			[
			  "InvalidUUIDTypeError:Expected a string, got object InvalidUUIDTypeError:Expected a string, got object ok:false ok:false ok:true ok:false",
			  "InvalidUUIDTypeError:Expected a string, got undefined InvalidUUIDTypeError:Expected a string, got undefined ok:false ok:false ok:true ok:false",
			  "InvalidUUIDTypeError:Expected a string, got number InvalidUUIDTypeError:Expected a string, got number ok:false ok:false ok:false ok:false",
			  "InvalidUUIDTypeError:Expected a string, got object InvalidUUIDTypeError:Expected a string, got object ok:false ok:false ok:false ok:false",
			  "InvalidUUIDTypeError:Expected a string, got object InvalidUUIDTypeError:Expected a string, got object ok:false ok:false ok:false ok:false",
			  "InvalidUUIDTypeError:Expected a string, got object InvalidUUIDTypeError:Expected a string, got object ok:true ok:true ok:false ok:false",
			]
		`);
	});

	test("encodes the largest and smallest UUIDs", () => {
		expect(encode("00000000-0000-0000-0000-000000000000")).toBe("0".repeat(26));
		expect(encode("ffffffff-ffff-ffff-ffff-ffffffffffff")).toBe(`7${"z".repeat(25)}`);
		expect(decode(`7${"z".repeat(25)}` as Base32)).toBe("ffffffff-ffff-ffff-ffff-ffffffffffff");
		expect(TypeID.fromUUID("user", UUID_TEXT as UUID).toString()).toBe(`user_${SUFFIX}`);
	});

	test("toString of a constructed TypeID decodes its suffix as before", () => {
		let lines: string[] = [];
		for (let input of parseInputs()) {
			let suffix = input.startsWith("user_") ? input.slice(5) : input;
			lines.push(
				`${JSON.stringify(suffix)} ${outcome(() => new TypeID("user", suffix as Base32).toString())}`,
			);
			lines.push(
				`${JSON.stringify(suffix)} ${outcome(() => new TypeID("", suffix as Base32).toString())}`,
			);
		}
		expect(digest(lines)).toBe("c193f06d9222f0a91b22bb82d4e68727a7461c839f560f0c4e30ef087705b93f");
	});
});
