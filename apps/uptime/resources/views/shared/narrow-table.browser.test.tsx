/**
 * Lays every signed-in list out in a real browser at the width a phone leaves it: what a person
 * opens the list for sits beside the name, whole and clear of the row's actions button.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";

import { describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";

import { mountStory } from "~/app/test/mount-story";
import { LONG_NAME } from "~/app/test/story-records";
import alertHistory from "~/resources/views/alerts/history.stories";
import alerts from "~/resources/views/alerts/list.stories";
import apiKeys from "~/resources/views/api-keys/list.stories";
import cronJobs from "~/resources/views/cron-jobs/list.stories";
import dashboard from "~/resources/views/dashboard/panel.stories";
import dnsMonitors from "~/resources/views/dns-monitors/list.stories";
import flowMonitors from "~/resources/views/flow-monitors/list.stories";
import maintenanceWindows from "~/resources/views/maintenance-windows/list.stories";
import httpMonitors from "~/resources/views/monitors/list.stories";
import settings from "~/resources/views/settings/settings-view.stories";
import statusPages from "~/resources/views/status-pages/list.stories";
import tcpMonitors from "~/resources/views/tcp-monitors/list.stories";

/** Reading the request takes a server; a story mounted on its own never asks for one. */
vi.mock("remix/middleware/async-context", () => ({ getContext: vi.fn() }));

/** What a 390 px phone leaves the page between its margins. */
const PHONE_CONTENT_WIDTH = 342;

/** Each list, and the header of the column it is opened for. */
const LISTS: [string, () => RemixNode, RegExp][] = [
	["HTTP monitors", httpMonitors.everyStatus, /^Status$/],
	["DNS monitors", dnsMonitors.everyStatus, /^Status$/],
	["TCP monitors", tcpMonitors.everyStatus, /^Status$/],
	["flow monitors", flowMonitors.everyStatus, /^Status$/],
	["cron jobs", cronJobs.everyStatus, /^Status$/],
	["alerts", alerts.everyChannel, /^(Strategy|Type|Channel)$/],
	["maintenance windows", maintenanceWindows.everyGroup, /^(Starts|Ends)$/],
	["status pages", statusPages.usual, /^Visibility$/],
	["dashboard's HTTP monitors", dashboard.http, /^Status$/],
	["dashboard's DNS monitors", dashboard.dns, /^Status$/],
	["dashboard's TCP monitors", dashboard.tcp, /^Status$/],
	["dashboard's cron jobs", dashboard.cronJobs, /^Status$/],
];

describe("on a phone", () => {
	test.each(LISTS)("the list of %s fits with its main column", async (_name, story, main) => {
		await page.viewport(390, 800);
		let host = mountStory(story(), PHONE_CONTENT_WIDTH);
		let edge = host.getBoundingClientRect().right;
		let tables = [...host.querySelectorAll("table")];

		expect(tables.length).toBeGreaterThan(0);
		for (let table of tables) {
			let headers = [...table.querySelectorAll("thead th")];
			let column = headers.findIndex(
				(header) => header.checkVisibility() && main.test(header.textContent.trim()),
			);
			expect(column, headers.map((header) => header.textContent).join()).toBeGreaterThan(0);

			for (let row of table.querySelectorAll("tbody tr")) {
				let cell = row.children[column]!.getBoundingClientRect();
				let actions = row.querySelector('[data-slot="row-actions"]');
				expect(cell.width).toBeGreaterThan(0);
				expect(cell.right).toBeLessThanOrEqual(actions?.getBoundingClientRect().left ?? edge);
				expect(row.getBoundingClientRect().right).toBeLessThanOrEqual(edge);
			}
		}
	});

	test.each(LISTS)("the list of %s gives a long name most of the row", async (_name, story) => {
		await page.viewport(390, 800);
		let host = mountStory(story(), PHONE_CONTENT_WIDTH);
		let name = host.querySelector(`tbody td:first-child [title="${LONG_NAME}"]`)!;
		let line = Number.parseFloat(getComputedStyle(name).lineHeight);
		let { width, height } = name.getBoundingClientRect();

		expect(name.closest("td")!.getBoundingClientRect().width).toBeGreaterThan(
			PHONE_CONTENT_WIDTH / 2,
		);
		expect(width).toBeGreaterThan(PHONE_CONTENT_WIDTH * 0.4);
		expect(height).toBeGreaterThan(line * 1.5);
		expect(height).toBeLessThan(line * 2.5);
	});

	test("why an alert's destination is broken reads as wide as its name", async () => {
		await page.viewport(390, 800);
		let host = mountStory(alerts.everyChannel(), PHONE_CONTENT_WIDTH);
		let reason = host.querySelector("tbody td:first-child p")!;

		expect(reason.closest("td")!.getBoundingClientRect().width).toBeGreaterThan(
			PHONE_CONTENT_WIDTH / 2,
		);
		expect(reason.getBoundingClientRect().width).toBeGreaterThan(PHONE_CONTENT_WIDTH * 0.4);
	});

	test("the log of alerts shows when each one was sent and what happened", async () => {
		await page.viewport(390, 800);
		let host = mountStory(alertHistory.everyStatus(), PHONE_CONTENT_WIDTH);

		for (let event of host.querySelectorAll("tbody tr td:nth-child(2)")) {
			expect(event.getBoundingClientRect().right).toBeLessThanOrEqual(
				host.getBoundingClientRect().right,
			);
		}
	});

	/** Lists whose records have no page of their own keep every column, the main one first. */
	test.each([
		["members, invites and domains", settings.owner],
		["API keys", apiKeys.usual],
	] as [string, () => RemixNode][])(
		"the list of %s starts with its main column",
		async (_name, story) => {
			await page.viewport(390, 800);
			let host = mountStory(story(), PHONE_CONTENT_WIDTH);
			let rows = [...host.querySelectorAll("tbody tr")];

			expect(rows.length).toBeGreaterThan(0);
			for (let row of rows) {
				let actions = row.querySelector('[data-slot="row-actions"]')!;
				expect(row.children[1]!.getBoundingClientRect().right).toBeLessThanOrEqual(
					actions.getBoundingClientRect().left,
				);
			}
		},
	);

	test("every column stays on a wider table", async () => {
		await page.viewport(1280, 800);
		let host = mountStory(httpMonitors.everyStatus(), 976);
		let headers = [...host.querySelectorAll("thead th")];

		expect(headers.every((header) => header.checkVisibility())).toBe(true);
	});
});
