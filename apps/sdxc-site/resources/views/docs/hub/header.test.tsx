/**
 * Reads the hub's search field as the server renders it: the shortcut is written the way each
 * platform writes its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { expect, test } from "vitest";

import HubHeader from "~/resources/views/docs/hub/header";

test.each([
	{ appleKeyboard: true, keys: "⌘K" },
	{ appleKeyboard: false, keys: "Ctrl K" },
])("writes the shortcut as $keys", async ({ appleKeyboard, keys }) => {
	let html = await renderToString(
		<HubHeader description="Every guide." appleKeyboard={appleKeyboard} />,
	);

	expect(html).toContain(`${keys}</kbd>`);
});
