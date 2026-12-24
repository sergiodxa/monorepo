/**
 * The way out of a window that opens by itself. It arrives after a moment with the pointer on it, so the
 * press that came before the window never closes it unread.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css, ref } from "remix/component";

import { Choice, Menu } from "./menu";

namespace LateChoice {
	export interface Props {
		/** How long until it can be pressed, in seconds. */
		wait: number;
		children: string;
	}
}

/** Shows the only choice of a window, which keeps its place from the start. */
export function LateChoice(handle: Handle<LateChoice.Props>) {
	let isReady = false;

	/** Shows the choice with the pointer on it, once the wait is over. */
	function count(node: HTMLElement): void {
		let timer = setTimeout(async () => {
			isReady = true;
			await handle.update();
			node.querySelector("button")?.focus();
		}, handle.props.wait * 1000);
		handle.signal.addEventListener("abort", () => clearTimeout(timer));
	}

	return () => (
		<div
			style={{ visibility: isReady ? "visible" : "hidden" }}
			mix={[css({ display: "grid" }), ref(count)]}
		>
			<Menu>
				<Choice intent="back">{handle.props.children}</Choice>
			</Menu>
		</div>
	);
}
