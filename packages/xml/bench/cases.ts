/**
 * Every case the XML benchmarks time: parsing RSS and Atom feeds, a sitemap and a SAML
 * response into a tree, and writing a feed and a sitemap back to text, against
 * fast-xml-parser, @xmldom/xmldom, xml2js and xmlbuilder2. `bun run bench --only xml` reads this.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, Suite } from "@sdxc/bench";

import { defineCase } from "@sdxc/bench";
import { unwrap } from "@sdxc/result";
import { DOMParser } from "@xmldom/xmldom";
import { XMLBuilder, XMLParser } from "fast-xml-parser";
import { parseString } from "xml2js";
import { create } from "xmlbuilder2";

import { XML } from "../src/index.js";

import { atomFeed, largeFeed, samlResponse, sitemap, smallFeed } from "./corpus.js";

/**
 * fast-xml-parser set to keep attributes, leave values as strings and resolve numeric
 * references, so it reads what the other libraries read.
 */
const FAST_PARSER_OPTIONS = {
	ignoreAttributes: false,
	parseTagValue: false,
	parseAttributeValue: false,
	ignoreDeclaration: true,
	ignorePiTags: true,
	htmlEntities: true,
};

/** fast-xml-parser's builder, writing the attributes it reads under its `@_` prefix. */
const FAST_BUILDER_OPTIONS = { ignoreAttributes: false };

/** The words of a document every library agrees on, whatever shape its tree takes. */
interface Summary {
	elements: string[];
	attributes: string[];
	texts: string[];
}

/** A parse case's input with the tree each writer takes, built before timing. */
interface WriteInput {
	document: XML.Document;
	fast: unknown;
	builder: unknown;
}

/**
 * Adds one element's name, attributes and text to `summary`. Its text is every run
 * of character data directly inside it, joined and trimmed, since libraries differ in
 * how they split a run and whether they keep indentation.
 */
function record(
	summary: Summary,
	name: string,
	attributes: Iterable<[string, string]>,
	text: string,
): void {
	summary.elements.push(name);
	for (let [key, value] of attributes) summary.attributes.push(`${name}@${key}=${value}`);
	let trimmed = text.trim();
	if (trimmed) summary.texts.push(`${name}:${trimmed}`);
}

/** Walks this package's tree. */
function summarizeElement(summary: Summary, element: XML.Element): void {
	let text = "";
	for (let child of element.children ?? []) {
		if (typeof child === "string") text += child;
		else summarizeElement(summary, child);
	}
	record(summary, element.name, Object.entries(element.attributes ?? {}), text);
}

/** The DOM node types the walk reads. */
const ELEMENT_NODE = 1;
const TEXT_NODE = 3;
const CDATA_SECTION_NODE = 4;

/** The part of a DOM node the walk reads, which @xmldom/xmldom's nodes satisfy. */
interface DomNode {
	nodeType: number;
	nodeName: string;
	nodeValue: string | null;
	childNodes: ArrayLike<DomNode>;
	attributes?: ArrayLike<{ name: string; value: string }>;
}

/** Walks a DOM element. */
function summarizeDom(summary: Summary, element: DomNode): void {
	let text = "";
	for (let index = 0; index < element.childNodes.length; index++) {
		let child = element.childNodes[index] as DomNode;
		if (child.nodeType === ELEMENT_NODE) summarizeDom(summary, child);
		else if (child.nodeType === TEXT_NODE || child.nodeType === CDATA_SECTION_NODE) {
			text += child.nodeValue ?? "";
		}
	}
	let attributes = Array.from(element.attributes ?? [], ({ name, value }): [string, string] => [
		name,
		value,
	]);
	record(summary, element.nodeName, attributes, text);
}

/**
 * Walks fast-xml-parser's default tree: repeated siblings become an array, an element
 * holding only text becomes that string, and attributes sit beside children under `@_`.
 */
function summarizeFast(summary: Summary, name: string, value: unknown): void {
	if (Array.isArray(value)) {
		for (let item of value) summarizeFast(summary, name, item);
		return;
	}
	if (typeof value !== "object" || value === null) {
		record(summary, name, [], String(value));
		return;
	}
	let attributes: Array<[string, string]> = [];
	let text = "";
	for (let [key, child] of Object.entries(value)) {
		if (key.startsWith("@_")) attributes.push([key.slice(2), String(child)]);
		else if (key === "#text") text += String(child);
		else summarizeFast(summary, key, child);
	}
	record(summary, name, attributes, text);
}

