/**
 * A month of daily totals: a usual one, a quiet one whose few bars stay short, one counting began
 * partway through, and one with nothing counted yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { DailyChartProps } from "~/resources/components/daily-chart";

import { STORY_CONTEXT, STORY_NOW } from "~/app/test/stories";
import DailyChart from "~/resources/components/daily-chart";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

/** Days in the chart. */
const DAYS = 30;

/** Names a day as the axis does. */
const DAY_NAME = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });

/** A usual month: busier on weekdays and growing a little. */
const USUAL = Array.from({ length: DAYS }, (_, index) =>
	index % 7 > 4 ? 14 + index : 46 + index * 2 + ((index * 13) % 17),
);

/** The sign-ins chart for these totals, one for each day up to the stories' own. */
function signIns(totals: (number | null)[]): DailyChartProps {
	let counted = totals.filter((total) => total !== null);
	let days = totals.map((total, index) => {
		let date = new Date(STORY_NOW);
		date.setUTCDate(date.getUTCDate() - (totals.length - 1 - index));
		return { date, name: DAY_NAME.format(date), total };
	});
	let since = days.find((day) => day.total !== null);
	let sum = counted.reduce((all, total) => all + total, 0);

	return {
		id: "dashboard-signIns",
		title: t("admin.dashboard.charts.signIns.title"),
		total: counted.length === 0 ? "—" : sum.toLocaleString("en"),
		description:
			since && since !== days[0]
				? t("admin.dashboard.charts.signIns.since", { day: since.name })
				: t("admin.dashboard.charts.signIns.description", { days: DAYS }),
		days: days.map(({ date, name, total }) => ({
			day: date.toISOString().slice(0, 10),
			total,
			label:
				total === null
					? t("admin.dashboard.charts.unknown", { day: name })
					: t("admin.dashboard.charts.day", { day: name, total: String(total) }),
		})),
		from: days[0]!.name,
		to: t("admin.dashboard.charts.today"),
		peak: t("admin.dashboard.charts.peak", { total: String(Math.max(0, ...counted)) }),
	};
}

export default {
	usual: () => <DailyChart {...signIns(USUAL)} />,
	quiet: () => <DailyChart {...signIns(USUAL.map((_, index) => (index % 9 === 4 ? 1 : 0)))} />,
	countedPartway: () => (
		<DailyChart {...signIns(USUAL.map((total, index) => (index < 18 ? null : total)))} />
	),
	notCounted: () => <DailyChart {...signIns(USUAL.map(() => null))} />,
} satisfies Stories;
