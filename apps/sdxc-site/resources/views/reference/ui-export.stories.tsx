/**
 * An export's reference as a mixin with everything it is used with, and as a behavior class with
 * methods and no preview.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StoryFrames, Stories } from "@sdxc/stories";

import { Button } from "@sdxc/ui";

import type { UiSymbol } from "~/app/services/ui-exports";

import { StoryBlock } from "~/app/test/stories";
import ComponentPreview from "~/resources/components/component-preview";
import UiExportView from "~/resources/views/reference/ui-export";
import routes from "~/routes/web";

const LINKS = {
	href: "#export",
	markdownHref: "#markdown",
	markdownUrl: "https://example.com/export.md",
	sourceUrl: "https://example.com/source",
};

/** A symbol with nothing but its name, for each sample to fill in what it shows. */
const SYMBOL: UiSymbol = {
	name: "longPress",
	kind: "mixin",
	description: "",
	signature: null,
	parameters: [],
	returns: "",
	examples: [],
	members: [],
	methods: [],
	values: [],
};

export const frames = {
	[routes.frames.preview.href({ component: "mixins-long-press" })]: () => (
		<ComponentPreview code="<Button mix={longPress()}>Hold</Button>">
			<Button>Hold</Button>
		</ComponentPreview>
	),
} satisfies StoryFrames;

export default {
	mixin: () => (
		<StoryBlock column>
			<UiExportView
				{...LINKS}
				importedFrom="@sdxc/ui/mixins"
				previewSlug="mixins-long-press"
				usage="Tells a press that is held from one that is let go, so a control can do a second thing without a second button."
				reference={{
					name: "longPress",
					subpath: "mixins",
					slug: "long-press",
					module: "long-press",
					summary: "Tells a press that is held from one that is let go.",
					symbol: {
						...SYMBOL,
						signature: "function longPress(options?: LongPressOptions): Mixin<HTMLElement>",
						returns: "A mixin for the control that is held.",
						parameters: [
							{
								name: "options",
								type: "LongPressOptions",
								description: "How long counts as held.",
								optional: true,
								values: [],
							},
						],
						examples: ["<Button mix={longPress({ after: 600 })}>Hold to delete</Button>"],
					},
					companions: [
						{
							...SYMBOL,
							name: "LongPressEvent",
							kind: "event",
							description: "Fires on the control once it has been held.",
							members: [
								{
									name: "heldFor",
									type: "number",
									description: "Milliseconds since the press began.",
									optional: false,
									values: [],
								},
							],
						},
						{
							...SYMBOL,
							name: "LONG_PRESS_MS",
							kind: "constant",
							description: "How long counts as held when nothing says otherwise.",
							signature: "const LONG_PRESS_MS = 500",
						},
					],
				}}
			/>
		</StoryBlock>
	),
	behavior: () => (
		<StoryBlock column>
			<UiExportView
				{...LINKS}
				importedFrom="@sdxc/ui/behaviors"
				reference={{
					name: "UnsavedChangesGuard",
					subpath: "behaviors",
					slug: "unsaved-changes-guard",
					module: "unsaved-changes-guard",
					summary: "Asks before a reader leaves a form they have written in.",
					symbol: {
						...SYMBOL,
						name: "UnsavedChangesGuard",
						kind: "class",
						signature: "new UnsavedChangesGuard(form: HTMLFormElement)",
						members: [
							{
								name: "dirty",
								type: "boolean",
								description: "Whether anything was written since the last save.",
								optional: false,
								values: [],
							},
						],
						methods: [
							{
								name: "saved",
								signature: "saved(at?: Temporal.Instant): void",
								description: "Takes what the form holds now as saved.",
							},
							{
								name: "release",
								signature: "release(): void",
								description: "Lets the reader leave.",
							},
						],
					},
					companions: [],
				}}
			/>
		</StoryBlock>
	),
} satisfies Stories;
