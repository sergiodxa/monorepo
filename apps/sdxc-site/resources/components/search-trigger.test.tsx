/**
 * Reads the search button as the server renders it: the shortcut is written the way each platform
 * writes its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { expect, test } from "vitest";

import { SearchTrigger } from "~/resources/components/search-trigger";

test.each([
	{ appleKeyboard: true, keys: "⌘K" },
	{ appleKeyboard: false, keys: "Ctrl K" },
])("writes the shortcut as $keys", async ({ appleKeyboard, keys }) => {
	let html = await renderToString(<SearchTrigger appleKeyboard={appleKeyboard} />);

	expect(html).toContain(`${keys}</kbd>`);
});
