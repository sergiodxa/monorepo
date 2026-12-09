/**
 * Shopify's theme tags: `paginate`, `form`, `section`, `sections`, `style`,
 * `stylesheet`, `javascript` and `schema`. The markup each writes around its body is
 * written as markup, and every value placed in an attribute is escaped first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Liquid } from "../../index.js";

import { lookup, Markup, toCollection, toInteger, toText } from "../../lib/values.js";

import { attributes, escapeHTML } from "./html.js";

/** `collection.products by 12`, with an optional `window_size: 2`. */
const PAGINATE = /^(.+?)\s+by\s+([^,\s]+)\s*(?:,?\s*window_size\s*:\s*(\S+))?\s*$/s;

/** A dotted variable path, which `paginate` can shadow with the current page's items. */
const PATH = /^[A-Za-z_][\w-]*(?:\.[A-Za-z_][\w-]*)*$/;

/** A `name: value` argument, whose name may hold dashes (`data-id: 1`). */
const KEYWORD = /^([A-Za-z_][\w-]*)\s*:\s*(.+)$/s;

/** Where Shopify posts each form type. */
const FORM_ACTIONS: Record<string, string> = {
	activate_customer_password: "/account/activate",
	cart: "/cart",
	contact: "/contact#contact_form",
	create_customer: "/account",
	currency: "/cart/update",
	customer: "/contact#contact_form",
	customer_address: "/account/addresses",
	customer_login: "/account/login",
	guest_login: "/account/login",
	localization: "/localization",
	product: "/cart/add",
	recover_customer_password: "/account/recover",
	reset_customer_password: "/account/reset",
	storefront_password: "/password",
};

/** What the tags read from the plugin's options. */
export interface TagOptions {
	pageUrl: (page: number) => string;
	formActions: Record<string, string>;
	sectionSettings: Record<string, Record<string, unknown>>;
}

/** A tag's arguments, evaluated: positional values first, then `name: value` pairs. */
interface Arguments {
	positional: unknown[];
	keywords: Array<[string, unknown]>;
}

/** Splits tag markup at the commas between arguments, outside quotes and brackets. */
function splitArguments(markup: string): string[] {
	let parts: string[] = [];
	let depth = 0;
	let quote = "";
	let start = 0;
	for (let index = 0; index < markup.length; index++) {
		let char = markup[index]!;
		if (quote) {
			if (char === quote) quote = "";
		} else if (char === '"' || char === "'") quote = char;
		else if (char === "[" || char === "(") depth++;
		else if (char === "]" || char === ")") depth--;
		else if (char === "," && depth === 0) {
			parts.push(markup.slice(start, index));
			start = index + 1;
		}
	}
	parts.push(markup.slice(start));
	return parts.map((part) => part.trim()).filter(Boolean);
}

/** Evaluates a tag's arguments in the current scope. */
function readArguments(markup: string, context: Liquid.TagContext): Arguments {
	let result: Arguments = { positional: [], keywords: [] };
	for (let part of splitArguments(markup)) {
		let keyword = KEYWORD.exec(part);
		if (keyword) result.keywords.push([keyword[1]!, context.evaluate(keyword[2]!)]);
		else result.positional.push(context.evaluate(part));
	}
	return result;
}

/** Reads a collection as an array, expanding a range. */
function toArray(value: unknown): unknown[] {
	let collection = toCollection(value);
	if (Array.isArray(collection)) return collection;
	return Array.from({ length: collection.size }, (_, index) => collection.start + index);
}

/**
 * Returns a value that reads like `base` except at `keys`, where it holds
 * `replacement`. The original object, getters and drop methods included, stays
 * untouched and is reached through the prototype.
 */
function replaceAt(base: unknown, keys: string[], replacement: unknown): unknown {
	let [key, ...rest] = keys;
	if (key === undefined) return replacement;
	let derived = Object.create(typeof base === "object" && base !== null ? base : null);
	Object.defineProperty(derived, key, {
		value: replaceAt(lookup(base, key), rest, replacement),
		enumerable: true,
	});
	return derived;
}

/**
 * The page links `paginate.parts` lists: the first and last page, `windowSize` pages
 * either side of the current one, and one `…` for each gap between them.
 */
function pageParts(
	current: number,
	pages: number,
	windowSize: number,
	pageUrl: (page: number) => string,
): Array<Record<string, unknown>> {
	let parts: Array<Record<string, unknown>> = [];
	let gap = false;
	for (let page = 1; page <= pages; page++) {
		let shown = page === 1 || page === pages || Math.abs(page - current) <= windowSize;
		if (!shown) {
			if (!gap) parts.push({ title: "…", is_link: false });
			gap = true;
			continue;
		}
		gap = false;
		if (page === current) parts.push({ title: page, is_link: false });
		else parts.push({ title: page, url: pageUrl(page), is_link: true });
	}
	return parts;
}

/**
 * `{% paginate collection.products by 12 %}`: reads the page from `current_page`
 * (1 when unset), shadows the collection with that page's items inside the body, and
 * sets `paginate` as Shopify does. A computed collection still sets `paginate`, but
 * only a dotted path can be shadowed.
 */
