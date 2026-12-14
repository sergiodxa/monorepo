import { readFileSync } from "node:fs";

/**
 * Every case the JSONC benchmarks time: reading a tsconfig.json, VS Code settings, a
 * wrangler.jsonc, a devcontainer.json and a 455 KB lockfile, and stripping a config to JSON,
 * against jsonc-parser, strip-json-comments, json5 and comment-json. `bun run bench` reads this.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, Suite } from "@sdxc/bench";

import { defineCase } from "@sdxc/bench";
import { isFailure } from "@sdxc/result";
import * as commentJson from "comment-json";
import JSON5 from "json5";
import * as jsoncParser from "jsonc-parser/lib/esm/main.js";
import stripJsonComments from "strip-json-comments";

import { parse, strip } from "../src/index.js";

/** Reads of a config-sized document per timed call, which bring the call near a millisecond. */
const TIMES = 100;

/**
 * Reads of the lockfile per timed call. One read allocates thousands of objects in well under
 * a millisecond, so a single read per call puts a collection in some calls and not others.
 */
const LOCKFILE_TIMES = 5;

/**
 * Reads a fixture beside this file, as UTF-8.
 *
 * @param name - The file name in `bench/fixtures/`
 */
function fixture(name: string): () => string {
	return () => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");
}

/** Every whitespace character, which a strip may blank a comment's characters to. */
const WHITESPACE = /\s/g;

/** Calls `work` on the input `times` times, answering the last output. */
function repeat<Output>(work: (text: string) => Output, times: number): (text: string) => Output {
	return (text) => {
		let last = work(text);
		for (let index = 1; index < times; index++) last = work(text);
		return last;
	};
}

/** Parses with this package, throwing a failure so a disqualified run is never timed. */
function parseSdxc(text: string): unknown {
	let result = parse(text);
	if (isFailure(result)) throw result.error;
	return result.data;
}

/** jsonc-parser with trailing commas allowed, throwing when it reports any error. */
function parseJsoncParser(text: string): unknown {
	let errors: jsoncParser.ParseError[] = [];
	let value: unknown = jsoncParser.parse(text, errors, { allowTrailingComma: true });
	if (errors.length > 0) throw new Error(jsoncParser.printParseErrorCode(errors[0]!.error));
	return value;
}

/** strip-json-comments with trailing commas removed too, then the runtime's `JSON.parse`. */
function parseStripJsonComments(text: string): unknown {
	return JSON.parse(stripJsonComments(text, { trailingCommas: true }));
}

/** Parsing `source` `times` times with each library. */
function parseCase(name: string, source: () => string, times: number): BenchCase {
	return defineCase({
		name,
		input: source,
		libraries: [
			{ name: "@sdxc/jsonc", run: repeat(parseSdxc, times) },
			{ name: "jsonc-parser", package: "jsonc-parser", run: repeat(parseJsoncParser, times) },
			{
				name: "strip-json-comments",
				package: "strip-json-comments",
				title: "strip-json-comments {version} + JSON.parse",
				run: repeat(parseStripJsonComments, times),
			},
			{ name: "json5", package: "json5", run: repeat((text) => JSON5.parse(text), times) },
			{
				name: "comment-json",
				package: "comment-json",
				run: repeat((text) => commentJson.parse(text), times),
			},
		],
	});
}

/** Stripping `source` to JSON `times` times with each library that removes trailing commas. */
function stripCase(name: string, source: () => string, times: number): BenchCase {
	return defineCase({
		name,
		input: source,
		libraries: [
			{ name: "@sdxc/jsonc", run: repeat(strip, times) },
			{
				name: "strip-json-comments",
				package: "strip-json-comments",
				run: repeat((text) => stripJsonComments(text, { trailingCommas: true }), times),
			},
		],
	});
}

/**
 * Holds a parse to the same values as this package's, keys in order, which JSON text captures
 * (comment-json's comment symbols are left out of it), and a strip to the same text wherever
 * it is not whitespace, since strip-json-comments keeps a block comment's tabs as tabs.
 */
function verify(output: unknown, reference: unknown): string | undefined {
	if (typeof output === "string" && typeof reference === "string") {
		return output.replaceAll(WHITESPACE, " ") === reference.replaceAll(WHITESPACE, " ")
			? undefined
			: "different text";
	}
	return JSON.stringify(output) === JSON.stringify(reference) ? undefined : "different value";
}

/** Reading four config files and a lockfile, then stripping, one table per runtime. */
export const SUITE: Suite = {
	layout: "tables",
	verify,
	cases: [
		parseCase(`parse tsconfig.json ×${TIMES}`, fixture("tsconfig.json"), TIMES),
		parseCase(`parse VS Code settings.json ×${TIMES}`, fixture("settings.json"), TIMES),
		parseCase(`parse wrangler.jsonc ×${TIMES}`, fixture("wrangler.jsonc"), TIMES),
		parseCase(`parse devcontainer.json ×${TIMES}`, fixture("devcontainer.json"), TIMES),
		parseCase(
			`parse 455 KB bun.lock ×${LOCKFILE_TIMES}`,
			fixture("bun.lock.jsonc"),
			LOCKFILE_TIMES,
		),
		stripCase(`strip wrangler.jsonc ×${TIMES}`, fixture("wrangler.jsonc"), TIMES),
		stripCase(
			`strip 455 KB bun.lock ×${LOCKFILE_TIMES}`,
			fixture("bun.lock.jsonc"),
			LOCKFILE_TIMES,
		),
	],
};
