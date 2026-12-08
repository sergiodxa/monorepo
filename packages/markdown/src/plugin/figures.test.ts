import { renderToString } from "@remix-run/component/server";
/**
 * Checks the figures plugin: which paragraphs become figures, where the caption comes
 * from, the unwrap option, and that both renderers draw the figure it produces.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { toHTML } from "../html/index.js";
import { Markdown } from "../index.js";
import { toRemix } from "../remix/index.js";

import { figures } from "./figures.js";

/**
 * @param source - The markdown to read
 * @param options - The options for the visitor
 * @returns The document after the figures visitor walked it
 */
function walked(source: string, options?: Parameters<typeof figures>[0]): Markdown.Document {
	let document = unwrap(Markdown.parse(source)).document;
	return unwrap(Markdown.walk(document, figures(options)));
}

describe("figures", () => {
	test("captions a lone image with its title", () => {
		let [figure] = walked('![A cat](cat.png "Our cat")').children;

		expect(figure).toMatchObject({
			type: "element",
			name: "figure",
			attributes: {},
			children: [
				{ type: "image", src: "cat.png" },
				{
					type: "element",
					name: "figcaption",
					children: [{ type: "text", value: "Our cat" }],
				},
			],
		});
	});

	test("captions with the alternative text, inline markup kept", () => {
		let [figure] = walked("![A *sleepy* cat](cat.png)", { caption: "alt" }).children;

		expect(figure).toMatchObject({
			name: "figure",
			children: [
				{ type: "image" },
				{
					name: "figcaption",
					children: [{ value: "A " }, { type: "emphasis" }, { value: " cat" }],
				},
			],
		});
	});

	test("ignores whitespace and soft breaks around the image", () => {
		let [figure] = walked('  ![A cat](cat.png "Cat")  \n').children;

		expect(figure).toMatchObject({ name: "figure", children: [{ type: "image" }, {}] });
	});

	test("keeps a link around the image inside the figure", () => {
		let [figure] = walked('[![A cat](cat.png "Cat")](https://cats.com)').children;

		expect(figure).toMatchObject({
			name: "figure",
			children: [
				{ type: "link", href: "https://cats.com", children: [{ type: "image" }] },
				{ name: "figcaption", children: [{ value: "Cat" }] },
			],
		});
	});

	test("leaves an image beside text in its paragraph", () => {
		let document = unwrap(Markdown.parse('See ![A cat](cat.png "Cat")')).document;
		let result = unwrap(Markdown.walk(document, figures()));

		expect(result.children[0]).toBe(document.children[0]);
	});

	test("leaves two images, and a link holding text beside its image, in their paragraphs", () => {
		let types = walked("![a](a.png) ![b](b.png)\n\n[![a](a.png) more](/x)").children.map(
			(block) => block.type,
		);

		expect(types).toEqual(["paragraph", "paragraph"]);
	});

	test("lifts a captionless image into a bare figure by default", () => {
		let [figure] = walked("![A cat](cat.png)").children;

		expect(figure).toMatchObject({ name: "figure", children: [{ type: "image" }] });
		expect(figure).toHaveProperty("children.length", 1);
	});

	test("writes no figcaption for a blank title or alternative text", () => {
		let [byTitle] = walked('![A cat](cat.png "  ")').children;
		let [byAlt] = walked("![ ](cat.png)", { caption: "alt" }).children;

		expect(byTitle).toHaveProperty("children.length", 1);
		expect(byAlt).toHaveProperty("children.length", 1);
	});

	test("leaves a captionless image in its paragraph when unwrap is off", () => {
		let blocks = walked('![A cat](cat.png)\n\n![A dog](dog.png "Dog")', { unwrap: false });

		expect(blocks.children.map((block) => block.type)).toEqual(["paragraph", "element"]);
	});

	test("writes no caption when caption is false", () => {
		let [figure] = walked('![A cat](cat.png "Cat")', { caption: false }).children;

		expect(figure).toMatchObject({ name: "figure" });
		expect(figure).toHaveProperty("children.length", 1);
	});

	test("carries the paragraph's id and class, and other keys as data attributes", () => {
		let [figure] = walked('{% #hero .wide loading="lazy" %}\n![A cat](cat.png)').children;

		expect(figure).toMatchObject({
			attributes: { id: "hero", class: "wide", "data-loading": "lazy" },
		});
	});

	test("turns lone images in nested blocks into figures", () => {
		let [quote] = walked('> ![A cat](cat.png "Cat")').children;

		expect(quote).toMatchObject({ type: "blockquote", children: [{ name: "figure" }] });
	});

	test("renders as a figure in HTML", () => {
		let document = walked('[![A cat](cat.png "Cat")](/cats)\n\n![A dog](dog.png)');

		expect(toHTML(document)).toBe(
			[
				'<figure><a href="/cats"><img src="cat.png" alt="A cat" title="Cat" /></a><figcaption>Cat</figcaption></figure>',
				'<figure><img src="dog.png" alt="A dog" /></figure>',
			].join("\n"),
		);
	});

	test("renders as a figure through Remix", async () => {
		let html = await renderToString(toRemix(walked('![A cat](cat.png "Cat")'), { unstyled: true }));

		expect(html).toMatch(/<figure[^>]*><img[^>]*src="cat.png"[^>]*\/?>/);
		expect(html).toMatch(/<figcaption[^>]*>Cat<\/figcaption><\/figure>/);
	});
});
