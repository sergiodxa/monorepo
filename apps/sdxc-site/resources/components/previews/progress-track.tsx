/**
 * Live preview for `ProgressTrack`: a reader four chapters into a seven-chapter serial, the
 * chapters behind them filled, the current one drawn thicker, and the last not yet out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { ProgressTrack } from "@sdxc/ui/reading/progress-track";

/** The serial's chapters in reading order; the last has no page yet. */
const CHAPTERS = [
	"Candlemas",
	"The Ferryman’s Count",
	"What the River Kept",
	"The Sluice",
	"Lantern Night",
	"The Drowned Bell",
	"High Water",
];

/** The source the page shows, matching the markup below. */
const CODE = `import { ProgressTrack } from "@sdxc/ui/reading";

<ProgressTrack aria-label="Your place in the story">
	<ProgressTrack.Caption>4 of 7 chapters, in reading order</ProgressTrack.Caption>
	<ProgressTrack.Steps>
		{chapters.map((chapter, index) => (
			<ProgressTrack.Step
				href={chapter.href}
				current={index === 3}
				title={chapter.title}
			>
				{chapter.title}
			</ProgressTrack.Step>
		))}
	</ProgressTrack.Steps>
</ProgressTrack>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={[
				raw({
					inlineSize: "100%",
					maxInlineSize: "28rem",
					paddingBlock: "2rem",
					paddingInline: "1rem",
				}),
			]}
		>
			<ProgressTrack aria-label="Your place in the story">
				<ProgressTrack.Caption>4 of 7 chapters, in reading order</ProgressTrack.Caption>
				<ProgressTrack.Steps>
					{CHAPTERS.map((title, index) => (
						<ProgressTrack.Step
							href={index === CHAPTERS.length - 1 ? undefined : "#"}
							current={index === 3}
							title={title}
						>
							{title}
						</ProgressTrack.Step>
					))}
				</ProgressTrack.Steps>
			</ProgressTrack>
		</div>
	),
};
