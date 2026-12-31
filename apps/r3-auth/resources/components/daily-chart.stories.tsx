/**
 * A month of daily totals: a usual one, a quiet one whose few bars stay short, one counting began
 * partway through, one in which nobody signed in, and one with nothing counted yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { DailyChartProps } from "~/resources/components/daily-chart";

import { toDailyChart } from "~/app/http/view-models/dashboard";
import { DASHBOARD_DAYS } from "~/app/services/dashboard";
import { STORY_CONTEXT, STORY_NOW } from "~/app/test/stories";
import DailyChart from "~/resources/components/daily-chart";

/** A usual month: busier on weekdays and growing a little. */
const USUAL = Array.from({ length: DASHBOARD_DAYS }, (_, index) =>
	index % 7 > 4 ? 14 + index : 46 + index * 2 + ((index * 13) % 17),
);

/** The sign-ins chart for these totals, one for each day up to the stories' own. */
function signIns(totals: (number | null)[]): DailyChartProps {
	return toDailyChart(
		STORY_CONTEXT,
		"signIns",
		totals.map((total, index) => {
			let date = new Date(STORY_NOW);
			date.setUTCDate(date.getUTCDate() - (totals.length - 1 - index));
			return { day: date.toISOString().slice(0, 10), total };
		}),
	);
}

export default {
	usual: () => <DailyChart {...signIns(USUAL)} />,
	quiet: () => <DailyChart {...signIns(USUAL.map((_, index) => (index % 9 === 4 ? 1 : 0)))} />,
	countedPartway: () => (
		<DailyChart {...signIns(USUAL.map((total, index) => (index < 18 ? null : total)))} />
	),
	nothingHappened: () => <DailyChart {...signIns(USUAL.map(() => 0))} />,
	notCounted: () => <DailyChart {...signIns(USUAL.map(() => null))} />,
} satisfies Stories;
