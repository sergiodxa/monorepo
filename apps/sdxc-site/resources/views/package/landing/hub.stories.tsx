/**
 * What a package's page holds under its hero: copy, cards and README together, and the cards of a
 * package with nothing else written.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryBlock } from "~/app/test/stories";
import LandingHub from "~/resources/views/package/landing/hub";

const CARDS = [
	{ title: "Guides", href: "#guides", description: "One problem each.", count: "6 guides" },
	{
		title: "API reference",
		href: "#api",
		description: "Every export, with its signature.",
		count: "14 exports",
	},
];

export default {
	usual: () => (
		<StoryBlock>
			<LandingHub
				copy={
					<p>A function that can fail says so in its type, and the caller decides what to do.</p>
				}
				start={[
					{
						title: "Handle a failure as a value",
						href: "#handle",
						description: "Return it, check it, and keep what succeeded.",
						eyebrow: "Getting started",
					},
					{
						title: "Wrap code that throws",
						href: "#wrap",
						description: "Turn a rejection into a value at the edge, once.",
						eyebrow: "Getting started",
					},
				]}
				cards={CARDS}
				overview={
					<>
						<h2>Usage</h2>
						<p>
							Import <code>success</code> and <code>failure</code>, and return one of them.
						</p>
					</>
				}
			/>
		</StoryBlock>
	),
	cardsOnly: () => (
		<StoryBlock>
			<LandingHub start={[]} cards={CARDS.slice(1)} />
		</StoryBlock>
	),
} satisfies Stories;
