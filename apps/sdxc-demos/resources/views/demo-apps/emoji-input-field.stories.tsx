/**
 * The one-line field of the demo apps that suggests emoji as they are typed, empty, filled in and
 * refused by its form.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { EmojiInputField } from "~/resources/views/demo-apps/emoji-input-field";

export default {
	empty: () => (
		<EmojiInputField id="title" name="title" label="Title" placeholder="What needs doing?" />
	),
	filled: () => (
		<EmojiInputField id="title" name="title" label="Title" defaultValue="Ship the release 🚀" />
	),
	refused: () => (
		<EmojiInputField
			id="title"
			name="title"
			label="Title"
			required
			errorMessage="Give the issue a title."
		/>
	),
} satisfies Stories;
