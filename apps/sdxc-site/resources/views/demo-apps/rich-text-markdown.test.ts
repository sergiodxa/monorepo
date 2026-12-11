/**
 * The server's reading of a rich-text field's posted tree: a mention pill is stored as the
 * plain `@handle` the message renderers link, and every other tag is written as it came.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { postedMarkdown } from "~/resources/views/demo-apps/rich-text-markdown";

/** @returns A form posting `children` as one paragraph under `body` */
function posting(children: unknown[]): FormData {
	let form = new FormData();
	form.set(
		"body",
		JSON.stringify({
			type: "document",
			children: [{ type: "paragraph", attributes: {}, children }],
		}),
	);
	return form;
}

test("stores a mention pill as its plain @handle", () => {
	let form = posting([
		{ type: "text", value: "cc " },
		{ type: "tag", name: "mention", attributes: { handle: "mira", name: "Mira" }, children: [] },
		{ type: "text", value: " thanks" },
	]);
	expect(postedMarkdown(form, "body")).toBe("cc @mira thanks\n");
});

test("writes any other tag as it came", () => {
	let form = posting([{ type: "tag", name: "emoji", attributes: { name: "blob" }, children: [] }]);
	expect(postedMarkdown(form, "body")).toBe('<emoji name="blob" />\n');
});
