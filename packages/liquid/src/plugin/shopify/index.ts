/**
 * Shopify's filters and tags that make sense without a store behind them: money, handles,
 * hashes, asset and image URLs, HTML helpers, `paginate`, `form`, `section`, `style` and
 * `schema`, as a plugin for `Liquid.plugins`, whose visitors drop `{% schema %}` blocks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Liquid } from "../../index.js";

import type { WeightUnit } from "./text.js";

import { collectionLinkFilters, htmlFilters } from "./html.js";
import { moneyFilters } from "./money.js";
import { shopifyTags } from "./tags.js";
import { textFilters } from "./text.js";
import { urlFilters } from "./urls.js";

export type { WeightUnit } from "./text.js";

/** How a store formats money and where its assets, files and pages live. */
export interface ShopifyOptions {
	/** The money format, with an `{{ amount }}`-style placeholder; may hold HTML. @default "${{amount}}" */
	moneyFormat?: string;
	/** The format `money_with_currency` uses. @default "${{amount}} USD" */
	moneyWithCurrencyFormat?: string;
	/** Where `asset_url` and `asset_img_url` point. @default "/assets" */
	assetBaseUrl?: string;
	/** Where `file_url` and `file_img_url` point. @default "/files" */
	fileBaseUrl?: string;
	/** The unit `weight_with_unit` converts grams to when given none. @default "kg" */
	weightUnit?: WeightUnit;
	/** The URL of a page, for `paginate`'s links. @default (page) => `?page=${page}` */
	pageUrl?: (page: number) => string;
	/** Form actions by `form` type, on top of Shopify's own. */
	formActions?: Record<string, string>;
	/** `section.settings` by section name, for `{% section %}`. */
	sectionSettings?: Record<string, Record<string, unknown>>;
}

/** Shopify's plugin, its filters, tags and visitors always present. */
export interface ShopifyPlugin extends Liquid.Plugin {
	filters: Record<string, Liquid.Filter>;
	tags: Record<string, Liquid.TagHandler>;
	visitors: Liquid.Visitor[];
}

/**
 * Builds the plugin for one store's configuration: its filters and tags, and `withoutSchema`
 * as its visitor.
 *
 * @param options - Money formats, base URLs, page URLs, form actions and section settings
 * @example Liquid.plugins(shopify({ moneyFormat: "€{{amount_with_comma_separator}}" }))
 */
export function shopify(options: ShopifyOptions = {}): ShopifyPlugin {
	let [vendorUrl, vendorLink] = collectionLinkFilters("vendors");
	let [typeUrl, typeLink] = collectionLinkFilters("types");
	return {
		filters: {
			...moneyFilters({
				moneyFormat: options.moneyFormat ?? "${{amount}}",
				moneyWithCurrencyFormat: options.moneyWithCurrencyFormat ?? "${{amount}} USD",
			}),
			...textFilters(options.weightUnit ?? "kg"),
			...urlFilters({
				assetBaseUrl: options.assetBaseUrl ?? "/assets",
				fileBaseUrl: options.fileBaseUrl ?? "/files",
			}),
			...htmlFilters(),
			url_for_vendor: vendorUrl,
			link_to_vendor: vendorLink,
			url_for_type: typeUrl,
			link_to_type: typeLink,
		},
		tags: shopifyTags({
			pageUrl: options.pageUrl ?? ((page) => `?page=${page}`),
			formActions: options.formActions ?? {},
			sectionSettings: options.sectionSettings ?? {},
		}),
		visitors: [withoutSchema()],
	};
}

/**
 * Drops `{% schema %}` blocks from a template, so a theme stored after walking keeps no
 * JSON that only Shopify's editor reads.
 *
 * @returns A visitor to pass to `Liquid.walk`
 * @example Liquid.walk(template, withoutSchema())
 */
export function withoutSchema(): Liquid.Visitor {
	return {
		tag(node): Liquid.Tag | null {
			return node.name === "schema" ? null : node;
		},
	} satisfies Liquid.Visitor;
}

/** The plugin with Shopify's default configuration. */
const DEFAULT_PLUGIN = shopify();

/** Shopify's filters with the default configuration: US dollars, `/assets`, `/files` and kilograms. */
export const filters: Record<string, Liquid.Filter> = DEFAULT_PLUGIN.filters;

/** Shopify's tags with the default configuration: pages at `?page=N` and Shopify's form actions. */
export const tags: Record<string, Liquid.TagHandler> = DEFAULT_PLUGIN.tags;
