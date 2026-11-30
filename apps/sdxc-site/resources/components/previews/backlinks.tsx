/**
 * Live preview for `Backlinks`: the notes linking to the one being read, each led by its
 * growth stage with the sentence it links from, beside a note nothing links to yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { HeadingScope } from "@sdxc/ui";
import { Backlinks } from "@sdxc/ui/blog/backlinks";
import { GrowthStage } from "@sdxc/ui/blog/growth-stage";

/** The source the page shows, matching the markup below. */
const CODE = `import { Backlinks, GrowthStage } from "@sdxc/ui/blog";

<Backlinks
	items={incoming}
	renderItem={(note) => (
		<Backlinks.Item key={note.slug}>
			<GrowthStage stage={note.stage} variant="plain" aria-label={note.stageName} />
			<Backlinks.Link href={\`/garden/\${note.slug}\`}>{note.title}</Backlinks.Link>
			<Backlinks.Excerpt>{note.excerpt}</Backlinks.Excerpt>
		</Backlinks.Item>
	)}
>
	<Backlinks.Title>Linked from</Backlinks.Title>
	<Backlinks.Empty>Nothing links here yet. It is a quiet corner.</Backlinks.Empty>
</Backlinks>`;

/** A note that links to the one being read. */
interface Note {
	slug: string;
	title: string;
	stage: GrowthStage.Stage;
	stageName: string;
	excerpt: string;
}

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

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<HeadingScope
			level={3}
			mix={[
				raw({
					display: "grid",
					gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 16rem), 1fr))",
					gap: "2.5rem",
					inlineSize: "100%",
					maxInlineSize: "44rem",
					paddingBlock: "1.5rem",
					alignItems: "start",
				}),
			]}
		>
			<Backlinks
				items={INCOMING}
				renderItem={(note) => (
					<Backlinks.Item key={note.slug}>
						<GrowthStage stage={note.stage} variant="plain" aria-label={note.stageName} />
						<Backlinks.Link href={`#${note.slug}`}>{note.title}</Backlinks.Link>
						<Backlinks.Excerpt>{note.excerpt}</Backlinks.Excerpt>
					</Backlinks.Item>
				)}
			>
				<Backlinks.Title>Linked from</Backlinks.Title>
				<Backlinks.Empty>Nothing links here yet. It is a quiet corner.</Backlinks.Empty>
			</Backlinks>
			<Backlinks
				items={[] as Note[]}
				renderItem={(note) => (
					<Backlinks.Item key={note.slug}>
						<Backlinks.Link href={`#${note.slug}`}>{note.title}</Backlinks.Link>
					</Backlinks.Item>
				)}
			>
				<Backlinks.Title>Linked from</Backlinks.Title>
				<Backlinks.Empty>Nothing links here yet. It is a quiet corner.</Backlinks.Empty>
			</Backlinks>
		</HeadingScope>
	),
};
