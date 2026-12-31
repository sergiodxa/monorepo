/**
 * Lays the published status page out in a real browser at a phone's width: a service's icon and
 * badge keep their size beside a long name, and the parts of the page keep their distance from
 * each other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";

import type { StatusPageOverview } from "~/app/services/status-page-overview";

import PublicStatusPageView from "~/resources/views/status-pages/public-page";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

/** A name long enough to wrap, holding a host that has no space to wrap at. */
const LONG_NAME =
	"Payments gateway for every European region payments-gateway.eu-central-1.internal-services.example.com";

/** The moment the page is read at. */
const NOW = Date.parse("2026-12-10T15:30:00Z");

/** Answers each key with itself; the layout asked about here does not depend on the words. */
const T = ((key: string) => key) as unknown as Translate;

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** An HTTP monitor that is up and has no history yet. */
function service(name: string): StatusPageOverview["barServices"][number] {
	return { kind: "http", id: name, name, status: "operational", days: [] };
}

/** Renders the page 390 pixels wide with the services given. */
function renderPage(overview: StatusPageOverview) {
	mounted = render(
		<div style={{ inlineSize: "390px" }}>
			<PublicStatusPageView
				page={{
					slug: "acme",
					name: "Acme",
					title: "Acme status",
					description: null,
					logo_url: null,
					show_overall_status: true,
				}}
				overview={overview}
				maintenance={[]}
				urls={{ feed: "/feed.ics", webcal: "webcal://example.com/feed.ics", google: "/google" }}
				now={NOW}
				renderedAt={new Date(NOW)}
				t={T}
				locale="en"
			/>
		</div>,
	);
	return mounted;
}

/** The empty space between the bottom of one box and the top of the next. */
function gapBetween(above: Element, below: Element): number {
	return below.getBoundingClientRect().top - above.getBoundingClientRect().bottom;
}

describe("public status page", () => {
	test("keeps the status icon and badge whole beside a long name", () => {
		let view = renderPage({
			overallStatus: "operational",
			barServices: [service(LONG_NAME)],
			cronServices: [],
		});

		let name = [...view.$$("strong")].find((element) => element.textContent === LONG_NAME)!;
		let row = name.parentElement!;

		expect(row.querySelector("svg")!.getBoundingClientRect().width).toBe(16);
		expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth);
	});

	test("sets the scheduled jobs apart under a heading like the other sections'", () => {
		let view = renderPage({
			overallStatus: "operational",
			barServices: [service("API")],
			cronServices: [
				{
					kind: "cron",
					id: "backup",
					name: "Nightly backup",
					cronExpression: "0 3 * * *",
					lastPingAt: null,
					status: "operational",
				},
			],
		});

		let [maintenance, jobs] = [...view.$$("h2")];

		expect(getComputedStyle(jobs!).fontSize).toBe(getComputedStyle(maintenance!).fontSize);
		expect(gapBetween(jobs!, jobs!.nextElementSibling!)).toBeGreaterThanOrEqual(8);
	});

	test("leaves room between the empty message and the last update", () => {
		let view = renderPage({ overallStatus: "operational", barServices: [], cronServices: [] });
		let footer = [...view.$$("p")].at(-1)!;

		expect(gapBetween(footer.previousElementSibling!, footer)).toBeGreaterThanOrEqual(12);
	});
});
