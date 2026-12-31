/**
 * A runs list's refresh control: every 30 seconds and off, each behind a menu
 * of intervals, and the same intervals laid out in a row.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { AutoRefresh } from "./auto-refresh.js";

/** The intervals the menu offers. */
const INTERVALS = [
	{ value: 0, label: "Off" },
	{ value: 10, label: "10s" },
	{ value: 30, label: "30s" },
	{ value: 60, label: "1m" },
	{ value: 300, label: "5m" },
];

/** Props accepted by {@link RunsRefresh}. */
interface RunsRefreshProps {
	id: string;
	seconds: number;
	label: string;
}

/** The control of a list last fetched at 10:42, naming a frame of its own so the story stays put. */
function RunsRefresh(handle: Handle<RunsRefreshProps>) {
	return () => (
		<AutoRefresh
			id={handle.props.id}
			url={`/runs?refresh=${handle.props.seconds}`}
			value={handle.props.seconds}
			frame="run-list"
			refreshedAt={new Date("2026-11-01T10:42:07Z")}
			locale="en-US"
			timeZone="UTC"
		>
			<AutoRefresh.Trigger>
				Auto-refresh<AutoRefresh.Value>{handle.props.label}</AutoRefresh.Value>
			</AutoRefresh.Trigger>
			<AutoRefresh.Menu aria-label="Auto-refresh">
				{INTERVALS.map((interval) => (
					<AutoRefresh.Option key={interval.value} value={interval.value}>
						{interval.label}
					</AutoRefresh.Option>
				))}
			</AutoRefresh.Menu>
			<AutoRefresh.Status label="Updated {time}" />
		</AutoRefresh>
	);
}

export default {
	everyThirtySeconds: () => <RunsRefresh id="runs-refresh" seconds={30} label="30s" />,
	off: () => <RunsRefresh id="runs-refresh-off" seconds={0} label="Off" />,
	choicesInARow: () => (
		<AutoRefresh
			id="runs-refresh-row"
			url="/runs?refresh=60"
			value={60}
			frame="run-list"
			refreshedAt={new Date("2026-11-01T10:42:07Z")}
			locale="en-US"
			timeZone="UTC"
		>
			<AutoRefresh.Choices>
				<AutoRefresh.Label>Auto-refresh</AutoRefresh.Label>
				{INTERVALS.map((interval) => (
					<AutoRefresh.Option key={interval.value} value={interval.value}>
						{interval.label}
					</AutoRefresh.Option>
				))}
			</AutoRefresh.Choices>
		</AutoRefresh>
	),
} satisfies Stories;
