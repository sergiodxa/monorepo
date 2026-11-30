/**
 * Live preview for `SegmentedMeter`: hours played across a game library on a square-root
 * scale, so a short game still shows beside the longest, and a five-step rating on a linear one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { SegmentedMeter } from "@sdxc/ui";

/** The source the page shows, matching the markup below. */
const CODE = `import { SegmentedMeter } from "@sdxc/ui";

<SegmentedMeter
	value={9}
	max={420}
	segments={20}
	scale="sqrt"
	aria-label="Playtime"
	aria-valuetext="9 hours"
/>

<SegmentedMeter value={4} max={5} segments={5} color="success" aria-label="Difficulty" />`;

/** Hours played per game, against the most-played one. */
const GAMES = [
	{ title: "Outer Wilds", hours: 420 },
	{ title: "Bell Foundry", hours: 64 },
	{ title: "A Short Hike", hours: 9 },
];

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={[
				raw({
					display: "grid",
					gap: "1.25rem",
					inlineSize: "100%",
					maxInlineSize: "26rem",
					paddingBlock: "1.5rem",
				}),
			]}
		>
			{GAMES.map((game) => (
				<div mix={[raw({ display: "grid", gap: "0.375rem" })]}>
					<div
						mix={[
							raw({
								display: "flex",
								justifyContent: "space-between",
								fontSize: "0.875rem",
								color: "var(--ui-neutral-fg)",
							}),
						]}
					>
						<span>{game.title}</span>
						<span mix={[raw({ fontVariantNumeric: "tabular-nums", fontWeight: "600" })]}>
							{game.hours} h
						</span>
					</div>
					<SegmentedMeter
						value={game.hours}
						max={420}
						segments={20}
						scale="sqrt"
						aria-label={`${game.title} playtime`}
						aria-valuetext={`${game.hours} hours`}
					/>
				</div>
			))}
			<div mix={[raw({ display: "grid", gap: "0.375rem" })]}>
				<span mix={[raw({ fontSize: "0.875rem", color: "var(--ui-neutral-fg)" })]}>Difficulty</span>
				<SegmentedMeter
					value={4}
					max={5}
					segments={5}
					color="success"
					aria-label="Difficulty"
					mix={[raw({ maxInlineSize: "8rem", "--ui-segmented-meter-gap": "4px" })]}
				/>
			</div>
		</div>
	),
};
