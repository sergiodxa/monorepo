/**
 * The box a pull request ends with: ready with its checks and the menu of merge methods, waiting on
 * a review, in conflict, and merged with the branch left to delete.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { is, maxIs } from "@sdxc/u/size";

import { Button } from "../components/button.js";

import { CheckRuns } from "./check-runs.js";
import { MergeBox } from "./merge-box.js";

/** Every string the merge control shows. */
const LABELS: MergeBox.Labels = {
	methods: { merge: "Merge pull request", squash: "Squash and merge", rebase: "Rebase and merge" },
	methodDetails: {
		merge: "All commits from this branch will be added to the base branch",
		squash: "The 6 commits from this branch will be combined into one",
		rebase: "The 6 commits from this branch will be rebased onto the base branch",
	},
	chooseMethod: "Choose a merge method",
	status: {
		blocked: "Merging is blocked until a reviewer approves",
		conflicts: "Resolve the conflicts before merging",
	},
};

/** Every string the list of checks shows. */
const CHECK_LABELS: CheckRuns.Labels = {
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

/** The checks that passed on the branch's last push. */
const RUNS: { id: number; name: string; duration: string; state: CheckRuns.State }[] = [
	{ id: 1, name: "lint", duration: "48s", state: "success" },
	{ id: 2, name: "test", duration: "3m 02s", state: "success" },
	{ id: 3, name: "typecheck", duration: "1m 10s", state: "success" },
	{ id: 4, name: "build", duration: "2m 11s", state: "success" },
];

/** The list of checks inside the row that sums them up. */
function Checks(_handle: Handle) {
	return () => (
		<CheckRuns items={RUNS} stateOf={(run) => run.state} locale="en" labels={CHECK_LABELS}>
			{(run) => (
				<CheckRuns.Run key={run.id} state={run.state}>
					<CheckRuns.Name>{run.name}</CheckRuns.Name>
					<CheckRuns.Workflow>CI</CheckRuns.Workflow>
					<CheckRuns.Duration>{run.duration}</CheckRuns.Duration>
					<CheckRuns.Details href={`/acme/delta/actions/runs/8840/job/${run.id}`}>
						Details
					</CheckRuns.Details>
				</CheckRuns.Run>
			)}
		</CheckRuns>
	);
}

export default {
	ready: () => (
		<MergeBox id="merge-ready" state="ready" mix={[is("full"), maxIs("40rem")]}>
			<MergeBox.Row tone="success">
				<MergeBox.RowTitle>1 approving review</MergeBox.RowTitle>
				<MergeBox.RowDetail>ana approved these changes</MergeBox.RowDetail>
			</MergeBox.Row>
			<MergeBox.Row tone="success">
				<MergeBox.RowTitle>All checks have passed</MergeBox.RowTitle>
				<MergeBox.RowBody>
					<Checks />
				</MergeBox.RowBody>
			</MergeBox.Row>
			<MergeBox.Row tone="success">
				<MergeBox.RowTitle>No conflicts with the base branch</MergeBox.RowTitle>
			</MergeBox.Row>
			<MergeBox.Control action="?" labels={LABELS} />
		</MergeBox>
	),
	blockedOnAReview: () => (
		<MergeBox id="merge-blocked" state="blocked" mix={[is("full"), maxIs("40rem")]}>
			<MergeBox.Row tone="warning">
				<MergeBox.RowTitle>Review required</MergeBox.RowTitle>
				<MergeBox.RowDetail>
					At least 1 approving review is required by reviewers with write access
				</MergeBox.RowDetail>
			</MergeBox.Row>
			<MergeBox.Row tone="warning">
				<MergeBox.RowTitle>Some checks haven't completed yet</MergeBox.RowTitle>
				<MergeBox.RowDetail>1 pending and 3 successful checks</MergeBox.RowDetail>
			</MergeBox.Row>
			<MergeBox.Row tone="success">
				<MergeBox.RowTitle>No conflicts with the base branch</MergeBox.RowTitle>
			</MergeBox.Row>
			<MergeBox.Control action="?" labels={LABELS} />
		</MergeBox>
	),
	conflicts: () => (
		<MergeBox id="merge-conflicts" state="conflicts" mix={[is("full"), maxIs("40rem")]}>
			<MergeBox.Row tone="success">
				<MergeBox.RowTitle>2 approving reviews</MergeBox.RowTitle>
			</MergeBox.Row>
			<MergeBox.Row tone="danger">
				<MergeBox.RowTitle>1 failing check</MergeBox.RowTitle>
				<MergeBox.RowDetail>test (ubuntu-latest) failed after 3m 41s</MergeBox.RowDetail>
			</MergeBox.Row>
			<MergeBox.Row tone="danger">
				<MergeBox.RowTitle>This branch has conflicts that must be resolved</MergeBox.RowTitle>
				<MergeBox.RowDetail>
					Conflicting files: src/parser.ts, src/lexer/tokens.ts
				</MergeBox.RowDetail>
			</MergeBox.Row>
			<MergeBox.Control action="?" labels={LABELS} />
		</MergeBox>
	),
	merged: () => (
		<MergeBox id="merge-merged" state="merged" mix={[is("full"), maxIs("40rem")]}>
			<MergeBox.Outcome>
				<MergeBox.OutcomeMessage>Pull request merged into main</MergeBox.OutcomeMessage>
				<MergeBox.FollowUp>
					<form method="post" action="?">
						<Button type="submit" variant="outline" size="sm">
							Delete branch
						</Button>
					</form>
				</MergeBox.FollowUp>
			</MergeBox.Outcome>
		</MergeBox>
	),
} satisfies Stories;
