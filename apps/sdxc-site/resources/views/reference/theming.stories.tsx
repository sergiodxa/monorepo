/**
 * The theming page with two roles, one of them read by many components and one by none.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryBlock } from "~/app/test/stories";
import ThemingView from "~/resources/views/reference/theming";

export default {
	usual: () => (
		<StoryBlock column>
			<ThemingView
				title="Theming"
				href="#theming"
				markdownHref="#markdown"
				markdownUrl="https://example.com/theming.md"
				sourceUrl="https://example.com/theme.css"
				theme={{
					groups: [
						{
							title: "brand",
							description: "What the product asks a reader to do.",
							tokens: [
								{
									name: "--ui-brand-bg-solid",
									controls: "The fill of a main action.",
									components: ["Badge", "Button", "Checkbox", "Pagination", "Progress", "Switch"],
								},
								{
									name: "--ui-brand-ring",
									controls: "The ring around a focused control.",
									components: [],
								},
							],
						},
						{
							title: "neutral",
							description: "Everything that is not an action or a state.",
							tokens: [
								{
									name: "--ui-neutral-border",
									controls: "The rule between two surfaces.",
									components: ["Card", "Table"],
								},
							],
						},
					],
					light: [
						{ name: "--ui-brand-bg-solid", value: "var(--ui-color-indigo-600)" },
						{ name: "--ui-neutral-border", value: "var(--ui-color-zinc-200)" },
					],
					dark: [
						{ name: "--ui-brand-bg-solid", value: "var(--ui-color-indigo-500)" },
						{ name: "--ui-neutral-border", value: "var(--ui-color-zinc-800)" },
					],
				}}
			/>
		</StoryBlock>
	),
} satisfies Stories;
