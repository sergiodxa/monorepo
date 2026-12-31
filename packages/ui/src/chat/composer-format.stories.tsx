/**
 * A composer with its formatting row, to try on a selected word.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { maxIs } from "@sdxc/u/size";

import { Keyboard } from "../components/keyboard.js";

import { ComposerFormat } from "./composer-format.js";
import { ComposerSubmit } from "./composer-submit.js";
import { Composer } from "./composer.js";

export default {
	formattingRow: () => (
		<Composer method="post" action="/messages" mix={[maxIs("28rem")]}>
			<Composer.Input
				name="body"
				aria-label="Message"
				placeholder="Select a word, then press ⌘B"
				defaultValue="Ship the **release notes** today"
			/>
			<Composer.Toolbar>
				<ComposerFormat
					labels={{
						bold: "Bold",
						italic: "Italic",
						strike: "Strikethrough",
						code: "Code",
						link: "Link",
						quote: "Quote",
						list: "List",
					}}
				/>
				<Composer.Hint>
					<Keyboard>↵</Keyboard>
				</Composer.Hint>
				<ComposerSubmit labels={{ send: "Send message", stop: "Stop" }} />
			</Composer.Toolbar>
		</Composer>
	),
} satisfies Stories;
