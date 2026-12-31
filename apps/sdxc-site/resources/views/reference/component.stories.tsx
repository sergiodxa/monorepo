/**
 * A component's reference with every section it can have, and one that is a line of prose and an
 * empty table of props.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StoryFrames, Stories } from "@sdxc/stories";

import { Button } from "@sdxc/ui";

import type { ComponentReference } from "~/app/services/components";

import { StoryBlock } from "~/app/test/stories";
import ComponentPreview from "~/resources/components/component-preview";
import ComponentView from "~/resources/views/reference/component";
import routes from "~/routes/web";

const LINKS = {
	href: "#component",
	markdownHref: "#markdown",
	markdownUrl: "https://example.com/component.md",
	sourceUrl: "https://example.com/source",
	copyGuideHref: "#copy",
};

const NOTICE: ComponentReference = {
	name: "Notice",
	slug: "notice",
	module: "components",
	definition: "A message set apart from the page around it.",
	summary: "A message set apart from the page around it.",
	description:
		"Renders a `<div>` in the color of its tone, with its icon, its title and its actions as parts.",
	examples: ['<Notice color="success">Saved.</Notice>'],
	props: {
		rows: [
			{
				name: "color",
				type: "NoticeColor",
				description: 'What the message is about. Defaults to `"neutral"`.',
				optional: true,
				values: ["neutral", "brand", "success", "warning", "danger"],
			},
			{
				name: "onScreenFor",
				type: "Temporal.Duration | number",
				description: "How long it stays before it leaves on its own.",
				optional: true,
				values: [],
			},
		],
		inherits: ['Props<"div">'],
	},
	parts: [
		{
			name: "Notice.Icon",
			description: "The mark before the message.",
			props: { rows: [], inherits: ['Props<"span">'] },
		},
		{
			name: "Notice.Title",
			description: "The line a reader sees first.",
			props: {
				rows: [
					{
						name: "level",
						type: "1 | 2 | 3 | 4 | 5 | 6",
						description: "The heading it renders as.",
						optional: false,
						values: [],
					},
				],
				inherits: ['Props<"h3">'],
			},
		},
	],
	types: [
		{
			name: "NoticeColor",
			description: "The tones a notice is drawn in.",
			values: ["neutral", "brand", "success", "warning", "danger"],
		},
	],
	related: [{ name: "NoticeGroup", slug: "notice-group" }],
};

/** What the page's frames load: the preview it leads with and its one live example. */
export const frames = {
	[routes.frames.preview.href({ component: "notice" })]: () => (
		<ComponentPreview code="<Button>Undo</Button>">
			<Button>Undo</Button>
		</ComponentPreview>
	),
	[routes.frames.example.href({ component: "notice", example: "with-action" })]: () => (
		<ComponentPreview code='<Button variant="outline">Retry</Button>'>
			<Button variant="outline">Retry</Button>
		</ComponentPreview>
	),
} satisfies StoryFrames;

export default {
	everySection: () => (
		<StoryBlock column>
			<ComponentView
				{...LINKS}
				component="notice"
				reference={NOTICE}
				importedFrom="@sdxc/ui"
				hasPreview
				demos={{
					title: "Demo apps",
					links: [
						{
							href: "#pulse",
							title: "Pulse",
							description: "A dashboard for a shop's day.",
							eyebrow: "App",
						},
						{ href: "#relay", title: "Relay", description: "Deployments and their logs." },
					],
				}}
				liveExamples={[{ slug: "with-action", title: "With an action" }]}
				examples={[]}
			/>
		</StoryBlock>
	),
	bare: () => (
		<StoryBlock column>
			<ComponentView
				{...LINKS}
				component="visually-hidden"
				reference={{
					...NOTICE,
					name: "VisuallyHidden",
					slug: "visually-hidden",
					module: "app",
					summary: "Text only a screen reader reaches.",
					description: "Renders a `<span>` outside the visible page.",
					props: { rows: [], inherits: ['Props<"span">'] },
					parts: [],
					types: [],
					related: [],
				}}
				importedFrom="@sdxc/ui/app"
				hasPreview={false}
				liveExamples={[]}
				examples={["<VisuallyHidden>Opens in a new tab</VisuallyHidden>"]}
			/>
		</StoryBlock>
	),
} satisfies Stories;
