/**
 * Live preview for `LinkGraph`: seven garden notes laid out by the graph itself, linked
 * notes pulled together, each node a link with its growth stage inside and the note being
 * read ringed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { GrowthStage } from "@sdxc/ui/blog/growth-stage";
import { LinkGraph } from "@sdxc/ui/blog/link-graph";

/** The source the page shows, matching the markup below. */
const CODE = `import { GrowthStage, LinkGraph } from "@sdxc/ui/blog";

<LinkGraph
	items={notes}
	links={links}
	idOf={(note) => note.slug}
	aria-label="The garden's notes and the links between them"
>
	{(note) => (
		<LinkGraph.Node
			href={\`/garden/\${note.slug}\`}
			aria-current={note.slug === current ? "page" : undefined}
		>
			<LinkGraph.Glyph>
				<GrowthStage stage={note.stage} variant="plain" aria-label={note.stageName} />
			</LinkGraph.Glyph>
			<LinkGraph.Label>{note.title}</LinkGraph.Label>
		</LinkGraph.Node>
	)}
</LinkGraph>`;

/** A note in the garden. */
interface Note {
	slug: string;
	title: string;
	stage: GrowthStage.Stage;
}

const NOTES: Note[] = [
	{ slug: "index-cards", title: "Index cards", stage: "evergreen" },
	{ slug: "spaced-practice", title: "Spaced practice", stage: "evergreen" },
	{ slug: "portuguese-verbs", title: "Portuguese verbs", stage: "seedling" },
	{ slug: "signatures", title: "Folding signatures", stage: "budding" },
	{ slug: "grain-direction", title: "Grain direction", stage: "budding" },
	{ slug: "levain-hydration", title: "Levain hydration", stage: "seedling" },
	{ slug: "small-web", title: "The small web", stage: "budding" },
];

const LINKS: LinkGraph.Link[] = [
	{ from: "index-cards", to: "spaced-practice" },
	{ from: "spaced-practice", to: "portuguese-verbs" },
	{ from: "index-cards", to: "small-web" },
	{ from: "signatures", to: "grain-direction" },
	{ from: "index-cards", to: "signatures" },
	{ from: "grain-direction", to: "levain-hydration" },
	{ from: "small-web", to: "portuguese-verbs" },
];

/** Names for each stage, as a page shows them. */
const NAMES = { seedling: "Seedling", budding: "Budding", evergreen: "Evergreen" } as const;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<LinkGraph
			items={NOTES}
			links={LINKS}
			idOf={(note) => note.slug}
			aria-label="The garden's notes and the links between them"
			mix={[raw({ inlineSize: "100%", maxInlineSize: "40rem", paddingBlock: "1rem" })]}
		>
			{(note) => (
				<LinkGraph.Node
					href={`#${note.slug}`}
					aria-current={note.slug === "index-cards" ? "page" : undefined}
				>
					<LinkGraph.Glyph>
						<GrowthStage stage={note.stage} variant="plain" aria-label={NAMES[note.stage]} />
					</LinkGraph.Glyph>
					<LinkGraph.Label>{note.title}</LinkGraph.Label>
				</LinkGraph.Node>
			)}
		</LinkGraph>
	),
};
