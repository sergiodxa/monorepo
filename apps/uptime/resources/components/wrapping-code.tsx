/**
 * A machine's own text inside a table: a record's value, a resolver's error, a line someone
 * pasted. It wraps anywhere, since such text has few spaces to break at, so the columns after it
 * stay in view, and scrolls past four lines, so one signing key never fills the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { block } from "@sdxc/u/layout";
import { overflow } from "@sdxc/u/overflow";
import { maxBs, maxIs, minIs } from "@sdxc/u/size";
import { fontSize, overflowWrap, whiteSpace } from "@sdxc/u/typography";

namespace WrappingCode {
	export interface Props {
		text: string;
	}
}

/** Keeps a readable measure at both ends: a narrow table never squeezes it to a letter a line. */
export default function WrappingCode(handle: Handle<WrappingCode.Props>) {
	return () => {
		let { text } = handle.props;

		return (
			<code
				mix={[
					block(),
					fontSize("sm"),
					whiteSpace("normal"),
					overflowWrap("anywhere"),
					minIs(`min(${text.length}ch, 14ch)`),
					maxIs("64ch"),
					maxBs("4lh"),
					overflow("auto"),
				]}
			>
				{text}
			</code>
		);
	};
}
