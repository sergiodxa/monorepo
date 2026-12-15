/**
 * Every case the messageformat benchmarks time: compiling a catalog, formatting each kind of
 * compiled message many times and formatting a catalog once, against messageformat (MF2) and
 * intl-messageformat (the same messages in ICU syntax). `bun run bench --only messageformat`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, Suite } from "@sdxc/bench";

import { defineCase } from "@sdxc/bench";
import { IntlMessageFormat } from "intl-messageformat";
import { MessageFormat as RivalMessageFormat, parseMessage } from "messageformat";

import { MessageFormat, parse } from "../src/index.js";

import type { CatalogEntry, MessageKind } from "./catalog.js";

import { catalog, message, valueSets } from "./catalog.js";

/** How many messages the one-shot case compiles and formats, a large app's translation file. */
const CATALOG_SIZE = 1_000;

/** How many messages the compiling and parsing cases read in one call: every locale's catalog. */
const COMPILED = 5_000;

/** How many value records a formatting case reads; one pass formats each record once. */
const RECORDS = 1_000;

/**
 * How many times a formatting case formats its compiled message in one call: enough for a
 * few milliseconds, more for messages that select or join text without formatting a number.
 */
const FORMATS: Record<MessageKind, number> = {
	text: 1_000_000,
	variables: 100_000,
	plural: 10_000,
	ordinal: 10_000,
	select: 100_000,
	nested: 10_000,
	number: 10_000,
};

/** The locale every case formats for. */
const LOCALE = "en";

/** The Unicode isolate controls MessageFormat 2 wraps placeholders in and ICU syntax leaves out. */
const ISOLATES = /[\u2066-\u2069]/g;

/** What each formatting case's row is called. */
const KIND_LABELS: Record<MessageKind, string> = {
	text: "plain text",
	variables: "two string variables",
	plural: "a plural",
	ordinal: "an ordinal",
	select: "a select",
	nested: "select and plural, nested",
	number: "two numbers with options",
};

/**
 * Compares formatted strings with the isolate controls removed, since MessageFormat 2 adds
 * them around string placeholders by default; outputs that are not string lists are equal
 * by construction (the compile and parse rows return counts and data models).
 */
function verify(output: unknown, reference: unknown): string | undefined {
	if (!Array.isArray(output) || !Array.isArray(reference)) return undefined;
	if (typeof reference[0] !== "string") return undefined;
	if (output.length !== reference.length)
		return `${output.length} strings, not ${reference.length}`;
	for (let index = 0; index < reference.length; index++) {
		let one = String(output[index]).replace(ISOLATES, "");
		let other = String(reference[index]).replace(ISOLATES, "");
		if (one !== other) return `formats ${JSON.stringify(one)}, not ${JSON.stringify(other)}`;
	}
	return undefined;
}

/** Constructing every message of a catalog, which parses and validates each. */
const COMPILE_CASE: BenchCase = defineCase({
	name: `compile ${COMPILED.toLocaleString("en")} messages`,
	input: () => catalog(COMPILED),
	libraries: [
		{
			name: "@sdxc/messageformat",
			run: (entries: CatalogEntry[]) =>
				entries.map((entry) => new MessageFormat(LOCALE, entry.mf2)),
		},
		{
			name: "messageformat",
			package: "messageformat",
			run: (entries: CatalogEntry[]) =>
				entries.map((entry) => new RivalMessageFormat(LOCALE, entry.mf2)),
		},
		{
			name: "intl-messageformat",
			package: "intl-messageformat",
			run: (entries: CatalogEntry[]) =>
				entries.map((entry) => new IntlMessageFormat(entry.mf1, LOCALE)),
		},
	],
});

/** Parsing every message of a catalog to its data model, with no formatter built. */
const PARSE_CASE: BenchCase = defineCase({
	name: `parse ${COMPILED.toLocaleString("en")} messages`,
	input: () => catalog(COMPILED),
	libraries: [
		{
			name: "@sdxc/messageformat",
			run: (entries: CatalogEntry[]) => entries.map((entry) => parse(entry.mf2)),
		},
		{
			name: "messageformat",
			package: "messageformat",
			run: (entries: CatalogEntry[]) => entries.map((entry) => parseMessage(entry.mf2)),
		},
	],
});

