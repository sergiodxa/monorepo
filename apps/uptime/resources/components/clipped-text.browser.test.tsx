/**
 * Lays the monitor lists out in a real browser at the width a laptop leaves them: the longest
 * name and address never push a row's status out of the table, and the filters keep their distance.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";

import { describe, expect, test, vi } from "vitest";

import { mountStory } from "~/app/test/mount-story";
import cronJobs from "~/resources/views/cron-jobs/list.stories";
import dnsMonitors from "~/resources/views/dns-monitors/list.stories";
import httpMonitors from "~/resources/views/monitors/list.stories";
import tcpMonitors from "~/resources/views/tcp-monitors/list.stories";

/** Reading the request takes a server; a story mounted on its own never asks for one. */
vi.mock("remix/middleware/async-context", () => ({ getContext: vi.fn() }));

/** What the shell leaves a page on a 1280 px window with the sidebar open. */
const LAPTOP_CONTENT_WIDTH = 976;

/** Every list with one long name and one long address among its rows. */
const LISTS: [string, () => RemixNode][] = [
	["HTTP", httpMonitors.everyStatus],
	["DNS", dnsMonitors.everyStatus],
	["TCP", tcpMonitors.everyStatus],
	["cron job", cronJobs.everyStatus],
];

describe("the monitor lists", () => {
	test.each(LISTS)("keep the status of every %s row in view", (_kind, story) => {
		let host = mountStory(story(), LAPTOP_CONTENT_WIDTH);
		let edge = host.getBoundingClientRect().right;
		let statuses = [...host.querySelectorAll("tbody tr td:nth-child(3)")];

		expect(statuses.length).toBeGreaterThan(1);
		for (let status of statuses) {
			expect(status.getBoundingClientRect().right).toBeLessThanOrEqual(edge);
		}
	});

	test.each(LISTS)("keep the %s filters apart from the table", (_kind, story) => {
		let host = mountStory(story(), LAPTOP_CONTENT_WIDTH);
		let search = host.querySelector("input[type=search]");
		let table = host.querySelector("table");
		let gap = table!.getBoundingClientRect().top - search!.getBoundingClientRect().bottom;

		expect(gap).toBeGreaterThanOrEqual(8);
	});
});
