/**
 * Shopify's filters run through `Liquid.evaluate`: what each prints, and that the HTML
 * helpers come out as markup segments with the data they place escaped.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { toHTML } from "../../html/index.js";
import { Liquid } from "../../index.js";

import { filters, shopify } from "./index.js";

/** Evaluates a template with the default Shopify filters, or the given ones. */
function segments(
	source: string,
	variables: Record<string, unknown> = {},
	using: Record<string, Liquid.Filter> = filters,
): Liquid.Segment[] {
	return unwrap(
		Liquid.evaluate(unwrap(Liquid.parse(source)), {
			variables,
			filters: using,
			strictFilters: true,
		}),
	);
}

/** Evaluates a template and joins it into HTML. */
function render(
	source: string,
	variables: Record<string, unknown> = {},
	using: Record<string, Liquid.Filter> = filters,
): string {
	return toHTML(segments(source, variables, using));
}

describe("money", () => {
	test("formats cents with the default format", () => {
		expect(render("{{ 123456 | money }}")).toBe("$1,234.56");
		expect(render("{{ 123456 | money_with_currency }}")).toBe("$1,234.56 USD");
		expect(render("{{ 123456 | money_without_currency }}")).toBe("1,234.56");
		expect(render("{{ 1000 | money_without_trailing_zeros }}")).toBe("$10");
		expect(render("{{ 1050 | money_without_trailing_zeros }}")).toBe("$10.50");
		expect(render("{{ -250 | money }}")).toBe("$-2.50");
		expect(render("{{ '995' | money }}")).toBe("$9.95");
	});

	test("uses every placeholder style of a configured format", () => {
		let euro = shopify({
			moneyFormat: "<span>&euro;{{ amount_with_comma_separator }}</span>",
			moneyWithCurrencyFormat: "&euro;{{amount_no_decimals_with_comma_separator}} EUR",
		}).filters;
		expect(render("{{ 123456 | money }}", {}, euro)).toBe("<span>&euro;1.234,56</span>");
		expect(render("{{ 123456 | money_with_currency }}", {}, euro)).toBe("&euro;1.235 EUR");
		expect(render("{{ 123456 | money_without_currency }}", {}, euro)).toBe("1.234,56");
		let swiss = shopify({ moneyFormat: "CHF {{amount_with_apostrophe_separator}}" }).filters;
		expect(render("{{ 12345678 | money }}", {}, swiss)).toBe("CHF 123'456.78");
	});

	test("prints the formatted amount as markup, so a format's HTML stays HTML", () => {
		expect(segments("{{ 100 | money }}")).toEqual([{ type: "markup", text: "$1.00" }]);
	});
});

describe("strings", () => {
	test("handleize and handle", () => {
		expect(render("{{ '100% M & Ms!!!' | handleize }}")).toBe("100-m-ms");
		expect(render('{{ "Shopify\'s Café" | handle }}')).toBe("shopifys-cafe");
	});

	test("camelize and pluralize", () => {
		expect(render("{{ 'coming-soon_page now' | camelize }}")).toBe("ComingSoonPageNow");
		expect(render("{{ 1 | pluralize: 'item', 'items' }}")).toBe("item");
		expect(render("{{ 3 | pluralize: 'item', 'items' }}")).toBe("items");
	});

	test("hashes and HMACs", () => {
		expect(render("{{ 'abc' | md5 }}")).toBe("900150983cd24fb0d6963f7d28e17f72");
		expect(render("{{ 'abc' | sha1 }}")).toBe("a9993e364706816aba3e25717850c26c9cd0d89d");
		expect(render("{{ 'abc' | sha256 }}")).toBe(
			"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
		);
		expect(render("{{ 'The quick brown fox jumps over the lazy dog' | hmac_sha1: 'key' }}")).toBe(
			"de7c9b85b8b78aa6bc8a7a36f70a90701c9db4d9",
		);
		expect(render("{{ 'The quick brown fox jumps over the lazy dog' | hmac_sha256: 'key' }}")).toBe(
			"f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8",
		);
	});

	test("weight_with_unit converts grams", () => {
		expect(render("{{ 1500 | weight_with_unit }}")).toBe("1.5 kg");
		expect(render("{{ 1000 | weight_with_unit: 'lb' }}")).toBe("2.2 lb");
		expect(render("{{ 50 | weight_with_unit: 'nope' }}")).toBe("0.05 kg");
		expect(render("{{ 1000 | weight_with_unit }}", {}, shopify({ weightUnit: "oz" }).filters)).toBe(
			"35.27 oz",
		);
	});
});

