/**
 * Copy that quotes what a reader types or reads on a machine: a header's name, a method, a
 * path. The copy marks each one with backticks, so a sentence stays one string in the content
 * and locale files, and this draws the marked words as code.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

namespace InlineCode {
	export interface Props {
		text: string;
	}
}

/** Renders `text` with every backticked span as a `<code>`, ready for any line of copy. */
export default function InlineCode(handle: Handle<InlineCode.Props>) {
	return () =>
		handle.props.text
			.split("`")
			.map((part, index) => (index % 2 === 1 ? <code key={index}>{part}</code> : part));
}
