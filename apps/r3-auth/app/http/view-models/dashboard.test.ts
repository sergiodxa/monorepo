/**
 * Holds a chart's two figures to one story: the total and the busiest day are both unknown before
 * anything is counted, and both zero for a counted month in which nothing happened.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { toDailyChart } from "~/app/http/view-models/dashboard";
import { translate } from "~/app/initializers/i18n";

/** The slice of a request the chart is worded with. */
const CONTEXT = { intl: translate().intl, locale: "en" };

/** Three days with these totals, worded as the sign-ins chart. */
function chart(totals: (number | null)[]) {
	return toDailyChart(
		CONTEXT,
		"signIns",
		totals.map((total, index) => ({ day: `2026-12-0${index + 1}`, total })),
	);
}

describe("toDailyChart", () => {
	test("reads as unknown throughout while no day is counted", () => {
		expect(chart([null, null, null])).toMatchObject({ total: "—", peak: "Busiest day: —" });
	});

	test("reads as zero throughout when nothing happened on the counted days", () => {
		expect(chart([null, 0, 0])).toMatchObject({ total: "0", peak: "Busiest day: 0" });
	});

	test("adds up the counted days and names the busiest", () => {
		expect(chart([null, 1200, 34])).toMatchObject({
			total: "1,234",
			peak: "Busiest day: 1,200",
		});
	});
});
