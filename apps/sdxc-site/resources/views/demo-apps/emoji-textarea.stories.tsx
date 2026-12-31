/**
 * The textarea of the demo apps that suggests emoji as they are typed, in the look of each surface
 * it is set on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { EmojiTextarea } from "~/resources/views/demo-apps/emoji-textarea";

export default {
	plain: () => (
		<EmojiTextarea id="plain" name="message" aria-label="Message" placeholder="Ask anything" />
	),
	post: () => (
		<EmojiTextarea
			id="post"
			name="post"
			variant="chorus"
			aria-label="Post"
			placeholder="What is happening?"
		/>
	),
	directMessage: () => (
		<div style="display: flex">
			<EmojiTextarea
				id="direct"
				name="message"
				variant="chorus-dm"
				aria-label="Message"
				defaultValue="See you at the meteor shower 🌠"
			/>
		</div>
	),
	comment: () => (
		<EmojiTextarea
			id="comment"
			name="comment"
			variant="cairn"
			aria-label="Comment"
			rows={3}
			defaultValue="The build fails on a cold cache, so the first run needs the manifest."
		/>
	),
} satisfies Stories;