describe("URLs", () => {
	test("url_escape and url_param_escape", () => {
		let text = "<p>Health & Love potions</p>";
		expect(render("{{ text | url_escape }}", { text })).toBe(
			"%3Cp%3EHealth%20&%20Love%20potions%3C/p%3E",
		);
		expect(render("{{ text | url_param_escape }}", { text })).toBe(
			"%3Cp%3EHealth%20%26%20Love%20potions%3C/p%3E",
		);
	});

	test("asset and file URLs under their base URLs", () => {
		expect(render("{{ 'theme.css' | asset_url }}")).toBe("/assets/theme.css");
		expect(render("{{ 'logo.png' | asset_img_url: '300x' }}")).toBe("/assets/logo_300x.png");
		expect(render("{{ 'guide.pdf' | file_url }}")).toBe("/files/guide.pdf");
		let cdn = shopify({
			assetBaseUrl: "https://cdn.example.com/t/1/",
			fileBaseUrl: "https://cdn.example.com/files",
		}).filters;
		expect(render("{{ 'theme.css' | asset_url }}", {}, cdn)).toBe(
			"https://cdn.example.com/t/1/theme.css",
		);
		expect(render("{{ 'a.jpg' | file_img_url: '100x' }}", {}, cdn)).toBe(
			"https://cdn.example.com/files/a_100x.jpg",
		);
	});

	test("img_url sizes an image and image_url adds parameters", () => {
		let product = { featured_image: { src: "https://cdn.example.com/p.jpg?v=1", alt: "Shirt" } };
		expect(
			render("{{ product | img_url: '100x100', crop: 'center', scale: 2 }}", { product }),
		).toBe("https://cdn.example.com/p_100x100_crop_center@2x.jpg?v=1");
		expect(render("{{ product | img_url: 'master' }}", { product })).toBe(
			"https://cdn.example.com/p.jpg?v=1",
		);
		expect(render("{{ 'p.jpg' | image_url: width: 400, height: 300 }}")).toBe(
			"p.jpg?width=400&height=300",
		);
		expect(render("{{ product | image_url: width: 400 }}", { product })).toBe(
			"https://cdn.example.com/p.jpg?v=1&width=400",
		);
	});

	test("vendor and type URLs and links", () => {
		expect(render("{{ 'Acme & Co' | url_for_vendor }}")).toBe(
			"/collections/vendors?q=Acme%20%26%20Co",
		);
		expect(render("{{ 'Shirts' | url_for_type }}")).toBe("/collections/types?q=Shirts");
		expect(render("{{ 'A<b>' | link_to_type }}")).toBe(
			'<a href="/collections/types?q=A%3Cb%3E" title="A&lt;b&gt;">A&lt;b&gt;</a>',
		);
		expect(segments("{{ 'Acme' | link_to_vendor }}")[0]).toMatchObject({ type: "markup" });
	});
	test("a base URL full of slashes joins in linear time", () => {
		let slashes = shopify({ assetBaseUrl: `${"/".repeat(100_000)}x` }).filters;
		let start = performance.now();
		expect(render("{{ 'a.css' | asset_url }}", {}, slashes)).toMatch(/x\/a\.css$/);
		expect(performance.now() - start).toBeLessThan(500);
	});
});

