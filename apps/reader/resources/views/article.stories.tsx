/**
 * Stories of an article's body as the reading page sets it: every block a publisher sends, and
 * the ones that are wider than the column.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_ARTICLE, STORY_WIDE_ARTICLE } from "~/app/test/story-article";
import Article from "~/resources/views/article";

export default {
	everyBlock: () => <Article html={STORY_ARTICLE} />,
	wideBlocks: () => <Article html={STORY_WIDE_ARTICLE} />,
	oneParagraph: () => <Article html="<p>The last crossing of the day comes back in January.</p>" />,
	nestedLists: () => (
		<Article html="<ol><li>Fares<ul><li>Single</li><li>Return<ul><li>Same day</li></ul></li></ul></li><li>Bicycles</li></ol>" />
	),
} satisfies Stories;
