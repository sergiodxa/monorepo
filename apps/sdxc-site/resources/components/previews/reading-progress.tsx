/**
 * Live preview for `ReadingProgress`: a short chapter in a scrolling panel, the rule following
 * that panel's scroll, so scrolling the text fills the rule across its top.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { BookProse } from "@sdxc/ui/reading/book-prose";
import { ReadingProgress } from "@sdxc/ui/reading/reading-progress";

/** Paragraphs enough to scroll the panel. */
const PARAGRAPHS = [
	"The river came up in the night, as it did every year at Candlemas, and by morning the lower meadow was a sheet of pewter with the fence posts standing in it like a line of patient herons.",
	"Nobody in Hollin spoke of the weir. It had been there before the mill and before the church, and it would be there, the ferryman said, when both were stones in the grass.",
	"Wren counted the boats from the bridge. There were nine, which was one too many, and the ninth sat lower in the water than a boat with nothing in it ought to sit.",
	"She told her mother, who told the ferryman, who said that boats were his business and counting was hers, and that she should keep to it and leave the river to him.",
	"So she kept counting. By evening there were ten.",
];

/** The source the page shows, matching the markup below. */
const CODE = `import { ReadingProgress } from "@sdxc/ui/reading";

// Anywhere on the page: the rule follows the page's scroll.
<ReadingProgress />

// Inside a scrolling panel: follow the panel instead, and stick to its top.
<div style={{ overflowY: "auto", blockSize: "16rem" }}>
	<ReadingProgress scroller="nearest" style={{ position: "sticky" }} />
	<BookProse>…</BookProse>
</div>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={[
				raw({
					inlineSize: "100%",
					maxInlineSize: "34rem",
					blockSize: "16rem",
					overflowY: "auto",
					border: "1px solid var(--ui-neutral-border)",
					borderRadius: "0.5rem",
					backgroundColor: "var(--ui-bg)",
				}),
			]}
		>
			<ReadingProgress scroller="nearest" style={{ position: "sticky" }} />
			<BookProse mix={[raw({ padding: "1.5rem", fontFamily: "var(--ui-font-serif)" })]}>
				{PARAGRAPHS.map((paragraph) => (
					<p>{paragraph}</p>
				))}
			</BookProse>
		</div>
	),
};
