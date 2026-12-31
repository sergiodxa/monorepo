/**
 * The rule that fills as a chapter scrolls, with no script: across the top of the window for a whole
 * page, and across a panel that scrolls on its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { StoryPage } from "../test/story-page.js";

import { BookProse } from "./book-prose.js";
import { ReadingProgress } from "./reading-progress.js";

/** Paragraphs enough to scroll the panel. */
const PARAGRAPHS = [
	"The river came up in the night, as it did every year at Candlemas, and by morning the lower meadow was a sheet of pewter with the fence posts standing in it like a line of patient herons.",
	"Nobody in Hollin spoke of the weir. It had been there before the mill and before the church, and it would be there, the ferryman said, when both were stones in the grass.",
	"Wren counted the boats from the bridge. There were nine, which was one too many, and the ninth sat lower in the water than a boat with nothing in it ought to sit.",
	"She told her mother, who told the ferryman, who said that boats were his business and counting was hers, and that she should keep to it and leave the river to him.",
	"So she kept counting. By evening there were ten.",
];

export default {
	page: () => (
		<StoryPage>
			<ReadingProgress />
			<BookProse
				mix={css({ padding: "3rem 1.5rem", marginInline: "auto" })}
				style={{
					"--ui-book-prose-font-family": "var(--ui-font-serif)",
					"--ui-book-prose-font-size": "1.375rem",
					"--ui-book-prose-leading": "2",
				}}
			>
				{[1, 2, 3].flatMap((scene) => [
					scene === 1 ? null : <hr key={`break-${scene}`} />,
					...PARAGRAPHS.map((paragraph) => <p key={`${scene}-${paragraph}`}>{paragraph}</p>),
				])}
			</BookProse>
		</StoryPage>
	),
	panel: () => (
		<div
			role="region"
			aria-label="Chapter One"
			mix={css({
				maxInlineSize: "34rem",
				blockSize: "16rem",
				overflowY: "auto",
				border: "1px solid var(--ui-neutral-border)",
				borderRadius: "0.5rem",
				backgroundColor: "var(--ui-bg)",
			})}
		>
			<ReadingProgress scroller="nearest" style={{ position: "sticky" }} />
			<BookProse mix={css({ padding: "1.5rem", fontFamily: "var(--ui-font-serif)" })}>
				{PARAGRAPHS.map((paragraph) => (
					<p key={paragraph}>{paragraph}</p>
				))}
			</BookProse>
		</div>
	),
} satisfies Stories;
