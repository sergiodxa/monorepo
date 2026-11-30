/**
 * Live preview for `NowPage`: a ruled list of what this winter is for, each label in a margin
 * column with an aside into the collection, and the same rows as a note pinned to a door.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { NowPage } from "@sdxc/ui/personal/now-page";

/** The source the page shows, matching the markup below. */
const CODE = `import { NowPage } from "@sdxc/ui/personal";

<NowPage>
	<NowPage.Row>
		<NowPage.Label>Writing</NowPage.Label>
		<NowPage.Text>Chapter Seven of The Weir at Hollin, due on 11 December.</NowPage.Text>
		<NowPage.Aside><a href="/library/weir">The Weir →</a></NowPage.Aside>
	</NowPage.Row>
	<NowPage.Row>
		<NowPage.Label>Learning</NowPage.Label>
		<NowPage.Text>Plain Bob Major on the tower's eight bells.</NowPage.Text>
	</NowPage.Row>
	<NowPage.Updated date="2026-11-24">Rewritten</NowPage.Updated>
</NowPage>

<NowPage variant="note">…the same rows…</NowPage>`;

/** What this winter is for. */
const ROWS = [
	{
		label: "Writing",
		text: "Chapter Seven of The Weir at Hollin, due on 11 December. The first set on the ice.",
		aside: "The Weir →",
	},
	{
		label: "Reading",
		text: "The Weather in the House, a chapter at bedtime.",
		aside: "Reading room →",
	},
	{ label: "Learning", text: "Plain Bob Major on the tower's eight bells." },
];

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={[
				raw({
					display: "grid",
					gap: "3rem",
					inlineSize: "100%",
					maxInlineSize: "56rem",
					paddingBlock: "1.5rem",
				}),
			]}
		>
			<NowPage>
				{ROWS.map((row) => (
					<NowPage.Row>
						<NowPage.Label>{row.label}</NowPage.Label>
						<NowPage.Text>{row.text}</NowPage.Text>
						{row.aside === undefined ? null : (
							<NowPage.Aside>
								<a href={`/examples/now/${row.label.toLowerCase()}`}>{row.aside}</a>
							</NowPage.Aside>
						)}
					</NowPage.Row>
				))}
				<NowPage.Updated date="2026-11-24">Rewritten</NowPage.Updated>
			</NowPage>
			<NowPage variant="note" mix={[raw({ maxInlineSize: "34rem", justifySelf: "center" })]}>
				{ROWS.slice(0, 2).map((row) => (
					<NowPage.Row>
						<NowPage.Label>{row.label}</NowPage.Label>
						<NowPage.Text>{row.text}</NowPage.Text>
					</NowPage.Row>
				))}
				<NowPage.Updated date="2026-11-24">Pinned up</NowPage.Updated>
			</NowPage>
		</div>
	),
};
