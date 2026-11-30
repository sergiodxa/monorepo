/**
 * Live preview for `GrowthStage`: the three stages as chips, a plain stage in a line of text,
 * and glyphs alone leading a short list of notes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { GrowthStage } from "@sdxc/ui/blog/growth-stage";

/** The source the page shows, matching the markup below. */
const CODE = `import { GrowthStage } from "@sdxc/ui/blog";

<GrowthStage stage="seedling">Seedling</GrowthStage>
<GrowthStage stage="budding">Budding</GrowthStage>
<GrowthStage stage="evergreen">Evergreen</GrowthStage>

<p>
	<GrowthStage stage="budding" variant="plain">Budding</GrowthStage>, last tended March 3
</p>

<GrowthStage stage="seedling" variant="plain" aria-label="Seedling" />`;

/** A few notes in a garden, with how grown each is. */
const NOTES = [
	{ title: "Index cards, one idea each", stage: "evergreen" },
	{ title: "Why levain likes a cold night", stage: "budding" },
	{ title: "Portuguese verbs by feel", stage: "seedling" },
] as const;

/** Names for each stage, as a page shows them. */
const NAMES = { seedling: "Seedling", budding: "Budding", evergreen: "Evergreen" } as const;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={[
				raw({
					display: "grid",
					gap: "1.5rem",
					inlineSize: "100%",
					maxInlineSize: "32rem",
					paddingBlock: "1.5rem",
					color: "var(--ui-neutral-fg)",
				}),
			]}
		>
			<div mix={[raw({ display: "flex", flexWrap: "wrap", gap: "0.5rem" })]}>
				<GrowthStage stage="seedling">Seedling</GrowthStage>
				<GrowthStage stage="budding">Budding</GrowthStage>
				<GrowthStage stage="evergreen">Evergreen</GrowthStage>
			</div>
			<p mix={[raw({ margin: "0" })]}>
				<GrowthStage stage="budding" variant="plain">
					Budding
				</GrowthStage>
				, last tended March 3
			</p>
			<ul
				mix={[
					raw({ listStyle: "none", margin: "0", padding: "0", display: "grid", gap: "0.5rem" }),
				]}
			>
				{NOTES.map((note) => (
					<li mix={[raw({ display: "flex", alignItems: "center", gap: "0.5rem" })]}>
						<GrowthStage stage={note.stage} variant="plain" aria-label={NAMES[note.stage]} />
						<a href={`#${note.stage}`} mix={[raw({ color: "var(--ui-neutral-fg-emphasis)" })]}>
							{note.title}
						</a>
					</li>
				))}
			</ul>
		</div>
	),
};
