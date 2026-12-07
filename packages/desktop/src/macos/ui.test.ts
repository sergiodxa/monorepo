/**
 * Tests for the view tree builders: each answers the plain node the host draws, and the
 * types keep image keys and node kinds checked where a tree is used.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, expectTypeOf, test } from "vitest";

import type { DisplayNode } from "./ui.js";

import * as ui from "./ui.js";

describe("ui", () => {
	test("date answers milliseconds since the epoch", () => {
		expect(ui.date(new Date(1000), { style: "timer" })).toEqual({
			type: "date",
			date: 1000,
			style: "timer",
		});
	});

	test("every builder answers a plain node", () => {
		expect(ui.zstack([ui.divider()], { align: "top-leading", padding: 4 })).toEqual({
			type: "zstack",
			align: "top-leading",
			padding: 4,
			children: [{ type: "divider" }],
		});
		expect(ui.image({ symbol: "flame.fill" }, { size: 20, href: "/streak" })).toEqual({
			type: "image",
			symbol: "flame.fill",
			size: 20,
			href: "/streak",
		});
	});

	test("a stack keeps the image keys of its children in its type", () => {
		let tree = ui.vstack([ui.image({ image: "logo" }), ui.text("Notes")]);

		expectTypeOf(tree).toExtend<DisplayNode<"logo">>();
		expectTypeOf(tree).not.toExtend<DisplayNode<"banner">>();
	});
});
