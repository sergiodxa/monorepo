/**
 * Every case the UUID benchmarks time: generating v4 and v7 values against uuid, uuidv7 and
 * `@lukeed/uuid`, and validating well-formed and malformed strings against uuid's `validate`.
 * `bun run bench --only uuid` reads this list, so the README times exactly these calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, Suite } from "@sdxc/bench";

import { v4 as lukeedV4 } from "@lukeed/uuid/secure";
import { defineCase } from "@sdxc/bench";
import { v4 as uuidV4, v7 as uuidV7, validate } from "uuid";
import { uuidv4, uuidv7 } from "uuidv7";

import { isUUID } from "../src/index.js";
import { generateUUID as generateV4 } from "../src/v4.js";
import { generateUUID as generateV7 } from "../src/v7.js";

/** Calls per timed sample, so a row of sub-microsecond calls reads in hundredths of a millisecond. */
const TIMES = 10_000;

/**
 * The sum of the last character of every generated value, kept where the engine must compute it.
 * A value joined with `+` is a rope until it is read, so reading each one charges its library
 * for the flattening a caller pays when it stores or compares the value.
 */
const SINK = { code: 0 };

/** Calls `generate` {@link TIMES} times, reading each value once and answering the last. */
function repeat(generate: () => string) {
	return () => {
		let last = "";
		let code = 0;
		for (let index = 0; index < TIMES; index++) {
			last = generate();
			code += last.charCodeAt(35);
		}
		SINK.code = code;
		return last;
	};
}

/** Checks every string in `values`, answering how many passed so every library agrees. */
function count(check: (value: string) => boolean) {
	return (values: string[]) => {
		let passed = 0;
		for (let value of values) if (check(value)) passed++;
		return passed;
	};
}

/** {@link TIMES} lowercase v4 and v7 UUIDs, half of each, the values a server receives. */
function wellFormed(): string[] {
	return Array.from({ length: TIMES }, (_, index) => (index % 2 ? uuidV7() : uuidV4()));
}

/**
 * {@link TIMES} strings a validator must refuse: a wrong length, a misplaced hyphen and a non-hex
 * digit at the end, the last two 36 characters long so a length check alone cannot reject them.
 */
function malformed(): string[] {
	return Array.from({ length: TIMES }, (_, index) => {
		let id = uuidV4();
		if (index % 3 === 0) return id.slice(0, 35);
		if (index % 3 === 1) return `${id.slice(0, 8)}${id.slice(9, 10)}-${id.slice(10)}`;
		return `${id.slice(0, 35)}g`;
	});
}

/** Generating {@link TIMES} random version 4 UUIDs with each library. */
const V4_CASE: BenchCase = defineCase({
	name: "generate 10,000 v4",
	input: () => TIMES,
	libraries: [
		{ name: "@sdxc/uuid", run: repeat(generateV4) },
		{ name: "uuid", package: "uuid", run: repeat(uuidV4) },
		{ name: "uuidv7", package: "uuidv7", run: repeat(uuidv4) },
		{
			name: "@lukeed/uuid",
			title: "@lukeed/uuid {version} secure",
			package: "@lukeed/uuid",
			run: repeat(lukeedV4),
		},
	],
});

/** Generating {@link TIMES} time-ordered version 7 UUIDs with each library. */
const V7_CASE: BenchCase = defineCase({
	name: "generate 10,000 v7",
	input: () => TIMES,
	libraries: [
		{ name: "@sdxc/uuid", run: repeat(generateV7) },
		{ name: "uuid", package: "uuid", run: repeat(uuidV7) },
		{ name: "uuidv7", package: "uuidv7", run: repeat(uuidv7) },
	],
});

/** Validating `values` with `isUUID` and uuid's `validate`. */
function validateCase(name: string, values: () => string[]): BenchCase {
	return defineCase({
		name,
		input: values,
		libraries: [
			{ name: "@sdxc/uuid", run: count(isUUID) },
			{ name: "uuid", package: "uuid", run: count(validate) },
		],
	});
}

/** Generation and validation, one table per runtime. */
export const SUITE: Suite = {
	layout: "tables",
	cases: [
		V4_CASE,
		V7_CASE,
		validateCase("validate 10,000 UUIDs", wellFormed),
		validateCase("reject 10,000 malformed strings", malformed),
	],
};
