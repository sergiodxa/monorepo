/**
 * A flow monitor: passing, with the test that broke marked in its spec, one the app could not run,
 * never run, while its runs are still loading, and with the dialog that confirms deleting it open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories, StoryFrames } from "@sdxc/stories";

import { minutesAgo, STORY_INTL, STORY_LOCALE, STORY_NOW, STORY_TEAM } from "~/app/test/stories";
import { flowMonitor, flowResult } from "~/app/test/story-records";
import FlowMonitorDetailView from "~/resources/views/flow-monitors/detail";
import FlowMonitorResults from "~/resources/views/flow-monitors/results";
import routes from "~/routes/web";

const { t } = STORY_INTL;

/** What every part of the page is shown with. */
const PART = { team: STORY_TEAM, intl: STORY_INTL, locale: STORY_LOCALE, now: STORY_NOW };

/** Two runs that passed, one with its trace still stored. */
const PASSED = [
	flowResult({ id: "flow_result_8", checked_at: minutesAgo(80), trace_key: "flow_result_8.json" }),
	flowResult({ id: "flow_result_9", checked_at: minutesAgo(140), duration_ms: 1187 }),
];

/** The run in which the second test failed, on a line in the middle of the spec. */
const FAILED = flowResult({
	status: "down",
	tests_passed: 1,
	tests_failed: 1,
	failed_test: "the dashboard lists this month's invoices",
	failed_at_line: 18,
	failure_detail: "expected invoices.status 200\n  observed 503",
	duration_ms: 2311,
	trace_key: "flow_result_1.json",
});

/** The run the app could not carry out. */
const NOT_RUN = flowResult({
	status: "error",
	tests_total: 0,
	tests_passed: 0,
	requests_made: 0,
	duration_ms: null,
	error_message:
		"https://acme.example.com/session is outside this team's verified domains, so the flow did not run.",
});

/** The address of one monitor's runs. */
function runsOf(monitorId: string): string {
	return routes.app.team.flowMonitors.cards.results.href({ team: STORY_TEAM.slug, monitorId });
}

export const frames = {
	[runsOf("flow_passing")]: () => (
		<FlowMonitorResults {...PART} monitor={flowMonitor()} results={[flowResult(), ...PASSED]} />
	),
	[runsOf("flow_failing")]: () => (
		<FlowMonitorResults {...PART} monitor={flowMonitor()} results={[FAILED, ...PASSED]} />
	),
	[runsOf("flow_not_run")]: () => (
		<FlowMonitorResults {...PART} monitor={flowMonitor()} results={[NOT_RUN]} />
	),
	[runsOf("flow_new")]: () => <FlowMonitorResults {...PART} monitor={flowMonitor()} results={[]} />,
} satisfies StoryFrames;

/** What every state of the page is shown with. */
const PAGE = { ...PART, canDelete: true };

export default {
	passing: () => <FlowMonitorDetailView {...PAGE} monitor={flowMonitor({ id: "flow_passing" })} />,
	failing: () => (
		<FlowMonitorDetailView
			{...PAGE}
			monitor={flowMonitor({ id: "flow_failing", last_status: "down" })}
		/>
	),
	couldNotRun: () => (
		<FlowMonitorDetailView
			{...PAGE}
			monitor={flowMonitor({ id: "flow_not_run", last_status: "error" })}
		/>
	),
	neverRun: () => (
		<FlowMonitorDetailView
			{...PAGE}
			monitor={flowMonitor({ id: "flow_new", last_status: null, last_checked_at: null })}
		/>
	),
	deleting: () => (
		<>
			<button
				type="button"
				commandfor="delete-flow-monitor"
				command="show-modal"
				data-story-press=""
			>
				{t("page.flowMonitors.table.actions.delete")}
			</button>
			<FlowMonitorDetailView {...PAGE} monitor={flowMonitor({ id: "flow_passing" })} />
		</>
	),
} satisfies Stories;
