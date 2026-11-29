/**
 * Live example for `MergeBox` with a conflicting branch: the conflict row names the files in
 * the way and the disabled button says the conflicts come first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { is, maxIs } from "@sdxc/u/size";
import { MergeBox } from "@sdxc/ui/app/merge-box";

import { MERGE_ACTION, MERGE_LABELS } from "~/resources/components/previews/merge-box";

/** The source the page shows, matching the markup below apart from the preview's width. */
const CODE = `<MergeBox state="conflicts">
	<MergeBox.Row tone="success">
		<MergeBox.RowTitle>2 approving reviews</MergeBox.RowTitle>
	</MergeBox.Row>
	<MergeBox.Row tone="danger">
		<MergeBox.RowTitle>1 failing check</MergeBox.RowTitle>
		<MergeBox.RowDetail>test (ubuntu-latest) failed after 3m 41s</MergeBox.RowDetail>
	</MergeBox.Row>
	<MergeBox.Row tone="danger">
		<MergeBox.RowTitle>This branch has conflicts that must be resolved</MergeBox.RowTitle>
		<MergeBox.RowDetail>Conflicting files: src/parser.ts, src/lexer/tokens.ts</MergeBox.RowDetail>
	</MergeBox.Row>
	<MergeBox.Control action="/acme/delta/pull/405/merge" labels={labels} />
</MergeBox>`;

/** What the preview registry reads: the title, the source to show, and the box to draw. */
export default {
	title: "Conflicts with the base branch",
	code: CODE,
	render: () => (
		<div mix={[is("full"), maxIs("40rem")]}>
			<MergeBox id="preview-merge-box-conflicts" state="conflicts">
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
				<MergeBox.Control action={MERGE_ACTION} labels={MERGE_LABELS} />
			</MergeBox>
		</div>
	),
};
