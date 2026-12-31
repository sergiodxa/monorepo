/**
 * A chapter set as a book page with a break between two scenes, and the four ways its first
 * paragraph can open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { BookProse } from "./book-prose.js";

/** The ways a text can open, with the name each is shown under. */
const OPENINGS = [
	{ opening: "both", name: "Drop cap and small capitals" },
	{ opening: "drop-cap", name: "Drop cap" },
	{ opening: "small-caps", name: "Small capitals" },
	{ opening: "none", name: "Plain" },
] as const;

/** The first paragraph of the chapter. */
function FirstParagraph() {
	return () => (
		<p>
			The river came up in the night, as it did every year at Candlemas, and by morning the lower
			meadow was a sheet of pewter with the fence posts standing in it like a line of patient
			herons.
		</p>
	);
}

export default {
	chapter: () => (
		<BookProse
			style={{
				"--ui-book-prose-font-family": "var(--ui-font-serif)",
				"--ui-book-prose-font-size": "1.125rem",
				"--ui-book-prose-measure": "32em",
			}}
		>
			<FirstParagraph />
			<p>
				Nobody in Hollin spoke of the weir. It had been there before the mill and before the church,
				and it would be there, the ferryman said, when both were stones in the grass.
			</p>
			<blockquote>
				<p>Count the boats at dusk, and count them again at dawn. Write down the difference.</p>
			</blockquote>
			<hr />
			<p>
				Wren counted the boats from the bridge. There were nine, which was one too many, and the
				ninth sat lower in the water than a boat with nothing in it ought to sit.
			</p>
			<p>She told her mother, who told the ferryman, who said that counting was her business.</p>
		</BookProse>
	),
	openings: () => (
		<div
			mix={css({
				display: "grid",
				gridTemplateColumns: "repeat(auto-fit, minmax(min(20rem, 100%), 1fr))",
				gap: "2.5rem",
				maxInlineSize: "56rem",
			})}
		>
			{OPENINGS.map(({ name, opening }) => (
				<section key={opening}>
					<h2 mix={css({ margin: "0 0 0.75rem", fontSize: "0.875rem", fontWeight: "600" })}>
						{name}
					</h2>
					<BookProse
						opening={opening}
						style={{ "--ui-book-prose-font-family": "var(--ui-font-serif)" }}
					>
						<FirstParagraph />
					</BookProse>
				</section>
			))}
		</div>
	),
} satisfies Stories;
