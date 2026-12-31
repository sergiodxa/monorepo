/**
 * A few characters of code inside a sentence, at body size and in small print.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { text } from "@sdxc/u/typography";
import { Text } from "@sdxc/ui";

import { InlineCode } from "~/resources/components/inline-code";

export default {
	sentence: () => (
		<Text>
			The app reads <InlineCode>monitors:write</InlineCode> in the token.
		</Text>
	),
	small: () => (
		<Text mix={text("sm")}>
			Ends in <InlineCode>9a1c</InlineCode> · Never used
		</Text>
	),
} satisfies Stories;
