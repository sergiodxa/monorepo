/**
 * Lays the account settings out in a real browser: a team with a long name leaves room for the
 * viewer's role in every team.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test, vi } from "vitest";

import { mountStory } from "~/app/test/mount-story";
import account from "~/resources/views/account/account-view.stories";

/** Reading the request takes a server; a story mounted on its own never asks for one. */
vi.mock("remix/middleware/async-context", () => ({ getContext: vi.fn() }));

test("shows the role of the viewer in every team", () => {
	let host = mountStory(account.usual(), 1100);
	let table = host.querySelector("#teams table");
	let card = table?.parentElement;

	expect(table?.getBoundingClientRect().width).toBeLessThanOrEqual(card?.clientWidth ?? 0);
});
