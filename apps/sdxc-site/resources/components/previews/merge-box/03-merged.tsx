/**
 * Live example for a merged `MergeBox`: the box says where the branch landed and offers the
 * next step, a form that deletes the merged branch.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { is, maxIs } from "@sdxc/u/size";
import { Button } from "@sdxc/ui";
import { MergeBox } from "@sdxc/ui/app/merge-box";

/** The source the page shows, matching the markup below apart from the preview's width. */
const CODE = `<MergeBox state="merged">
	<MergeBox.Outcome>
		<MergeBox.OutcomeMessage>Pull request merged into main</MergeBox.OutcomeMessage>
		<MergeBox.FollowUp>
			<form method="post" action="/acme/delta/branches/fix-tokenizer-offsets/delete">
				<Button type="submit" variant="outline" size="sm">Delete branch</Button>
			</form>
		</MergeBox.FollowUp>
	</MergeBox.Outcome>
</MergeBox>`;

/** What the preview registry reads: the title, the source to show, and the box to draw. */
export default {
	title: "Merged, with the branch left to delete",
	code: CODE,
	render: () => (
		<div mix={[is("full"), maxIs("40rem")]}>
			<MergeBox id="preview-merge-box-merged" state="merged">
				<MergeBox.Outcome>
					<MergeBox.OutcomeMessage>Pull request merged into main</MergeBox.OutcomeMessage>
					<MergeBox.FollowUp>
						<form method="post" action="/examples/acme/delta/branches/fix-tokenizer-offsets/delete">
							<Button type="submit" variant="outline" size="sm">
								Delete branch
							</Button>
						</form>
					</MergeBox.FollowUp>
				</MergeBox.Outcome>
			</MergeBox>
		</div>
	),
};