/**
 * Walks xml2js's default tree: every child list is an array, text sits under `_`,
 * attributes under `$`, and an element holding only text becomes that string.
 */
function summarize2js(summary: Summary, name: string, value: unknown): void {
	if (typeof value !== "object" || value === null) {
		record(summary, name, [], String(value));
		return;
	}
	let attributes: Array<[string, string]> = [];
	let text = "";
	for (let [key, child] of Object.entries(value)) {
		if (key === "$") {
			for (let [attribute, attributeValue] of Object.entries(child as object)) {
				attributes.push([attribute, String(attributeValue)]);
			}
		} else if (key === "_") text += String(child);
		else for (let item of child as unknown[]) summarize2js(summary, key, item);
	}
	record(summary, name, attributes, text);
}

/**
 * Brings any library's output to one order-free summary. Order is left out because
 * fast-xml-parser and xml2js group repeated siblings by name in their default trees,
 * which is how callers use them.
 */
function summarize(output: unknown): Summary | undefined {
	let summary: Summary = { elements: [], attributes: [], texts: [] };
	if (typeof output === "string") summarizeElement(summary, unwrap(XML.parse(output)).root);
	else if (output instanceof XML) summarizeElement(summary, output.root);
	else if (typeof output === "object" && output !== null && "documentElement" in output) {
		summarizeDom(summary, output.documentElement as DomNode);
	} else if (typeof output === "object" && output !== null && "xml2js" in output) {
		for (let [name, value] of Object.entries((output as { xml2js: object }).xml2js)) {
			summarize2js(summary, name, value);
		}
	} else if (typeof output === "object" && output !== null) {
		for (let [name, value] of Object.entries(output)) summarizeFast(summary, name, value);
	} else return undefined;
	summary.elements.sort();
	summary.attributes.sort();
	summary.texts.sort();
	return summary;
}

/**
 * Finds the first part of two summaries that differs.
 */
function compare(output: unknown, reference: unknown): string | undefined {
	let actual = summarize(output);
	let expected = summarize(reference);
	if (!actual || !expected) return undefined;
	for (let key of ["elements", "attributes", "texts"] as const) {
		let left = actual[key];
		let right = expected[key];
		if (left.length !== right.length) return `${left.length} ${key}, expected ${right.length}`;
		let index = left.findIndex((value, position) => value !== right[position]);
		if (index !== -1) return `${key} differ: ${left[index]} != ${right[index]}`;
	}
	return undefined;
}

/**
 * Parses with xml2js, whose synchronous parse hands its result to a callback.
 */
function parse2js(source: string): { xml2js: unknown } {
	let output: { xml2js: unknown } | undefined;
	parseString(source, (error: Error | null, result: unknown) => {
		if (error) throw error;
		output = { xml2js: result };
	});
	if (!output) throw new Error("xml2js answered asynchronously");
	return output;
}

/** Turns this package's element into fast-xml-parser's builder input. */
function toFast(element: XML.Element): unknown {
	let object: Record<string, unknown> = {};
	for (let [name, value] of Object.entries(element.attributes ?? {})) object[`@_${name}`] = value;
	let text = "";
	for (let child of element.children ?? []) {
		if (typeof child === "string") {
			text += child;
			continue;
		}
		let list = (object[child.name] ??= []) as unknown[];
		list.push(toFast(child));
	}
	if (text) object["#text"] = text;
	return object;
}

/** Turns this package's element into xmlbuilder2's object input. */
function toBuilder(element: XML.Element): unknown {
	let object: Record<string, unknown> = {};
	for (let [name, value] of Object.entries(element.attributes ?? {})) object[`@${name}`] = value;
	let text = "";
	for (let child of element.children ?? []) {
		if (typeof child === "string") {
			text += child;
			continue;
		}
		let list = (object[child.name] ??= []) as unknown[];
		list.push(toBuilder(child));
	}
	if (text) object["#"] = text;
	return object;
}

