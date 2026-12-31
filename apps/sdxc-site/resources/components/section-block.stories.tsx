/**
 * One band of a landing page in each of its tones, with its heading at the start and centered, and
 * a band that opens with its label alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import SectionBlock from "~/resources/components/section-block";

export default {
	plain: () => (
		<SectionBlock id="plain" eyebrow="Conventions" title="Packages that agree with each other">
			<p>Every package answers the same way, so the second one you pick up reads like the first.</p>
		</SectionBlock>
	),
	tinted: () => (
		<SectionBlock id="tinted" title="Runs where you deploy" tone="tinted">
			<p>Cloudflare Workers, Bun, Deno and Node, from the same source.</p>
		</SectionBlock>
	),
	gridCentered: () => (
		<SectionBlock
			id="grid"
			eyebrow="Start"
			title="Everything between the Request and the Response, in packages you add one at a time."
			tone="grid"
			align="center"
		>
			<p>Start with one package, then add the next when you need it.</p>
		</SectionBlock>
	),
	statementAlone: () => (
		<SectionBlock
			id="statement"
			title="Everything between the Request and the Response."
			align="center"
		>
			{null}
		</SectionBlock>
	),
} satisfies Stories;
