/**
 * Every case the URI Template benchmarks time: expanding parsed and one-off templates at every
 * operator level, long exploded lists, non-ASCII values, and matching URIs back to variables,
 * against url-template, uri-templates and uri-template. `bun run bench --only uri-template` reads this.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, Suite } from "@sdxc/bench";

import { defineCase } from "@sdxc/bench";
import { unwrap } from "@sdxc/result";
import { parse as parseUriTemplate } from "uri-template";
import uriTemplates from "uri-templates";
import { parseTemplate } from "url-template";

import type { Variables } from "../src/index.js";

import { expand, UriTemplate } from "../src/index.js";

/** Expansions per timed call, enough that the garbage collector's pauses average out within each call. */
const TIMES = 10_000;

/** A REST collection link, as an API client follows it page after page. */
const API_TEMPLATE =
	"https://api.example.com/repos/{owner}/{repo}/issues{?state,labels,sort,direction,per_page,page}";

/** One template per operator and value kind, from RFC 6570's level 1 to level 4 examples. */
const OPERATOR_TEMPLATES = [
	"{var}",
	"{hello}",
	"{var:3}",
	"{list}",
	"{list*}",
	"{keys}",
	"{keys*}",
	"{+path}/here",
	"{+path:6}/here",
	"{+list*}",
	"{+keys*}",
	"X{#var}",
	"{#path:6}/here",
	"{#keys*}",
	"X{.var}",
	"X{.list*}",
	"X{.keys}",
	"{/var,x}/here",
	"{/list*,path:4}",
	"{/keys*}",
	"{;x,y,empty}",
	"{;hello:5}",
	"{;list*}",
	"{;keys*}",
	"{?x,y,empty}",
	"{?var:3}",
	"{?list*}",
	"{?keys*}",
	"?fixed=yes{&x}",
	"{&list*}",
	"{&keys}",
];

/** The values the operator templates expand, as RFC 6570 section 3.2 lists them. */
const OPERATOR_VALUES: Variables = {
	var: "value",
	hello: "Hello World!",
	path: "/foo/bar",
	list: ["red", "green", "blue"],
	keys: { semi: ";", dot: ".", comma: "," },
	x: "1024",
	y: "768",
	empty: "",
};

/** The template for exploded lists and maps, as a search page writes its facets. */
const EXPLODE_TEMPLATE = "/catalog{/path*}{?ids*}{&filter*}";

/** The template for non-ASCII values, as a search box submits them. */
const TEXT_TEMPLATE = "/search{?q,lang}";

/** One variable set for {@link API_TEMPLATE}, varied by `index` so no library sees a repeat. */
function apiValues(index: number): Variables {
	return {
		owner: `owner-${index % 97}`,
		repo: `project.${index}`,
		state: index % 3 === 0 ? "open" : "closed",
		labels: index % 2 === 0 ? ["bug", "help wanted"] : undefined,
		sort: "updated",
		direction: index % 5 === 0 ? undefined : "desc",
		per_page: 50,
		page: (index % 20) + 1,
	};
}

/** `count` variable sets for {@link API_TEMPLATE}. */
function apiInputs(count = TIMES): Variables[] {
	return Array.from({ length: count }, (_, index) => apiValues(index));
}

/** A search phrase in several scripts, accents and emoji included, varied by `index`. */
function phrase(index: number): string {
	return `café crème ${index} — 東京の天気 ☀️ naïve façade Ελληνικά`;
}

/** Expanded URIs, each read once so a string built in pieces pays its copy inside the timed call. */
interface Expanded {
	uris: string[];
	read: number;
}

/** `uris`, with the first character of each read into a sum the runner keeps. */
function readEach(uris: string[]): Expanded {
	let read = 0;
	for (let uri of uris) read += uri.length === 0 ? 0 : uri.charCodeAt(0);
	return { uris, read };
}

/** Expands `template` once per variable set with each library's compiled template. */
function compiled(build: () => (values: Variables) => string) {
	let expandOne: ((values: Variables) => string) | undefined;
	return (inputs: Variables[]) => {
		expandOne ??= build();
		let active = expandOne;
		return readEach(inputs.map((values) => active(values)));
	};
}

/** Our expansion's string, so every library answers in the same shape. */
function ours(template: string): () => (values: Variables) => string {
	return () => {
		let parsed = unwrap(UriTemplate.parse(template));
		return (values) => unwrap(parsed.expand(values));
	};
}

/** Every library, each compiling `template` once and expanding it with a variable set per call. */
function compiledLibraries(template: string) {
	return [
		{ name: "@sdxc/uri-template", run: compiled(ours(template)) },
		{
			name: "url-template",
			package: "url-template",
			run: compiled(() => {
				let parsed = parseTemplate(template);
				return (values) => parsed.expand(values as never);
			}),
		},
		{
			name: "uri-templates",
			package: "uri-templates",
			run: compiled(() => {
				let parsed = uriTemplates(template);
				return (values) => parsed.fill(values);
			}),
		},
		{
			name: "uri-template",
			package: "uri-template",
			run: compiled(() => {
				let parsed = parseUriTemplate(template);
				return (values) => parsed.expand(values);
			}),
		},
	];
}

/** Following a paginated API link with a parsed template, the common call. */
const API_CASE: BenchCase = defineCase({
	name: "expand an API link 10,000 times",
	input: () => apiInputs(),
	libraries: compiledLibraries(API_TEMPLATE),
});

