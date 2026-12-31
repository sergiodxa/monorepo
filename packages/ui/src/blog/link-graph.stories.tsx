/**
 * A garden's notes and the links between them with one being read, and the same map with only one
 * stage left at full strength.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { is, maxIs } from "@sdxc/u/size";

import { GrowthStage } from "./growth-stage.js";
import { LinkGraph } from "./link-graph.js";

/** A note in the garden. */
interface Note {
	slug: string;
	title: string;
	stage: GrowthStage.Stage;
}

/** Every note on the map. */
const NOTES: Note[] = [
	{ slug: "index-cards", title: "Index cards", stage: "evergreen" },
	{ slug: "spaced-practice", title: "Spaced practice", stage: "evergreen" },
	{ slug: "portuguese-verbs", title: "Portuguese verbs", stage: "seedling" },
	{ slug: "signatures", title: "Folding signatures", stage: "budding" },
	{ slug: "grain-direction", title: "Grain direction", stage: "budding" },
	{ slug: "levain-hydration", title: "Levain hydration", stage: "seedling" },
	{ slug: "small-web", title: "The small web", stage: "budding" },
];

/** Which notes link to which. */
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

/** Props accepted by {@link GardenMap}. */
interface GardenMapProps {
	/** The note being read. */
	current?: string;
	/** The stage left at full strength; every note is without one. */
	stage?: GrowthStage.Stage;
}

/** The garden's map. */
function GardenMap(handle: Handle<GardenMapProps>) {
	return () => {
		let { current, stage } = handle.props;
		return (
			<LinkGraph
				items={NOTES}
				links={LINKS}
				idOf={(note) => note.slug}
				aria-label="The garden's notes and the links between them"
				mix={[is("full"), maxIs("40rem")]}
			>
				{(note) => (
					<LinkGraph.Node
						href={`/garden/${note.slug}`}
						aria-current={note.slug === current ? "page" : undefined}
						faded={stage !== undefined && note.stage !== stage}
					>
						<LinkGraph.Glyph>
							<GrowthStage stage={note.stage} variant="plain" aria-label={NAMES[note.stage]} />
						</LinkGraph.Glyph>
						<LinkGraph.Label>{note.title}</LinkGraph.Label>
					</LinkGraph.Node>
				)}
			</LinkGraph>
		);
	};
}

export default {
	currentNote: () => <GardenMap current="index-cards" />,
	oneStage: () => <GardenMap stage="budding" />,
} satisfies Stories;
