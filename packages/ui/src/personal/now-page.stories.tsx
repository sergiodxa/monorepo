/**
 * What this winter is for: a ruled list with each label in a margin column and an aside into the
 * collection, and the same rows as a note pinned to a door.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { NowPage } from "./now-page.js";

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

export default {
	list: () => (
		<NowPage mix={css({ maxInlineSize: "56rem" })}>
			{ROWS.map((row) => (
				<NowPage.Row key={row.label}>
					<NowPage.Label>{row.label}</NowPage.Label>
					<NowPage.Text>{row.text}</NowPage.Text>
					{row.aside === undefined ? null : (
						<NowPage.Aside>
							<a href={`/now/${row.label.toLowerCase()}`}>{row.aside}</a>
						</NowPage.Aside>
					)}
				</NowPage.Row>
			))}
			<NowPage.Updated date="2026-11-24">Rewritten</NowPage.Updated>
		</NowPage>
	),
	note: () => (
		<NowPage variant="note" mix={css({ maxInlineSize: "34rem", marginBlockStart: "1.5rem" })}>
			{ROWS.slice(0, 2).map((row) => (
				<NowPage.Row key={row.label}>
					<NowPage.Label>{row.label}</NowPage.Label>
					<NowPage.Text>{row.text}</NowPage.Text>
				</NowPage.Row>
			))}
			<NowPage.Updated date="2026-11-24">Pinned up</NowPage.Updated>
		</NowPage>
	),
} satisfies Stories;
