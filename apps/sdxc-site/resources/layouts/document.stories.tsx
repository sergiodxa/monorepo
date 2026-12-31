/**
 * The site's document around a short page, closed by the site footer and left without it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryPage } from "~/app/test/stories";
import { ProseHeading, ProseParagraph } from "~/resources/components/prose";

export default {
	withFooter: () => (
		<StoryPage>
			<main>
				<ProseHeading level={1}>A page</ProseHeading>
				<ProseParagraph>The site footer closes it.</ProseParagraph>
			</main>
		</StoryPage>
	),
	withoutFooter: () => (
		<StoryPage siteFooter={false}>
			<main>
				<ProseHeading level={1}>A demo</ProseHeading>
				<ProseParagraph>It brings a footer of its own.</ProseParagraph>
			</main>
		</StoryPage>
	),
} satisfies Stories;
