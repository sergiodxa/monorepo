/**
 * The band a page opens with: a heading over its pitch, and a heading beside a picture.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import Actions from "~/resources/components/actions";
import Hero from "~/resources/components/hero";
import { ProseHeading, ProseParagraph } from "~/resources/components/prose";
import RuntimeShowcase from "~/resources/components/runtime-showcase";
import Split, { SplitCopy, SplitMedia } from "~/resources/components/split";

export default {
	headingAndPitch: () => (
		<Hero>
			<SplitCopy>
				<ProseHeading level={1}>Philosophy</ProseHeading>
				<ProseParagraph>
					Seven habits that recur across the packages, each one argued out.
				</ProseParagraph>
			</SplitCopy>
		</Hero>
	),
	besideCode: () => (
		<Hero>
			<Split lean="copy">
				<SplitCopy>
					<ProseHeading level={1}>sdxc</ProseHeading>
					<ProseParagraph>
						Take one, or take the set. They are built on Request, Response and Web Crypto.
					</ProseParagraph>
					<Actions
						cta-href="/docs"
						cta-label="Read the docs"
						alt-href="/pkg"
						alt-label="Browse the API"
					>
						{null}
					</Actions>
				</SplitCopy>
				<SplitMedia bleed="end">
					<RuntimeShowcase>{null}</RuntimeShowcase>
				</SplitMedia>
			</Split>
		</Hero>
	),
} satisfies Stories;
