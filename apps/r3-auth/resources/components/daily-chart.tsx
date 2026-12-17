/**
 * A month of daily totals as bars, under the total they add up to. A day nothing was counted on
 * yet is hatched, so it never reads as a day on which nothing happened.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { flex, flexCol, gap, hstack, justify } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { tabularNums, text, weight } from "@sdxc/u/typography";
import { Heading, Text } from "@sdxc/ui";
import { Chart, SettingsSection } from "@sdxc/ui/app";

/** The chart's own coordinates, which scale with the card. */
const WIDTH = 480;
const HEIGHT = 120;

/** The least a full-height bar stands for, so one or two of something look like one or two. */
const SMALLEST_TOP = 4;

/** One bar. */
export interface DailyChartDay {
	day: string;
	/** `null` draws the day as not counted yet. */
	total: number | null;
	/** The day and its total in words, read on hover and by a screen reader. */
	label: string;
}

/** What the card shows, already in the reader's words. */
export interface DailyChartProps {
	/** Unique on the page. */
	id: string;
	title: string;
	/** The sum of every counted day, formatted, or a dash while there is none. */
	total: string;
	/** What the total is of and over how long. */
	description: string;
	days: DailyChartDay[];
	/** The first and last day, under the ends of the axis. */
	from: string;
	to: string;
	/** The busiest day's total in words, which gives the bars their scale. */
	peak: string;
}

/** Renders the card with its heading, total and bars. */
export default function DailyChart(handle: Handle<DailyChartProps>) {
	return () => {
		let { id, title, total, description, days, from, to, peak } = handle.props;
		let top = Math.max(SMALLEST_TOP, ...days.map((day) => day.total ?? 0));

		return (
			<SettingsSection save="none" aria-labelledby={id}>
				<SettingsSection.Card>
					<div mix={[flex(), flexCol(), gap(4), p(5)]}>
						<div mix={[flex(), flexCol(), gap(1)]}>
							<Heading level={2} id={id} mix={[m(0), text("sm"), weight("medium")]}>
								{title}
							</Heading>
							<Text
								mix={[m(0), text("2xl"), weight("semibold"), tabularNums(), fg("neutral.emphasis")]}
							>
								{total}
							</Text>
							<Text mix={[m(0), text("sm"), fg("neutral.muted"), raw({ textWrap: "wrap" })]}>
								{description}
							</Text>
						</div>
						<div>
							<Chart.Bar
								width={WIDTH}
								height={HEIGHT}
								domain={[0, top]}
								tickCount={2}
								aria-labelledby={id}
								role="group"
								series={["total"]}
								data={days.map(({ day, total: value, label }) => ({
									category: day,
									values: { total: { value, label } },
								}))}
							/>
							<div
								mix={[
									hstack({ gap: 2 }),
									justify("between"),
									text("xs"),
									fg("neutral.muted"),
									raw({ marginBlockStart: "0.5rem" }),
								]}
							>
								<span>{from}</span>
								<span>{peak}</span>
								<span>{to}</span>
							</div>
						</div>
					</div>
				</SettingsSection.Card>
			</SettingsSection>
		);
	};
}