/** Formatting one compiled message of a kind {@link FORMATS} times, each with other values. */
function formatCase(kind: MessageKind): BenchCase {
	let { mf2, mf1 } = message(kind);
	let times = FORMATS[kind];
	return defineCase({
		name: `format ${KIND_LABELS[kind]} ×${times.toLocaleString("en")}`,
		input: () => valueSets(kind, RECORDS),
		libraries: [
			{
				name: "@sdxc/messageformat",
				run: (sets: Record<string, unknown>[]) => {
					let formatter = FORMATTERS.ours(mf2);
					return formatPasses(sets, times, (values) => formatter.format(values));
				},
			},
			{
				name: "messageformat",
				package: "messageformat",
				run: (sets: Record<string, unknown>[]) => {
					let formatter = FORMATTERS.rival(mf2);
					return formatPasses(sets, times, (values) => formatter.format(values));
				},
			},
			{
				name: "intl-messageformat",
				package: "intl-messageformat",
				run: (sets: Record<string, unknown>[]) => {
					let formatter = FORMATTERS.intl(mf1);
					return formatPasses(sets, times, (values) => String(formatter.format(values)));
				},
			},
		],
	});
}

/**
 * Formats the records in passes until `times` messages are formatted, returning the last
 * pass's strings: a call retains one pass of output, so its collections stay short.
 */
function formatPasses(
	sets: Record<string, unknown>[],
	times: number,
	format: (values: Record<string, unknown>) => string,
): string[] {
	let output: string[] = [];
	for (let done = 0; done < times; done += sets.length) output = sets.map(format);
	return output;
}

/**
 * Compiled formatters by source, so a formatting case times formatting alone, as an app that
 * compiles its catalog once and formats on every request does.
 */
const FORMATTERS = {
	ours: memoize((source: string) => new MessageFormat(LOCALE, source)),
	rival: memoize((source: string) => new RivalMessageFormat(LOCALE, source)),
	intl: memoize((source: string) => new IntlMessageFormat(source, LOCALE)),
};

/** Caches one formatter per source. */
function memoize<T>(create: (source: string) => T): (source: string) => T {
	let cache = new Map<string, T>();
	return (source) => {
		let hit = cache.get(source);
		if (hit !== undefined) return hit;
		let created = create(source);
		cache.set(source, created);
		return created;
	};
}

/** Compiling and formatting each message of a catalog once, as a one-off render does. */
const ONE_SHOT_CASE: BenchCase = defineCase({
	name: `compile and format ${CATALOG_SIZE.toLocaleString("en")} messages once`,
	input: () => catalog(CATALOG_SIZE),
	libraries: [
		{
			name: "@sdxc/messageformat",
			run: (entries: CatalogEntry[]) =>
				entries.map((entry) => new MessageFormat(LOCALE, entry.mf2).format(entry.values)),
		},
		{
			name: "messageformat",
			package: "messageformat",
			run: (entries: CatalogEntry[]) =>
				entries.map((entry) => new RivalMessageFormat(LOCALE, entry.mf2).format(entry.values)),
		},
		{
			name: "intl-messageformat",
			package: "intl-messageformat",
			run: (entries: CatalogEntry[]) =>
				entries.map((entry) =>
					String(new IntlMessageFormat(entry.mf1, LOCALE).format(entry.values)),
				),
		},
	],
});

export const SUITE: Suite = {
	layout: "tables",
	verify,
	cases: [
		COMPILE_CASE,
		PARSE_CASE,
		formatCase("text"),
		formatCase("variables"),
		formatCase("plural"),
		formatCase("ordinal"),
		formatCase("select"),
		formatCase("nested"),
		formatCase("number"),
		ONE_SHOT_CASE,
	],
};
