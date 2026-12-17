/**
 * A few characters quoted inside a sentence, such as how a secret ends, set apart from the words
 * around them so a letter or a dash is not read as part of the sentence.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Handle } from "remix/component";

import { bg, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { font } from "@sdxc/u/typography";

/** Renders the characters in a fixed-width face on a tint, sized to the text around them. */
export function InlineCode(handle: Handle<{ children: string }>) {
	return () => (
		<code
			mix={[
				font("mono"),
				bg("neutral.bg-tint-hover"),
				fg("neutral"),
				rounded("sm"),
				raw({ fontSize: "0.9em", paddingBlock: "0.125rem", paddingInline: "0.25rem" }),
			]}
		>
			{handle.props.children}
		</code>
	);
}
