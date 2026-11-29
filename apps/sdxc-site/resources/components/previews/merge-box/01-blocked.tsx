/**
 * Live example for `MergeBox` waiting on a review: the review row reads as a warning, a check
 * is still running, and both halves of the merge button stay on screen, disabled, with the
 * sentence that says why.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { is, maxIs } from "@sdxc/u/size";
import { MergeBox } from "@sdxc/ui/app/merge-box";

import { MERGE_ACTION, MERGE_LABELS } from "~/resources/components/previews/merge-box";

/** The source the page shows, matching the markup below apart from the preview's width. */
const CODE = `<MergeBox state="blocked">
	<MergeBox.Row tone="warning">
		<MergeBox.RowTitle>Review required</MergeBox.RowTitle>
		<MergeBox.RowDetail>At least 1 approving review is required by reviewers with write access</MergeBox.RowDetail>
	</MergeBox.Row>
	<MergeBox.Row tone="warning">
		<MergeBox.RowTitle>Some checks haven't completed yet</MergeBox.RowTitle>
		<MergeBox.RowDetail>1 pending and 3 successful checks</MergeBox.RowDetail>
	</MergeBox.Row>
	<MergeBox.Row tone="success">
		<MergeBox.RowTitle>No conflicts with the base branch</MergeBox.RowTitle>
	</MergeBox.Row>
	<MergeBox.Control action="/acme/delta/pull/418/merge" labels={labels} />
</MergeBox>`;

/** What the preview registry reads: the title, the source to show, and the box to draw. */
export default {
	title: "Blocked on a review",
	code: CODE,
	render: () => (
		<div mix={[is("full"), maxIs("40rem")]}>
			<MergeBox id="preview-merge-box-blocked" state="blocked">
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
				<MergeBox.Control action={MERGE_ACTION} labels={MERGE_LABELS} />
			</MergeBox>
		</div>
	),
};
