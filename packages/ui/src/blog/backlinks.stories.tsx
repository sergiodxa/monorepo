/**
 * The notes that link to the one being read, each with the sentence that does, and a note nothing
 * links to yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { is, maxIs } from "@sdxc/u/size";

import { Backlinks } from "./backlinks.js";
import { GrowthStage } from "./growth-stage.js";

/** A note that links to the one being read. */
interface Note {
	slug: string;
	title: string;
	stage: GrowthStage.Stage;
	stageName: string;
	excerpt: string;
}

/** The notes that link here. */
const INCOMING: Note[] = [
	{
		slug: "spaced-practice",
		title: "Spaced practice",
		stage: "evergreen",
		stageName: "Evergreen",
		excerpt: "Each word goes on one of my index cards, and the box decides when I see it again.",
	},
	{
		slug: "portuguese-verbs",
		title: "Portuguese verbs by feel",
		stage: "seedling",
		stageName: "Seedling",
		excerpt: "The irregular ones live on cards of their own.",
	},
];

/** The list under a note, with what it says when `notes` is empty. */
function LinkedFrom(handle: Handle<{ notes: Note[] }>) {
	return () => (
		<Backlinks
			items={handle.props.notes}
			renderItem={(note) => (
				<Backlinks.Item key={note.slug}>
					<GrowthStage stage={note.stage} variant="plain" aria-label={note.stageName} />
					<Backlinks.Link href={`/garden/${note.slug}`}>{note.title}</Backlinks.Link>
					<Backlinks.Excerpt>{note.excerpt}</Backlinks.Excerpt>
				</Backlinks.Item>
			)}
			mix={[is("full"), maxIs("24rem")]}
		>
			<Backlinks.Title>Linked from</Backlinks.Title>
			<Backlinks.Empty>Nothing links here yet. It is a quiet corner.</Backlinks.Empty>
		</Backlinks>
	);
}

export default {
	twoNotes: () => <LinkedFrom notes={INCOMING} />,
	empty: () => <LinkedFrom notes={[]} />,
} satisfies Stories;
