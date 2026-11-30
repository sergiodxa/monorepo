/**
 * Live preview for `MarginEntry`: three entries of a commonplace book, each with its kind and
 * date in the margin beside it, stacking the margin above the text on a narrow frame.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { MarginEntry } from "@sdxc/ui/reading/margin-entry";

/** The source the page shows, matching the markup below. */
const CODE = `import { MarginEntry } from "@sdxc/ui/reading";

<ol>
	{notes.map((note) => (
		<li>
			<MarginEntry>
				<MarginEntry.Margin>
					<MarginEntry.Label>{note.kind}</MarginEntry.Label>
					<a href={note.href}>
						<MarginEntry.Date date={note.date} />
					</a>
				</MarginEntry.Margin>
				<MarginEntry.Body>
					<p>{note.text}</p>
				</MarginEntry.Body>
			</MarginEntry>
		</li>
	))}
</ol>`;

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

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<ol
			mix={[
				raw({
					listStyle: "none",
					margin: "0",
					padding: "0 1rem",
					inlineSize: "100%",
					maxInlineSize: "40rem",
					fontFamily: "var(--ui-font-serif)",
				}),
			]}
		>
			{NOTES.map((note) => (
				<li>
					<MarginEntry>
						<MarginEntry.Margin>
							<MarginEntry.Label>{note.kind}</MarginEntry.Label>
							<a href="#commonplace" mix={[raw({ color: "inherit", textDecoration: "none" })]}>
								<MarginEntry.Date date={note.date} />
							</a>
						</MarginEntry.Margin>
						<MarginEntry.Body>
							<p mix={[raw({ margin: "0", fontSize: "1.0625rem", lineHeight: "1.55" })]}>
								{note.text}
							</p>
						</MarginEntry.Body>
					</MarginEntry>
				</li>
			))}
		</ol>
	),
};
