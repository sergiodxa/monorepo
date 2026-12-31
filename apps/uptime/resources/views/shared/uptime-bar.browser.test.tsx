/**
 * Lays the uptime bar out in a real browser: every day of the window stays visible inside the
 * column the bar is given, down to the narrowest one a phone leaves it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";

import UptimeBar from "~/resources/views/shared/uptime-bar";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

/** The caption and legend every bar carries. */
const LABELS = {
	daysAgo: "90 days ago",
	today: "Today",
	legend: { full: "100%", partial: "Partial", down: "Down", noData: "No data" },
};

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

describe("uptime bar", () => {
	test.each([280, 316, 600])("fits every day in a column %i pixels wide", (width) => {
		mounted = render(
			<div style={{ inlineSize: `${width}px` }}>
				<UptimeBar
					days={[]}
					labels={LABELS}
					formatUptime={(percentage) => `${percentage}% uptime`}
					now={Date.parse("2026-12-10T15:30:00Z")}
				/>
			</div>,
		);

		let column = mounted.$("div")!;
		let bars = [...mounted.$$("[title]")].map((bar) => bar.getBoundingClientRect());

		expect(bars).toHaveLength(90);
		expect(column.scrollWidth).toBeLessThanOrEqual(width);
		expect(Math.min(...bars.map((bar) => bar.width))).toBeGreaterThan(1.5);
	});
});
