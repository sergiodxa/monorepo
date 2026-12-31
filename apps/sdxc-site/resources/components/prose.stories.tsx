/**
 * A page's running text in the site's type: every heading level, a list, a quote, a table and a
 * link inside a paragraph.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Typeset } from "@sdxc/ui";

import { StoryBlock } from "~/app/test/stories";
import { ProseHeading } from "~/resources/components/prose";

export default {
	headings: () => (
		<StoryBlock>
			<Typeset preset="docs">
				<ProseHeading level={1}>Handle a failure as a value</ProseHeading>
				<p>
					A function that can fail says so in <a href="#type">its type</a>, so the caller decides
					what to do about it.
				</p>
				<ProseHeading level={2} id="read">
					Read a feed that may be down
				</ProseHeading>
				<ul>
					<li>Return the failure.</li>
					<li>Check it where it matters.</li>
				</ul>
				<ProseHeading level={3} id="retry">
					Retry once, with a heading long enough to take a second line on a phone
				</ProseHeading>
				<blockquote>A failure is a value like any other.</blockquote>
				<ProseHeading level={4} id="log">
					Log what is left
				</ProseHeading>
				<p>Then move on.</p>
			</Typeset>
		</StoryBlock>
	),
} satisfies Stories;
