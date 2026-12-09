/**
 * Shopify's tags run through `Liquid.evaluate`: paginate's object and sliced
 * collection, form markup, sections as partials, the wrapping blocks and `schema`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { toHTML } from "../../html/index.js";
import { Liquid } from "../../index.js";

import { filters, shopify, tags, withoutSchema } from "./index.js";

/** Parses, failing the test on a syntax error. */
function parse(source: string): Liquid.Template {
	return unwrap(Liquid.parse(source));
}

/** Evaluates a template with the Shopify plugin. */
function segments(source: string, options: Liquid.EvaluateOptions = {}): Liquid.Segment[] {
	return unwrap(Liquid.evaluate(parse(source), { filters, tags, ...options }));
}

/** Evaluates a template with the Shopify plugin and joins it into HTML. */
function render(source: string, options: Liquid.EvaluateOptions = {}): string {
	return toHTML(segments(source, options));
}

/** Ten products named p1 to p10. */
const PRODUCTS = Array.from({ length: 10 }, (_, index) => ({ title: `p${index + 1}` }));

describe("paginate", () => {
	test("slices the collection to the current page and sets paginate", () => {
		let source =
			"{% paginate collection.products by 3 %}" +
			"{% for p in collection.products %}{{ p.title }} {% endfor %}" +
			"| {{ paginate.current_page }}/{{ paginate.pages }} of {{ paginate.items }}" +
			" size {{ paginate.page_size }} offset {{ paginate.current_offset }}" +
			" prev {{ paginate.previous.url }} next {{ paginate.next.url }}" +
			"{% endpaginate %}" +
			" after {{ collection.products.size }}";
		let collection = { title: "All", products: PRODUCTS };
		expect(render(source, { variables: { collection, current_page: 2 } })).toBe(
			"p4 p5 p6 | 2/4 of 10 size 3 offset 3 prev ?page=1 next ?page=3 after 10",
		);
	});

	test("reads page 1 when current_page is unset, with no previous link", () => {
		let source =
			"{% paginate products by 4 %}{{ products | map: 'title' | join: ',' }}" +
			"{% if paginate.previous %}prev{% endif %}{% endpaginate %}";
		expect(render(source, { variables: { products: PRODUCTS } })).toBe("p1,p2,p3,p4");
	});

	test("keeps the rest of a shadowed object readable", () => {
		let source =
			"{% paginate collection.products by 5 %}{{ collection.title }}: {{ collection.products.size }}{% endpaginate %}";
		let collection = {
			get title() {
				return "Getter";
			},
			products: PRODUCTS,
		};
		expect(render(source, { variables: { collection, current_page: 2 } })).toBe("Getter: 5");
	});

	test("lists parts with a window around the current page and gaps", () => {
		let source =
			"{% paginate products by 1, window_size: 1 %}" +
			"{% for part in paginate.parts %}{% if part.is_link %}[{{ part.title }}]{% else %}{{ part.title }}{% endif %}{% endfor %}" +
			"{% endpaginate %}";
		expect(render(source, { variables: { products: PRODUCTS, current_page: 5 } })).toBe(
			"[1]…[4]5[6]…[10]",
		);
	});

	test("uses the configured page URL and works with default_pagination", () => {
		let plugin = shopify({ pageUrl: (page) => `/shop?p=${page}` });
		let source = "{% paginate products by 5 %}{{ paginate | default_pagination }}{% endpaginate %}";
		let html = toHTML(
			unwrap(
				Liquid.evaluate(parse(source), {
					...plugin,
					variables: { products: PRODUCTS, current_page: 1 },
				}),
			),
		);
		expect(html).toBe(
			'<span class="page current">1</span> <span class="page"><a href="/shop?p=2">2</a></span>' +
				' <span class="next"><a href="/shop?p=2">Next »</a></span>',
		);
	});

	test("writes a syntax error for markup without by", () => {
		expect(render("{% paginate products %}x{% endpaginate %}")).toMatch(/^Liquid syntax error/);
	});
});