/**
 * Parses `source` once and shapes its tree for every writer.
 */
function writeInput(source: string): WriteInput {
	let document = unwrap(XML.parse(source)).toJSON();
	return {
		document,
		fast: { [document.root.name]: toFast(document.root) },
		builder: { [document.root.name]: toBuilder(document.root) },
	};
}

/**
 * Calls `parse` `times` times and answers the last output, so a document parsed in
 * microseconds is timed over a call long enough to read.
 */
function repeat<Output>(times: number, parse: () => Output): Output {
	let output = parse();
	for (let call = 1; call < times; call++) output = parse();
	return output;
}

/**
 * One parse case: this package, then each rival reading the same text, `times`
 * times per timed call.
 */
function parseCase(name: string, input: () => string, times = 1): BenchCase {
	return defineCase({
		name,
		input,
		libraries: [
			{ name: "@sdxc/xml", run: (source) => repeat(times, () => unwrap(XML.parse(source))) },
			{
				name: "fast-xml-parser",
				package: "fast-xml-parser",
				run: (source) => repeat(times, () => new XMLParser(FAST_PARSER_OPTIONS).parse(source)),
			},
			{
				name: "@xmldom/xmldom",
				package: "@xmldom/xmldom",
				run: (source) => repeat(times, () => new DOMParser().parseFromString(source, "text/xml")),
			},
			{ name: "xml2js", package: "xml2js", run: (source) => repeat(times, () => parse2js(source)) },
		],
	});
}

/**
 * One write case: this package, then each rival writing the same tree from its own
 * input shape, `times` times per timed call.
 */
function writeCase(name: string, input: () => string, times = 1): BenchCase {
	return defineCase({
		name,
		input: () => writeInput(input()),
		libraries: [
			{
				name: "@sdxc/xml",
				run: (tree) => repeat(times, () => unwrap(XML.stringify(tree.document))),
			},
			{
				name: "fast-xml-parser",
				package: "fast-xml-parser",
				run: (tree) =>
					repeat(times, () => new XMLBuilder(FAST_BUILDER_OPTIONS).build(tree.fast) as string),
			},
			{
				name: "xmlbuilder2",
				package: "xmlbuilder2",
				run: (tree) => repeat(times, () => create(tree.builder as object).end()),
			},
		],
	});
}

/** Items in the small feed, a blog's usual page. */
const SMALL_FEED_ITEMS = 20;

/** Parses of a small document per timed call, which bring the call to about a millisecond. */
const TIMES = 100;

/**
 * Calls per timed call for the large documents, which bring this package's call to a few
 * milliseconds, so a collection of the many small strings a tree holds lands in every call.
 */
const LARGE_TIMES = 10;

/** Entries in the Atom feed. */
const ATOM_ENTRIES = 50;

/** URLs in the sitemap. */
const SITEMAP_URLS = 1_000;

export const SUITE: Suite = {
	layout: "tables",
	verify: compare,
	cases: [
		parseCase(
			`parse an RSS feed, ${SMALL_FEED_ITEMS} items, ×${TIMES}`,
			() => smallFeed(SMALL_FEED_ITEMS),
			TIMES,
		),
		parseCase(`parse an RSS feed, 646 items (226 KB), ×${LARGE_TIMES}`, largeFeed, LARGE_TIMES),
		parseCase(
			`parse an Atom feed, ${ATOM_ENTRIES} entries, ×${LARGE_TIMES}`,
			() => atomFeed(ATOM_ENTRIES),
			LARGE_TIMES,
		),
		parseCase(
			`parse a sitemap, ${SITEMAP_URLS.toLocaleString("en")} URLs, ×${LARGE_TIMES}`,
			() => sitemap(SITEMAP_URLS),
			LARGE_TIMES,
		),
		parseCase(`parse a signed SAML response, ×${TIMES}`, samlResponse, TIMES),
		writeCase(`write an RSS feed, 646 items, ×${LARGE_TIMES}`, largeFeed, LARGE_TIMES),
		writeCase(
			`write a sitemap, ${SITEMAP_URLS.toLocaleString("en")} URLs, ×${LARGE_TIMES}`,
			() => sitemap(SITEMAP_URLS),
			LARGE_TIMES,
		),
	],
};
