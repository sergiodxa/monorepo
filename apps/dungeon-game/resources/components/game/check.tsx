/**
 * A line of a menu that is on or off, with a light that is gold while it is on. It is a native
 * checkbox, so left and right switch it as they change any other value.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import { Pointer } from "./menu";
import { INK } from "./panel";
import { px } from "./pixel-icon";

namespace Check {
	export interface Props {
		name: string;
		isOn: boolean;
		/** Whether it changes nothing for now. The pointer passes it by. */
		isIdle?: boolean;
		children: RemixNode;
	}
}

/** Shows the line. Its change event bubbles with the name of the field. */
export function Check(handle: Handle<Check.Props>) {
	return () => {
		let { children, isIdle = false, isOn, name } = handle.props;
		return (
			<label
				mix={css({
					position: "relative",
					display: "flex",
					alignItems: "center",
					minBlockSize: "var(--finger, 0px)",
					padding: `${px(1)} ${px(4)}`,
					color: INK.quiet,
					cursor: "pointer",
					"&:focus-within": { color: "#ffffff", background: INK.row },
					"&:focus-within [data-pointer]": { visibility: "visible" },
					"&:has(:checked) [data-mark]": { background: INK.gold },
					"&:has(:disabled)": { color: INK.faint, cursor: "default" },
				})}
			>
				<Pointer />
				<input
					type="checkbox"
					name={name}
					checked={isOn}
					disabled={isIdle}
					mix={css({ position: "absolute", opacity: "0" })}
				/>
				<span
					data-mark
					aria-hidden="true"
					mix={css({
						flex: "none",
						inlineSize: px(5),
						blockSize: px(5),
						marginInlineEnd: px(6),
						background: INK.well,
						outline: `${px(1)} solid ${INK.quiet}`,
					})}
				/>
				<span>{children}</span>
			</label>
		);
	};
}