describe("HTML helpers", () => {
	test("link_to escapes its text and attributes and returns markup", () => {
		let result = segments("{{ name | link_to: url, 'Go' }}", {
			name: "<script>",
			url: '/a?b="c"',
		});
		expect(result).toEqual([
			{
				type: "markup",
				text: '<a href="/a?b=&quot;c&quot;" title="Go">&lt;script&gt;</a>',
			},
		]);
	});

	test("link_to refuses a URL that runs script", () => {
		expect(render("{{ 'x' | link_to: 'javascript:alert(1)' }}")).toBe('<a href="#" title="">x</a>');
	});

	test("link_to keeps text another filter already escaped", () => {
		expect(render("{{ 'a & b' | escape | link_to: '/' }}")).toBe(
			'<a href="/" title="">a &amp; b</a>',
		);
	});

	test("script_tag and stylesheet_tag", () => {
		expect(render("{{ 'app.js' | asset_url | script_tag }}")).toBe(
			'<script src="/assets/app.js" type="text/javascript"></script>',
		);
		expect(render("{{ 'app.css' | asset_url | stylesheet_tag }}")).toBe(
			'<link href="/assets/app.css" rel="stylesheet" type="text/css" media="all" />',
		);
		expect(render("{{ 'print.css' | stylesheet_tag: media: 'print' }}")).toBe(
			'<link href="print.css" rel="stylesheet" type="text/css" media="print" />',
		);
	});

	test("img_tag and image_tag", () => {
		expect(render("{{ 'a.png' | img_tag: 'A \"quoted\" alt', 'logo' }}")).toBe(
			'<img src="a.png" alt="A &quot;quoted&quot; alt" class="logo" />',
		);
		let image = { src: "b.png", alt: "From data" };
		expect(render("{{ image | image_tag: width: 100, loading: 'lazy' }}", { image })).toBe(
			'<img src="b.png" alt="From data" width="100" loading="lazy" />',
		);
		expect(segments("{{ 'a.png' | img_tag }}")).toEqual([
			{ type: "markup", text: '<img src="a.png" alt="" />' },
		]);
	});

	test("highlight wraps each term and escapes the rest", () => {
		expect(render("{{ text | highlight: 'blue shirt' }}", { text: "A <Blue> SHIRT" })).toBe(
			'A &lt;<strong class="highlight">Blue</strong>&gt; <strong class="highlight">SHIRT</strong>',
		);
		expect(render("{{ text | highlight: '' }}", { text: "a&b" })).toBe("a&amp;b");
	});

	test("time_tag writes a machine-readable datetime and a formatted date", () => {
		let date = new Date("2024-03-05T12:00:00Z");
		expect(render("{{ date | time_tag: '%Y' }}", { date })).toBe(
			'<time datetime="2024-03-05T12:00:00Z">2024</time>',
		);
		expect(render("{{ date | time_tag: format: '%Y', datetime: '%Y-%m' }}", { date })).toBe(
			'<time datetime="2024-03">2024</time>',
		);
		expect(render("{{ date | time_tag }}", { date })).toMatch(
			/^<time datetime="2024-03-05T12:00:00Z">\w{3}, 0[45] Mar 2024 \d{2}:\d{2}:\d{2} [+-]\d{4}<\/time>$/,
		);
		expect(render("{{ 'not a date' | time_tag }}")).toBe("not a date");
	});

	test("default_pagination writes paginate's links", () => {
		let paginate = {
			current_page: 2,
			previous: { title: "« Previous", url: "?page=1", is_link: true },
			next: { title: "Next »", url: "?page=3", is_link: true },
			parts: [
				{ title: 1, url: "?page=1", is_link: true },
				{ title: 2, is_link: false },
				{ title: "…", is_link: false },
				{ title: 9, url: "?page=9", is_link: true },
			],
		};
		expect(render("{{ paginate | default_pagination: next: 'More' }}", { paginate })).toBe(
			[
				'<span class="prev"><a href="?page=1">« Previous</a></span>',
				'<span class="page"><a href="?page=1">1</a></span>',
				'<span class="page current">2</span>',
				'<span class="deco">…</span>',
				'<span class="page"><a href="?page=9">9</a></span>',
				'<span class="next"><a href="?page=3">More</a></span>',
			].join(" "),
		);
	});
});
