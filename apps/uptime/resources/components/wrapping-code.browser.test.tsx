/**
 * Lays tables of machine text out in a real browser: a value with nowhere to break wraps inside
 * its own column, so the columns after it stay in view.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";

import { expect, test, vi } from "vitest";

import { mountStory } from "~/app/test/mount-story";
import editMonitor from "~/resources/views/monitors/edit-view.stories";
import importMonitors from "~/resources/views/monitors/import-view.stories";

/** Reading the request takes a server; a story mounted on its own never asks for one. */
vi.mock("remix/middleware/async-context", () => ({ getContext: vi.fn() }));

/** The tables a person's or a server's own text lands in, with the longest one each shows. */
const TABLES: [string, () => RemixNode, number][] = [
	["content checks of an HTTP monitor", editMonitor.contentChecks, 640],
	["lines an import left out", importMonitors.report, 640],
];

test.each(TABLES)("the %s fit the table around them", (_name, story, width) => {
	let host = mountStory(story(), width);
	let table = host.querySelector("table")!;

	expect(table.scrollWidth).toBeLessThanOrEqual(table.parentElement!.clientWidth);
});
