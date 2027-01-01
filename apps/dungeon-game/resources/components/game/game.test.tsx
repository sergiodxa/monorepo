/**
 * The windows of the game on its page: each one stands after the one it opens over, which is how the arrows
 * and the key that goes back find the window in front.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { expect, test } from "vitest";

import { Game } from "./game";

test("the aids stand after the options, the window they open over", async () => {
	let page = await renderToString(<Game title="Dungeon" />);
	let options = page.indexOf('id="options-menu"');
	let aids = page.indexOf('id="aids-menu"');

	expect(options).toBeGreaterThan(-1);
	expect(aids).toBeGreaterThan(options);
});