function paginateTag({ pageUrl }: TagOptions): Liquid.TagHandler {
	return (tag, context) => {
		let match = PAGINATE.exec(tag.markup.trim());
		if (!match) {
			context.write(
				new Markup("Liquid syntax error: Valid syntax: paginate [collection] by number"),
			);
			return;
		}
		let [, expression = "", sizeMarkup = "", windowMarkup] = match;
		let items = toArray(context.evaluate(expression));
		let pageSize = Math.max(1, toInteger(context.evaluate(sizeMarkup)));
		let windowSize = windowMarkup === undefined ? 3 : toInteger(context.evaluate(windowMarkup));
		let current = Math.max(1, toInteger(context.get("current_page")) || 1);
		let pages = Math.ceil(items.length / pageSize);
		let offset = (current - 1) * pageSize;
		let paginate: Record<string, unknown> = {
			current_offset: offset,
			current_page: current,
			items: items.length,
			page_param: "page",
			page_size: pageSize,
			pages,
			parts: pageParts(current, pages, windowSize, pageUrl),
		};
		if (current > 1) {
			paginate.previous = { title: "« Previous", url: pageUrl(current - 1), is_link: true };
		}
		if (current < pages) {
			paginate.next = { title: "Next »", url: pageUrl(current + 1), is_link: true };
		}
		let variables: Record<string, unknown> = { paginate };
		let path = expression.trim();
		if (PATH.test(path)) {
			let [root = "", ...keys] = path.split(".");
			variables[root] = replaceAt(context.get(root), keys, items.slice(offset, offset + pageSize));
		}
		context.renderChildren(variables);
	};
}

/**
 * `{% form 'product', product, class: 'buy' %}`: writes a `<form>` posting where
 * Shopify posts that type, with the hidden `form_type` and `utf8` inputs, every other
 * keyword as an attribute and `return_to` as a hidden input; `form` is set in the body.
 */
function formTag({ formActions }: TagOptions): Liquid.TagHandler {
	return (tag, context) => {
		let { positional, keywords } = readArguments(tag.markup, context);
		let type = toText(positional[0]);
		let object = positional[1];
		let named = new Map(keywords);
		let returnTo = named.get("return_to");
		named.delete("return_to");
		let action = Object.hasOwn(formActions, type) ? formActions[type] : `/${type}`;
		if (type === "new_comment" && object) action = `${toText(lookup(object, "url"))}/comments`;
		let defaults: Array<[string, unknown]> = [
			["method", "post"],
			["action", action],
		];
		if (type === "product") {
			let id = lookup(object, "id");
			if (id !== undefined && id !== null) defaults.push(["id", `product_form_${toText(id)}`]);
			defaults.push(["class", "shopify-product-form"], ["enctype", "multipart/form-data"]);
		}
		defaults.push(["accept-charset", "UTF-8"]);
		let merged = new Map(defaults);
		for (let [name, value] of named) merged.set(name, value);
		let html = `<form${attributes([...merged])}>`;
		html += `<input type="hidden" name="form_type" value="${escapeHTML(type)}" />`;
		html += '<input type="hidden" name="utf8" value="✓" />';
		if (returnTo !== undefined && returnTo !== null) {
			html += `<input type="hidden" name="return_to" value="${escapeHTML(returnTo)}" />`;
		}
		context.write(new Markup(html));
		context.renderChildren({ form: { errors: null, posted_successfully: false } });
		context.write(new Markup("</form>"));
	};
}

/**
 * `{% section 'header' %}`: renders the partial `sections/header` in its own scope
 * inside Shopify's wrapper, with `section.id` and `section.settings` set.
 */
function sectionTag({ sectionSettings }: TagOptions): Liquid.TagHandler {
	return (tag, context) => {
		let name = toText(readArguments(tag.markup, context).positional[0]);
		let settings = Object.hasOwn(sectionSettings, name) ? sectionSettings[name] : {};
		context.write(
			new Markup(
				`<div${attributes([
					["id", `shopify-section-${name}`],
					["class", "shopify-section"],
				])}>`,
			),
		);
		context.render(`sections/${name}`, { section: { id: name, settings } });
		context.write(new Markup("</div>"));
	};
}

/** `{% sections 'header-group' %}`: renders the partial `sections/header-group` in its own scope. */
const sectionsTag: Liquid.TagHandler = (tag, context) => {
	let name = toText(readArguments(tag.markup, context).positional[0]);
	context.render(`sections/${name}`);
};

/** Builds a block tag that writes its body inside an element. */
function wrapTag(open: string, close: string): Liquid.TagHandler {
	return (_tag, context) => {
		context.write(new Markup(open));
		context.renderChildren();
		context.write(new Markup(close));
	};
}

/**
 * The tag handlers by name.
 *
 * @param options - Page URLs, form actions and section settings
 */
export function shopifyTags(options: TagOptions): Record<string, Liquid.TagHandler> {
	return {
		paginate: paginateTag(options),
		form: formTag({ ...options, formActions: { ...FORM_ACTIONS, ...options.formActions } }),
		section: sectionTag(options),
		sections: sectionsTag,
		style: wrapTag("<style data-shopify>", "</style>"),
		stylesheet: wrapTag("<style>", "</style>"),
		javascript: wrapTag("<script>", "</script>"),
		schema: () => {},
	};
}
