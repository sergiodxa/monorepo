/**
 * Covers {@link codeBlockText} through rendered CSS: the lines of a `pre > code` inside the host
 * lay out as a grid, each mark tints its line, and a gutter number appears only when asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { renderToString } from "@remix-run/component/server";
import { describe, expect, test } from "vitest";

import { codeBlockText } from "./code-block-text.js";

describe("codeBlockText", () => {
	test("lays the code's lines out as a grid and tints each mark", async () => {
		let html = await renderToString(<figure mix={codeBlockText()} />);

		expect(html).toContain("& pre > code");
		expect(html).toContain("display: grid;");
		expect(html).toContain('[data-mark="add"]');
		expect(html).toContain('[data-mark="remove"]');
		expect(html).toContain('[data-mark="highlight"]');
		expect(html).not.toContain("counter(line)");
	});

	test("numbers the lines in a gutter as wide as the widest number", async () => {
		let html = await renderToString(
			<figure mix={codeBlockText({ lineNumbers: true, digits: 3 })} />,
		);

		expect(html).toContain("content: counter(line);");
		expect(html).toContain("inline-size: 3ch;");
	});
});
