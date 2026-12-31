/**
 * The Markdown field a body opens in when the editor cannot read it: empty and with text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { CMSPane, POST_BODY, UNBROKEN } from "~/app/test/stories-cms";
import { EmojiBodyField } from "~/resources/components/emoji-body-field";

const FIELD = {
	name: "content",
	label: "Content",
	placeholder: "Start writing, or type / for blocks…",
};

export default {
	empty: () => (
		<CMSPane>
			<EmojiBodyField {...FIELD} value="" />
		</CMSPane>
	),
	markdown: () => (
		<CMSPane>
			<EmojiBodyField {...FIELD} value={`${POST_BODY}\n${UNBROKEN}-${UNBROKEN}\n`} />
		</CMSPane>
	),
} satisfies Stories;
