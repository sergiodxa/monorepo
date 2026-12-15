/**
 * Every case the JSONPath benchmarks time: compiled queries over a store catalog and an OpenAPI
 * description (wildcards, deep scans, slices, filters and every function), and one-shot queries
 * over RFC 9535's bookstore, against jsonpath-plus, jsonpath, json-p3 and jsonpath-rfc9535.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, LibraryDefinition, Suite } from "@sdxc/bench";

import { defineCase } from "@sdxc/bench";
import { unwrap } from "@sdxc/result";
import { compile as p3Compile } from "json-p3";
import jp from "jsonpath";
import { JSONPath as JSONPathPlus } from "jsonpath-plus";
import { paths as rfcPaths, query as rfcQuery } from "jsonpath-rfc9535";

import type { JSONValue } from "../src/index.js";

import { JSONPath } from "../src/index.js";

import { bookstore, catalog, openApi } from "./corpus.js";

/** How many products the catalog lists, a few milliseconds of scanning per deep query. */
const PRODUCTS = 10_000;

/** How many paths the OpenAPI description holds. */
const API_PATHS = 1_000;

/** How many times a one-shot case runs its list of queries in one timed call. */
const TIMES = 100;

/** The same query in RFC 9535 syntax and, when the legacy libraries can express it, in theirs. */
interface Dialects {
	rfc: string;
	legacy?: string;
	/** How many times one timed call runs the query, so a light query outlasts a collection. */
	times?: number;
}

/**
 * A memo that parses an RFC query with this package on first use, so a compiled case times
 * only selection.
 *
 * @param source - The query text.
 */
function compiled(source: string): () => JSONPath {
	return memo(() => unwrap(JSONPath.parse(source)));
}

/**
 * The value `build` returns, built on the first call and reused after it.
 *
 * @param build - Builds the value.
 */
function memo<T>(build: () => T): () => T {
	let value: T | undefined;
	return () => {
		value ??= build();
		return value;
	};
}

/**
 * Each library selecting the values `query` names, compiled once where the library can
 * compile; the legacy libraries join only when the query has a legacy form.
 *
 * @param query - The query in each dialect.
 */
function compiledLibraries(query: Dialects): LibraryDefinition<JSONValue>[] {
	let ours = compiled(query.rfc);
	let p3 = memo(() => p3Compile(query.rfc));
	let times = query.times ?? 1;
	let libraries: LibraryDefinition<JSONValue>[] = [
		{ name: "@sdxc/jsonpath", run: (input) => repeat(times, () => ours().values(input)) },
		{
			name: "json-p3",
			package: "json-p3",
			run: (input) =>
				repeat(times, () =>
					p3()
						.query(input)
						.map((node) => node.value),
				),
		},
		{
			name: "jsonpath-rfc9535",
			package: "jsonpath-rfc9535",
			run: (input) => repeat(times, () => rfcQuery(input, query.rfc)),
		},
	];
	let legacy = query.legacy;
	if (legacy === undefined) return libraries;
	libraries.push(
		{
			name: "jsonpath-plus",
			package: "jsonpath-plus",
			run: (input) => repeat(times, () => JSONPathPlus({ path: legacy, json: input })),
		},
		{
			name: "jsonpath",
			package: "jsonpath",
			run: (input) => repeat(times, () => jp.query(input, legacy)),
		},
	);
	return libraries;
}

/**
 * The result of the last of `times` calls of `run`.
 *
 * @param times - How many calls to make.
 * @param run - One selection.
 */
function repeat(times: number, run: () => unknown): unknown {
	let result = run();
	for (let round = 1; round < times; round++) result = run();
	return result;
}

/**
 * A case selecting values from the catalog with one compiled query.
 *
 * @param name - The row's name.
 * @param query - The query in each dialect.
 */
function catalogCase(name: string, query: Dialects): BenchCase {
	return defineCase({
		name: rowName(name, query),
		input: () => catalog(PRODUCTS),
		libraries: compiledLibraries(query),
	});
}

/** A row's name, with `×N` when one call runs the query `N` times. */
function rowName(name: string, query: Dialects): string {
	return query.times === undefined ? name : `${name} ×${query.times}`;
}