/** Parsing and expanding in one call, as a client follows a link it reads once. */
const ONE_SHOT_CASE: BenchCase = defineCase({
	name: "parse and expand 10,000 links",
	input: () => apiInputs(),
	libraries: [
		{
			name: "@sdxc/uri-template",
			run: (inputs: Variables[]) =>
				readEach(inputs.map((values) => unwrap(expand(API_TEMPLATE, values)))),
		},
		{
			name: "url-template",
			package: "url-template",
			run: (inputs: Variables[]) =>
				readEach(inputs.map((values) => parseTemplate(API_TEMPLATE).expand(values as never))),
		},
		{
			name: "uri-templates",
			package: "uri-templates",
			run: (inputs: Variables[]) =>
				readEach(inputs.map((values) => uriTemplates(API_TEMPLATE).fill(values))),
		},
		{
			name: "uri-template",
			package: "uri-template",
			run: (inputs: Variables[]) =>
				readEach(inputs.map((values) => parseUriTemplate(API_TEMPLATE).expand(values))),
		},
	],
});

/** Each library's compiled operator templates, expanded with the RFC values. */
function operators(build: (template: string) => (values: Variables) => string) {
	let expanders: ((values: Variables) => string)[] | undefined;
	return (passes: number) => {
		expanders ??= OPERATOR_TEMPLATES.map(build);
		let out: string[] = [];
		for (let pass = 0; pass < passes; pass++) {
			for (let expandOne of expanders) out.push(expandOne(OPERATOR_VALUES));
		}
		return readEach(out);
	};
}

/** Every operator at every level: strings, lists, associative arrays, prefixes and explodes. */
const OPERATORS_CASE: BenchCase = defineCase({
	name: "expand 31 templates of every operator 1,000 times",
	input: () => 1_000,
	libraries: [
		{ name: "@sdxc/uri-template", run: operators((template) => ours(template)()) },
		{
			name: "url-template",
			package: "url-template",
			run: operators((template) => {
				let parsed = parseTemplate(template);
				return (values) => parsed.expand(values as never);
			}),
		},
		{
			name: "uri-templates",
			package: "uri-templates",
			run: operators((template) => {
				let parsed = uriTemplates(template);
				return (values) => parsed.fill(values);
			}),
		},
		{
			name: "uri-template",
			package: "uri-template",
			run: operators((template) => {
				let parsed = parseUriTemplate(template);
				return (values) => parsed.expand(values);
			}),
		},
	],
});

/** Exploding a 50-segment path, 100 ids and a 20-key filter map into one URI, 1,000 times. */
const EXPLODE_CASE: BenchCase = defineCase({
	name: "explode 170 list and map items 1,000 times",
	input: () =>
		Array.from({ length: 1_000 }, (_, index) => ({
			path: Array.from({ length: 50 }, (_, segment) => `section-${segment}`),
			ids: Array.from({ length: 100 }, (_, id) => index * 100 + id),
			filter: Object.fromEntries(
				Array.from({ length: 20 }, (_, key) => [`field${key}`, `value ${key}`]),
			),
		})),
	libraries: compiledLibraries(EXPLODE_TEMPLATE),
});

/** Percent-encoding accented, CJK and emoji text as UTF-8 octets. */
const TEXT_CASE: BenchCase = defineCase({
	name: "percent-encode 10,000 non-ASCII queries",
	input: () => Array.from({ length: TIMES }, (_, index) => ({ q: phrase(index), lang: "fr-CA" })),
	libraries: compiledLibraries(TEXT_TEMPLATE),
});

/** The URIs {@link API_TEMPLATE} expands to, for matching back. */
function apiUris(): string[] {
	let template = unwrap(UriTemplate.parse(API_TEMPLATE));
	return apiInputs().map((values) => unwrap(template.expand(values)));
}

/** Reading request URIs back into variables, as a router does. */
const MATCH_CASE: BenchCase = defineCase({
	name: "match 10,000 URIs",
	input: apiUris,
	libraries: [
		{
			name: "@sdxc/uri-template",
			run: (() => {
				let template: UriTemplate | undefined;
				return (uris: string[]) => {
					let active = (template ??= unwrap(UriTemplate.parse(API_TEMPLATE)));
					return uris.map((uri) => unwrap(active.match(uri)));
				};
			})(),
		},
		{
			name: "uri-templates",
			package: "uri-templates",
			run: (() => {
				let template: ReturnType<typeof uriTemplates> | undefined;
				return (uris: string[]) => {
					let active = (template ??= uriTemplates(API_TEMPLATE));
					return uris.map((uri) => active.fromUri(uri, { strict: true }) ?? null);
				};
			})(),
		},
	],
});

/** The URIs or matched variables a case answered, one per input. */
function listOf(output: unknown): unknown[] {
	return Array.isArray(output) ? output : (output as Expanded).uris;
}

/** Holds every library to the reference's exact strings and matched variables. */
function verify(output: unknown, reference: unknown): string | undefined {
	let actual = JSON.stringify(output);
	let expected = JSON.stringify(reference);
	if (actual === expected) return undefined;
	let outputs = listOf(output);
	let references = listOf(reference);
	let index = references.findIndex(
		(item, at) => JSON.stringify(item) !== JSON.stringify(outputs[at]),
	);
	return `item ${index} is ${JSON.stringify(outputs[index])}, not ${JSON.stringify(references[index])}`;
}

export const SUITE: Suite = {
	layout: "tables",
	cases: [API_CASE, ONE_SHOT_CASE, OPERATORS_CASE, EXPLODE_CASE, TEXT_CASE, MATCH_CASE],
	verify,
};
