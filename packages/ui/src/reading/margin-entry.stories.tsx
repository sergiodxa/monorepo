/**
 * Entries of a commonplace book, each with its kind and date in the margin beside it; the margin
 * stacks above the text on a narrow page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { MarginEntry } from "./margin-entry.js";

/** Three entries of different kinds. */
const NOTES = [
	{
		kind: "Overheard",
		date: "2026-11-02",
		text: "“The ferry waits for nobody but the tide.” A man on the 7:40, to his son.",
	},
	{
		kind: "Copied out",
		date: "2026-10-27",
		text: "“Attention is the rarest and purest form of generosity.” Simone Weil, in a letter.",
	},
	{
		kind: "Thought",
		date: "2026-10-19",
		text: "A serial is a promise kept in public. Missing a week costs more than a bad chapter.",
	},
];

export default {
	commonplaceBook: () => (
		<ol
			mix={css({
				listStyle: "none",
				margin: "0",
				padding: "0",
				maxInlineSize: "40rem",
				fontFamily: "var(--ui-font-serif)",
			})}
		>
			{NOTES.map((note) => (
				<li key={note.date}>
					<MarginEntry>
						<MarginEntry.Margin>
							<MarginEntry.Label>{note.kind}</MarginEntry.Label>
							<a
								href={`/commonplace/${note.date}`}
								mix={css({ color: "inherit", textDecoration: "none" })}
							>
								<MarginEntry.Date date={note.date} />
							</a>
						</MarginEntry.Margin>
						<MarginEntry.Body>
							<p mix={css({ margin: "0", fontSize: "1.0625rem", lineHeight: "1.55" })}>
								{note.text}
							</p>
						</MarginEntry.Body>
					</MarginEntry>
				</li>
			))}
		</ol>
	),
} satisfies Stories;
