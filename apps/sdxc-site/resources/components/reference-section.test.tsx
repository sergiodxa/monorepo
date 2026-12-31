/**
 * A band's introduction sets the names it quotes as code.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { expect, test } from "vitest";

import ReferenceSection from "~/resources/components/reference-section";

test("a name between backticks in the lead is set as code", async () => {
	let html = await renderToString(
		<ReferenceSection id="dark" title="Dark" lead="Add `.dark` to force it.">
			<p>Tokens</p>
		</ReferenceSection>,
	);
	expect(html).toMatch(/<code[^>]*>\.dark<\/code>/);
	expect(html).not.toContain("`");
});
