/**
 * A pull request's checks with one failing, with some still running, and with every one passed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { is, maxIs } from "@sdxc/u/size";

import { CheckRuns } from "./check-runs.js";

/** English strings, plural on each count and on the total. */
const CHECK_RUN_LABELS: CheckRuns.Labels = {
	counts: {
		failure: (count) => `${count} failing`,
		pending: (count) => `${count} pending`,
		success: (count) => `${count} successful`,
		skipped: (count) => `${count} skipped`,
		cancelled: (count) => `${count} cancelled`,
	},
	summary: (list, total) => `${list} ${total === 1 ? "check" : "checks"}`,
	states: {
		failure: "Failed",
		pending: "In progress",
		success: "Passed",
		skipped: "Skipped",
		cancelled: "Cancelled",
	},
	empty: "No checks",
};

/** One run of the list, as a CI provider reports it. */
interface Run {
	name: string;
	workflow: string;
	state: CheckRuns.State;
	duration?: string;
	href: string;
}

/** Reads a run's state for the list's counts and sort. */
function runState(run: Run): CheckRuns.State {
	return run.state;
}

/** Props {@link RunRow} reads. */
interface RunRowProps {
	run: Run;
}

/**
 * One run: name, workflow, duration when it has one,
 * and a Details link to its log.
 */
function RunRow(handle: Handle<RunRowProps>) {
	return () => {
		let { run } = handle.props;
		return (
			<CheckRuns.Run state={run.state}>
				<CheckRuns.Name>{run.name}</CheckRuns.Name>
				<CheckRuns.Workflow>{run.workflow}</CheckRuns.Workflow>
				{run.duration === undefined ? null : (
					<CheckRuns.Duration>{run.duration}</CheckRuns.Duration>
				)}
				<CheckRuns.Details href={run.href}>Details</CheckRuns.Details>
			</CheckRuns.Run>
		);
	};
}

/** The address of a job's log. */
function jobHref(run: number, job: number): string {
	return `/acme/delta/actions/runs/${run}/job/${job}`;
}

/** A pull request's checks after a push that broke one test job. */
const RUNS: Run[] = [
	{
		name: "lint",
		workflow: "CI / pull_request",
		state: "success",
		duration: "48s",
		href: jobHref(8812, 1),
	},
	{
		name: "test (ubuntu-latest)",
		workflow: "CI / pull_request",
		state: "failure",
		duration: "3m 41s",
		href: jobHref(8812, 2),
	},
	{
		name: "typecheck",
		workflow: "CI / pull_request",
		state: "success",
		duration: "1m 12s",
		href: jobHref(8812, 3),
	},
	{
		name: "build (node 22)",
		workflow: "CI / pull_request",
		state: "success",
		duration: "2m 05s",
		href: jobHref(8812, 4),
	},
	{
		name: "preview deploy",
		workflow: "Deploy / pull_request",
		state: "skipped",
		href: jobHref(8813, 1),
	},
];

/** The jobs of a test matrix, each one a run. */
const JOBS = [
	"lint",
	"typecheck",
	"build",
	"docs",
	...["ubuntu", "macos", "windows"].flatMap((os) =>
		["18", "20", "22", "24"].map((node) => `test (${os}-latest, node ${node})`),
	),
	...["chromium", "firefox", "webkit"].map((browser) => `e2e (${browser})`),
	"bundle size",
	"license check",
	"changeset",
	"CodeQL",
	"preview deploy",
];

/** Every job passed, with a duration that looks like the job it timed. */
const MATRIX_RUNS: Run[] = JOBS.map((name, index) => ({
	name,
	workflow: name === "CodeQL" ? "Security / pull_request" : "CI / pull_request",
	state: "success",
	duration: `${1 + (index % 4)}m ${String((index * 17) % 60).padStart(2, "0")}s`,
	href: jobHref(8831, index + 1),
}));

export default {
	oneFailing: () => (
		<div mix={[is("full"), maxIs("36rem")]}>
			<CheckRuns items={RUNS} stateOf={runState} locale="en" labels={CHECK_RUN_LABELS}>
				{(run) => (
					<CheckRuns.Run key={run.href} state={run.state}>
						<CheckRuns.Name>{run.name}</CheckRuns.Name>
						<CheckRuns.Workflow>{run.workflow}</CheckRuns.Workflow>
						{run.duration === undefined ? null : (
							<CheckRuns.Duration>{run.duration}</CheckRuns.Duration>
						)}
						<CheckRuns.Details href={run.href}>Details</CheckRuns.Details>
					</CheckRuns.Run>
				)}
			</CheckRuns>
		</div>
	),
	stillRunning: () => (
		<div mix={[is("full"), maxIs("36rem")]}>
			<CheckRuns
				locale="en"
				labels={CHECK_RUN_LABELS}
				stateOf={runState}
				items={[
					{
						name: "lint",
						workflow: "CI / push",
						state: "success",
						duration: "51s",
						href: jobHref(8820, 1),
					},
					{
						name: "test (ubuntu-latest)",
						workflow: "CI / push",
						state: "pending",
						href: jobHref(8820, 2),
					},
					{
						name: "test (windows-latest)",
						workflow: "CI / push",
						state: "pending",
						href: jobHref(8820, 3),
					},
					{
						name: "typecheck",
						workflow: "CI / push",
						state: "success",
						duration: "1m 09s",
						href: jobHref(8820, 4),
					},
				]}
			>
				{(run) => <RunRow key={run.href} run={run} />}
			</CheckRuns>
		</div>
	),
	allPassed: () => (
		<div mix={[is("full"), maxIs("36rem")]}>
			<CheckRuns items={MATRIX_RUNS} stateOf={runState} locale="en" labels={CHECK_RUN_LABELS}>
				{(run) => <RunRow key={run.href} run={run} />}
			</CheckRuns>
		</div>
	),
} satisfies Stories;
