/**
 * A style utility's reference with the calls it documents, a live example and a theme to change,
 * and one of the utilities that are states themselves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StoryFrames, Stories } from "@sdxc/stories";

import { bg } from "@sdxc/u/color";
import { p } from "@sdxc/u/size";

import { StoryBlock } from "~/app/test/stories";
import UtilityExample from "~/resources/components/utility-example";
import UtilityView from "~/resources/views/reference/utility";
import routes from "~/routes/web";

const LINKS = {
	href: "#utility",
	markdownHref: "#markdown",
	markdownUrl: "https://example.com/utility.md",
	sourceUrl: "https://example.com/source",
};

export const frames = {
	[routes.frames.utility.href({ utility: "p", example: "sides" })]: () => (
		<UtilityExample code={'<div mix={[p(4), bg("brand.tint")]}>Padded</div>'}>
			<div mix={[p(4), bg("brand.tint")]}>Padded</div>
		</UtilityExample>
	),
} satisfies StoryFrames;

export default {
	usual: () => (
		<StoryBlock column>
			<UtilityView
				{...LINKS}
				reference={{
					name: "p",
					family: "size",
					property: "padding",
					description: "Sets the padding of an element, one to four sides at a time.",
					summary: "Sets the padding of an element, one to four sides at a time.",
					signature:
						"p(block: SpacingValue, inlineEnd?: SpacingValue, blockEnd?: SpacingValue, inlineStart?: SpacingValue): CSSProps",
					examples: [
						{ call: "u.p(4)", output: "padding: calc(var(--ui-spacing, 0.25rem) * 4)" },
						{
							call: 'u.p(2, "auto")',
							output: "padding: calc(var(--ui-spacing, 0.25rem) * 2) auto",
						},
						{ call: "<div mix={[p(4)]}>Padded</div>", output: null },
					],
					see: [{ label: "padding on MDN", href: "https://developer.mozilla.org" }],
					tokens: ["--ui-spacing"],
				}}
				examples={[
					{
						slug: "sides",
						title: "Every side at once",
						description: "One argument pads `all` four sides.",
					},
				]}
			/>
		</StoryBlock>
	),
	state: () => (
		<StoryBlock column>
			<UtilityView
				{...LINKS}
				reference={{
					name: "hover",
					family: "state",
					property: "hover",
					description: "Applies a style while the pointer is over the element.",
					summary: "Applies a style while the pointer is over the element.",
					signature: "hover(...styles: CSSProps[]): CSSProps",
					examples: [
						{
							call: 'u.hover(u.bg("brand"))',
							output: "&:hover { background: var(--ui-brand-bg) }",
						},
					],
					see: [],
					tokens: [],
				}}
				examples={[]}
			/>
		</StoryBlock>
	),
} satisfies Stories;
