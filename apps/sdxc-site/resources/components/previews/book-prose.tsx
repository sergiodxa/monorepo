/**
 * Live preview for `BookProse`: the opening of a chapter set as a book page, with a drop cap
 * on a line of small capitals, indented paragraphs, and an asterism between two scenes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { BookProse } from "@sdxc/ui/reading/book-prose";

/** The source the page shows, matching the markup below. */
const CODE = `import { BookProse } from "@sdxc/ui/reading";
import { toRemix } from "@sdxc/markdown/remix";

<BookProse style={{ "--ui-book-prose-font-family": "var(--ui-font-serif)" }}>
	{toRemix(chapter.document, { unstyled: true })}
</BookProse>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", paddingBlock: "2rem", paddingInline: "1rem" })]}>
			<BookProse
				style={{
					"--ui-book-prose-font-family": "var(--ui-font-serif)",
					"--ui-book-prose-font-size": "1.125rem",
					"--ui-book-prose-measure": "32em",
				}}
			>
				<p>
					The river came up in the night, as it did every year at Candlemas, and by morning the
					lower meadow was a sheet of pewter with the fence posts standing in it like a line of
					patient herons.
				</p>
				<p>
					Nobody in Hollin spoke of the weir. It had been there before the mill and before the
					church, and it would be there, the ferryman said, when both were stones in the grass.
				</p>
				<hr />
				<p>
					Wren counted the boats from the bridge. There were nine, which was one too many, and the
					ninth sat lower in the water than a boat with nothing in it ought to sit.
				</p>
				<p>She told her mother, who told the ferryman, who said that counting was her business.</p>
			</BookProse>
		</div>
	),
};