/** A list of field reads, `$.store.products[*].title`. */
const WILDCARD_CASE = catalogCase("wildcard", {
	rfc: "$.store.products[*].title",
	legacy: "$.store.products[*].title",
	times: 10,
});

/** A deep scan for every price in the catalog, `$..price`. */
const DEEP_SCAN_CASE = catalogCase("deep scan", { rfc: "$..price", legacy: "$..price" });

/** A slice with a step, `$.store.products[100:9000:3].sku`. */
const SLICE_CASE = catalogCase("slice", {
	rfc: "$.store.products[100:9000:3].sku",
	legacy: "$.store.products[100:9000:3].sku",
	times: 20,
});

/** A filter of two comparisons joined by `&&`. */
const COMPARISON_CASE = catalogCase("filter: comparison", {
	rfc: "$.store.products[?@.price < 20 && @.category == 'books'].sku",
	legacy: "$.store.products[?(@.price < 20 && @.category == 'books')].sku",
	times: 5,
});

/** A filter reading a nested member and an existence test. */
const NESTED_CASE = catalogCase("filter: nested member", {
	rfc: "$.store.products[?@.stock.warehouse == 'east' && @.available == true].id",
	legacy: "$.store.products[?(@.stock.warehouse == 'east' && @.available == true)].id",
	times: 5,
});

/** `length()` and `count()` over each product's tags and ratings. */
const LENGTH_COUNT_CASE = catalogCase("filter: length and count", {
	rfc: "$.store.products[?length(@.tags) > 2 && count(@.ratings[*]) >= 3].id",
	times: 5,
});

/** `match()` and `search()`, an I-Regexp per product. */
const REGEX_CASE = catalogCase("filter: match and search", {
	rfc: "$.store.products[?match(@.sku, 'BK-[0-9]{4}') && search(@.title, 'Rings')].title",
	times: 5,
});

/** `value()` over a descendant query inside each product. */
const VALUE_CASE = catalogCase("filter: value", {
	rfc: "$.store.products[?value(@..warehouse) == 'west'].id",
});

/** Every `$ref` an OpenAPI description holds, the deep scan a bundler runs. */
const OPENAPI_REFS_CASE = defineCase({
	name: "OpenAPI: every $ref",
	input: () => openApi(API_PATHS),
	libraries: compiledLibraries({ rfc: "$..['$ref']", legacy: "$..['$ref']" }),
});

/** Every operation id under `$.paths`, two wildcards deep. */
const OPENAPI_OPERATIONS_CASE = defineCase({
	name: "OpenAPI: operation ids ×10",
	input: () => openApi(API_PATHS),
	libraries: compiledLibraries({
		rfc: "$.paths[*][*].operationId",
		legacy: "$.paths[*][*].operationId",
		times: 10,
	}),
});

/** `$..price` parsed once by this package for the paths case. */
const PRICE_QUERY = compiled("$..price");

/** `$..price` compiled once by json-p3 for the paths case. */
const P3_PRICE_QUERY = memo(() => p3Compile("$..price"));

/** Every normalized path a deep scan selects, for a caller that edits the nodes it finds. */
const PATHS_CASE = defineCase({
	name: "normalized paths ×3",
	input: () => catalog(PRODUCTS),
	libraries: [
		{
			name: "@sdxc/jsonpath",
			run: (input) =>
				repeat(3, () =>
					PRICE_QUERY()
						.select(input)
						.map((node) => node.path),
				),
		},
		{
			name: "json-p3",
			package: "json-p3",
			run: (input) =>
				repeat(3, () =>
					P3_PRICE_QUERY()
						.query(input)
						.map((node) => node.normalizedPath()),
				),
		},
		{
			name: "jsonpath-rfc9535",
			package: "jsonpath-rfc9535",
			run: (input) => repeat(3, () => rfcPaths(input, "$..price")),
		},
		{
			name: "jsonpath-plus",
			package: "jsonpath-plus",
			run: (input) =>
				repeat(3, () => JSONPathPlus({ path: "$..price", json: input, resultType: "path" })),
		},
	],
});

