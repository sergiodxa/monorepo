import platform from "#platform/escape";

/**
 * Shopify's filters that write HTML: links, script and stylesheet tags, images,
 * `highlight`, `time_tag` and `default_pagination`. Each escapes the data it places
 * and returns markup, so `toRemix` reads the tags as elements and never as text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Liquid } from "../../index.js";

import { strftime } from "../../lib/strftime.js";
import { lookup, Markup, toText } from "../../lib/values.js";

import { imageSource } from "./urls.js";

/** Characters escaped inside text and attribute values, and their entities. */
const ENTITIES: Record<string, string> = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	'"': "&quot;",
	"'": "&#39;",
};

/** The display format `time_tag` uses when given none, Shopify's default. */
const TIME_FORMAT = "%a, %d %b %Y %H:%M:%S %z";

/** URL schemes a link written by a filter refuses, since they run script on click. */
const UNSAFE_SCHEME = /^\s*(?:javascript|vbscript|data):/i;

/** Escapes text for an HTML attribute value or text node. */
export function escapeHTML(value: unknown): string {
	return platform.escapeHTML(toText(value));
}

/**
 * Escapes the text a filter wraps in an element, leaving entities already written
 * alone, so `| escape | link_to: url` escapes once, as `escape_once` does.
 */
function escapeOnce(value: unknown): string {
	return toText(value).replace(
		/[<>"']|&(?!(?:[A-Za-z][A-Za-z0-9]*|#\d+|#x[0-9A-Fa-f]+);)/g,
		(char) => ENTITIES[char]!,
	);
}

/** Writes attributes in order, skipping `nil`, writing `true` as a bare name. */
export function attributes(entries: Array<[string, unknown]>): string {
	let html = "";
	for (let [name, value] of entries) {
		if (value === null || value === undefined || value === false) continue;
		if (!/^[A-Za-z_:][\w:.-]*$/.test(name)) continue;
		html += value === true ? ` ${name}` : ` ${name}="${escapeHTML(value)}"`;
	}
	return html;
}

/** A URL safe for an `href`: anything that would run script becomes `#`. */
function safeHref(value: unknown): string {
	let url = toText(value);
	return UNSAFE_SCHEME.test(url) ? "#" : url;
}

/** Reads a filter input as a date: a `Date`, Unix seconds, a date string, or `now`. */
function toDate(value: unknown): Date | null {
	if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
	if (value === "now" || value === "today") return new Date();
	if (typeof value === "number") return new Date(value * 1000);
	let text = toText(value).trim();
	if (!text) return null;
	let parsed = /^\d+$/.test(text) ? new Date(Number(text) * 1000) : new Date(text);
	return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** One link in `default_pagination`'s output. */
function paginationPart(part: unknown, current: unknown): string {
	let title = escapeHTML(lookup(part, "title"));
	if (lookup(part, "is_link")) {
		return `<span class="page"><a href="${escapeHTML(lookup(part, "url"))}">${title}</a></span>`;
	}
	if (toText(lookup(part, "title")) === toText(current)) {
		return `<span class="page current">${title}</span>`;
	}
	return `<span class="deco">${title}</span>`;
}

/** The HTML filters by name. */
export function htmlFilters(): Record<string, Liquid.Filter> {
	return {
		link_to: (input, [url, title]) =>
			new Markup(
				`<a${attributes([
					["href", safeHref(url)],
					["title", title ?? ""],
				])}>${escapeOnce(input)}</a>`,
			),
		script_tag: (input) =>
			new Markup(
				`<script${attributes([
					["src", input],
					["type", "text/javascript"],
				])}></script>`,
			),
		stylesheet_tag: (input, [media], keywords) =>
			new Markup(
				`<link${attributes([
					["href", input],
					["rel", "stylesheet"],
					["type", "text/css"],
					["media", keywords.media ?? media ?? "all"],
				])} />`,
			),
		img_tag: (input, [alt, className]) =>
			new Markup(
				`<img${attributes([
					["src", imageSource(input)],
					["alt", alt ?? lookup(input, "alt") ?? ""],
					["class", className],
				])} />`,
			),
		image_tag: (input, _args, keywords) => {
			let { alt, ...rest } = keywords;
			return new Markup(
				`<img${attributes([
					["src", imageSource(input)],
					["alt", alt ?? lookup(input, "alt") ?? ""],
					...Object.entries(rest),
				])} />`,
			);
		},
		highlight: (input, [terms]) => {
			let words = toText(terms)
				.split(/\s+/)
				.filter(Boolean)
				.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
			if (words.length === 0) return new Markup(escapeHTML(input));
			let pattern = new RegExp(`(${words.join("|")})`, "i");
			let pieces = toText(input).split(pattern);
			let html = pieces
				.map((piece, index) =>
					index % 2 === 1
						? `<strong class="highlight">${escapeHTML(piece)}</strong>`
						: escapeHTML(piece),
				)
				.join("");
			return new Markup(html);
		},
		time_tag: (input, [format], keywords) => {
			let date = toDate(input);
			if (!date) return input;
			let display = strftime(date, toText(keywords.format ?? format ?? TIME_FORMAT));
			let datetime =
				keywords.datetime === undefined
					? date.toISOString().replace(/\.\d{3}Z$/, "Z")
					: strftime(date, toText(keywords.datetime));
			return new Markup(
				`<time${attributes([["datetime", datetime]])}>${escapeHTML(display)}</time>`,
			);
		},
		default_pagination: (input, _args, keywords) => {
			let parts: string[] = [];
			let previous = lookup(input, "previous");
			if (previous) {
				let label = escapeHTML(keywords.previous ?? "« Previous");
				parts.push(
					`<span class="prev"><a href="${escapeHTML(lookup(previous, "url"))}">${label}</a></span>`,
				);
			}
			let current = lookup(input, "current_page");
			let list = lookup(input, "parts");
			for (let part of Array.isArray(list) ? list : []) parts.push(paginationPart(part, current));
			let next = lookup(input, "next");
			if (next) {
				let label = escapeHTML(keywords.next ?? "Next »");
				parts.push(
					`<span class="next"><a href="${escapeHTML(lookup(next, "url"))}">${label}</a></span>`,
				);
			}
			return new Markup(parts.join(" "));
		},
	};
}

/**
 * Builds a vendor or type link: `/collections/<kind>?q=<value>` and the anchor around it.
 *
 * @param kind - `vendors` or `types`
 */
export function collectionLinkFilters(kind: "vendors" | "types"): [Liquid.Filter, Liquid.Filter] {
	let url: Liquid.Filter = (input) => `/collections/${kind}?q=${encodeURIComponent(toText(input))}`;
	let link: Liquid.Filter = (input) =>
		new Markup(
			`<a${attributes([
				["href", url(input, [], {})],
				["title", input],
			])}>${escapeOnce(input)}</a>`,
		);
	return [url, link];
}