describe("form", () => {
	test("writes a product form around its body as markup", () => {
		let result = segments(
			"{% form 'product', product, class: 'buy', data-x: label %}<button>{{ label }}</button>{% endform %}",
			{ variables: { product: { id: 42 }, label: '"Add"' } },
		);
		expect(toHTML(result)).toBe(
			'<form method="post" action="/cart/add" id="product_form_42" class="buy"' +
				' enctype="multipart/form-data" accept-charset="UTF-8" data-x="&quot;Add&quot;">' +
				'<input type="hidden" name="form_type" value="product" />' +
				'<input type="hidden" name="utf8" value="✓" />' +
				'<button>"Add"</button></form>',
		);
		expect(result.map((segment) => segment.type)).toEqual(["markup", "value", "markup"]);
	});

	test("posts contact forms to /contact with return_to as a hidden input", () => {
		expect(render("{% form 'contact', return_to: '/thanks' %}{% endform %}")).toBe(
			'<form method="post" action="/contact#contact_form" accept-charset="UTF-8">' +
				'<input type="hidden" name="form_type" value="contact" />' +
				'<input type="hidden" name="utf8" value="✓" />' +
				'<input type="hidden" name="return_to" value="/thanks" /></form>',
		);
	});

	test("posts comments under the article and takes configured actions", () => {
		expect(
			render("{% form 'new_comment', article %}{% endform %}", {
				variables: { article: { url: "/blogs/news/hello" } },
			}),
		).toContain('action="/blogs/news/hello/comments"');
		let plugin = shopify({ formActions: { newsletter: "/subscribe" } });
		let html = toHTML(
			unwrap(Liquid.evaluate(parse("{% form 'newsletter' %}{% endform %}"), plugin)),
		);
		expect(html).toContain('action="/subscribe"');
	});

	test("sets form inside the body", () => {
		expect(
			render(
				"{% form 'contact' %}{% if form.posted_successfully %}ok{% else %}new{% endif %}{% endform %}",
			),
		).toContain("new</form>");
	});
});

describe("sections", () => {
	test("section renders sections/<name> in Shopify's wrapper with its settings", () => {
		let plugin = shopify({ sectionSettings: { header: { heading: "Hi" } } });
		let html = toHTML(
			unwrap(
				Liquid.evaluate(parse("{% assign secret = 1 %}{% section 'header' %}"), {
					...plugin,
					partials: {
						"sections/header": parse(
							"<h1>{{ section.settings.heading }}</h1>{{ section.id }}{{ secret }}{{ shop }}",
						),
					},
					globals: { shop: "!" },
				}),
			),
		);
		expect(html).toBe(
			'<div id="shopify-section-header" class="shopify-section"><h1>Hi</h1>header!</div>',
		);
	});

	test("sections renders a group partial, and a missing one prints an error", () => {
		let partials = { "sections/footer-group": parse("<footer>{{ section }}</footer>") };
		expect(render("{% sections 'footer-group' %}", { partials })).toBe("<footer></footer>");
		expect(render("{% sections 'nope' %}")).toBe(
			"Liquid error: Could not find partial 'sections/nope'",
		);
	});
});

describe("blocks", () => {
	test("style, stylesheet and javascript wrap their body", () => {
		let variables = { color: "red" };
		expect(render("{% style %}a { color: {{ color }} }{% endstyle %}", { variables })).toBe(
			"<style data-shopify>a { color: red }</style>",
		);
		expect(render("{% stylesheet %}b {}{% endstylesheet %}")).toBe("<style>b {}</style>");
		expect(render("{% javascript %}go();{% endjavascript %}")).toBe("<script>go();</script>");
	});

	test("schema renders nothing, and withoutSchema removes it from the template", () => {
		let source = 'a{% schema %}{ "name": "Hero" }{% endschema %}b';
		expect(render(source)).toBe("ab");
		let walked = unwrap(Liquid.walk(parse(source), withoutSchema()));
		expect(walked.children.map((node) => node.type)).toEqual(["text", "text"]);
	});

	test("runs as a plugin whose visitors drop schema blocks", () => {
		let plugins = unwrap(Liquid.plugins(shopify({ moneyFormat: "€{{amount}}" })));
		let source = "{{ 150 | money }}{% schema %}{}{% endschema %}";
		let walked = unwrap(Liquid.walk(parse(source), Liquid.compose(...plugins.visitors)));
		expect(walked.children.map((node) => node.type)).toEqual(["output"]);
		expect(toHTML(unwrap(Liquid.evaluate(walked, { ...plugins })))).toBe("€1.50");
	});
});