/** Queries a caller writes once and runs once, over RFC 9535's bookstore. */
const ONE_SHOT_QUERIES: Dialects[] = [
	{ rfc: "$.store.book[*].author", legacy: "$.store.book[*].author" },
	{ rfc: "$..author", legacy: "$..author" },
	{ rfc: "$.store.*", legacy: "$.store.*" },
	{ rfc: "$.store..price", legacy: "$.store..price" },
	{ rfc: "$..book[2]", legacy: "$..book[2]" },
	{ rfc: "$..book[-1]", legacy: "$..book[-1:]" },
	{ rfc: "$..book[0,1]", legacy: "$..book[0,1]" },
	{ rfc: "$..book[:2]", legacy: "$..book[:2]" },
	{ rfc: "$..book[?@.isbn]", legacy: "$..book[?(@.isbn)]" },
	{ rfc: "$..book[?@.price < 10]", legacy: "$..book[?(@.price < 10)]" },
];

/** Running each bookstore query once, parsing included, `TIMES` over. */
const ONE_SHOT_CASE = defineCase({
	name: "one-shot queries",
	input: () => bookstore(),
	libraries: [
		{
			name: "@sdxc/jsonpath",
			run: (input) =>
				oneShot((query) => {
					return unwrap(JSONPath.parse(query.rfc)).values(input);
				}),
		},
		{
			name: "json-p3",
			package: "json-p3",
			run: (input) =>
				oneShot((query) =>
					p3Compile(query.rfc)
						.query(input)
						.map((node) => node.value),
				),
		},
		{
			name: "jsonpath-rfc9535",
			package: "jsonpath-rfc9535",
			run: (input) => oneShot((query) => rfcQuery(input, query.rfc)),
		},
		{
			name: "jsonpath-plus",
			package: "jsonpath-plus",
			run: (input) => oneShot((query) => JSONPathPlus({ path: query.legacy ?? "", json: input })),
		},
		{
			name: "jsonpath",
			package: "jsonpath",
			run: (input) => oneShot((query) => jp.query(input, query.legacy ?? "")),
		},
	],
});

/**
 * Every one-shot query's values, `TIMES` over; the last round's results are returned.
 *
 * @param run - One library selecting one query's values.
 */
function oneShot(run: (query: Dialects) => unknown): unknown[] {
	let results: unknown[] = [];
	for (let round = 0; round < TIMES; round++) results = ONE_SHOT_QUERIES.map(run);
	return results;
}

/**
 * Why `output` differs from this package's `reference`. RFC 9535 leaves the order of a
 * descendant segment's nodes partly open, so a result list holding the same nodes in another
 * order passes, as does a list of such lists.
 */
function verify(output: unknown, reference: unknown): string | undefined {
	if (sameNodes(output, reference)) return undefined;
	if (Array.isArray(output) && Array.isArray(reference) && output.length === reference.length) {
		if (output.every((item, index) => sameNodes(item, reference[index]))) return undefined;
	}
	let actual = JSON.stringify(output);
	let expected = JSON.stringify(reference);
	let at = 0;
	while (actual[at] === expected[at]) at++;
	return `differs at ${at}: ${actual.slice(Math.max(0, at - 40), at + 40)}`;
}

/** Whether two results hold the same values, in any order. */
function sameNodes(output: unknown, reference: unknown): boolean {
	if (JSON.stringify(output) === JSON.stringify(reference)) return true;
	if (!Array.isArray(output) || !Array.isArray(reference)) return false;
	if (output.length !== reference.length) return false;
	let sorted = (list: unknown[]) => JSON.stringify(list.map((item) => JSON.stringify(item)).sort());
	return sorted(output) === sorted(reference);
}

export const SUITE: Suite = {
	layout: "tables",
	verify,
	cases: [
		WILDCARD_CASE,
		DEEP_SCAN_CASE,
		SLICE_CASE,
		COMPARISON_CASE,
		NESTED_CASE,
		LENGTH_COUNT_CASE,
		REGEX_CASE,
		VALUE_CASE,
		OPENAPI_REFS_CASE,
		OPENAPI_OPERATIONS_CASE,
		PATHS_CASE,
		ONE_SHOT_CASE,
	],
};
