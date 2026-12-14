/**
 * Every case the user agent benchmarks time: reading a day's mix of headers into browser, system
 * and device against ua-parser-js, bowser and detect-browser, and telling bots from browsers
 * against isbot. `bun run bench --only user-agent` reads this list, so the README times these calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, Suite } from "@sdxc/bench";

import { defineCase } from "@sdxc/bench";
import Bowser from "bowser";
import { detect } from "detect-browser";
import { isbot } from "isbot";
import { UAParser } from "ua-parser-js";

import { isBot, parse } from "../src/index.js";

import { BOTS, BROWSERS } from "./agents.js";

/** Passes over the mix per timed call, so a row reads in hundredths of a millisecond. */
const PASSES = 100;

/** The 50-header mix {@link PASSES} times over, browsers first in each pass, as traffic arrives. */
function traffic(): string[] {
	let headers: string[] = [];
	for (let pass = 0; pass < PASSES; pass++) headers.push(...BROWSERS, ...BOTS);
	return headers;
}

/** Reads every header in `headers`, answering the results so the work stays observable. */
function each(read: (header: string) => unknown) {
	return (headers: string[]) => headers.map(read);
}

/** Checks every header in `headers`, answering how many passed so every library agrees. */
function count(check: (header: string) => boolean) {
	return (headers: string[]) => {
		let passed = 0;
		for (let header of headers) if (check(header)) passed++;
		return passed;
	};
}

/** Reading the whole mix into browser, engine, system and device with each library. */
const PARSE_CASE: BenchCase = defineCase({
	name: "parse 5,000 headers",
	input: traffic,
	libraries: [
		{ name: "@sdxc/user-agent", run: each(parse) },
		{
			name: "ua-parser-js",
			package: "ua-parser-js",
			run: each((header) => new UAParser(header).getResult()),
		},
		{ name: "bowser", package: "bowser", run: each((header) => Bowser.parse(header)) },
		{ name: "detect-browser", package: "detect-browser", run: each(detect) },
	],
});

/** Telling the crawlers and HTTP clients in the mix from the browsers. */
const BOT_CASE: BenchCase = defineCase({
	name: "check 5,000 headers for bots",
	input: traffic,
	libraries: [
		{ name: "@sdxc/user-agent", run: count(isBot) },
		{ name: "isbot", package: "isbot", run: count(isbot) },
	],
});

/**
 * Holds the bot checkers to one count. The parsers' readings stay unchecked, since each library
 * names browsers and systems in its own vocabulary; the README lists where they disagree.
 */
function verify(output: unknown, reference: unknown): string | undefined {
	if (typeof reference !== "number" || output === reference) return undefined;
	return `found ${String(output)} bots, not ${reference}`;
}

export const SUITE: Suite = { layout: "tables", cases: [PARSE_CASE, BOT_CASE], verify };
