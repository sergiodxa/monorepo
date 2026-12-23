/**
 * The dialog every menu of the game opens in: native and modal, so it holds the focus and Escape
 * closes it. It draws nothing itself; the windows inside it do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { css, on } from "remix/component";

import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

/** The room every menu fits in, in pixels of the game; the page sizes a pixel by it. */
const ROOM = { width: 320, height: 240 } as const;

/**
 * Keeps `--pixel` at the most whole device pixels that let any menu fit in a box, so the letters and
 * the frames stay sharp and nothing has to scroll.
 */
export function keepPixel(box: HTMLElement, signal: AbortSignal): void {
	let observer = new ResizeObserver(() => {
		let density = window.devicePixelRatio;
		let room = Math.min(box.clientWidth / ROOM.width, box.clientHeight / ROOM.height);
		box.style.setProperty("--pixel", `${Math.max(1, Math.floor(room * density)) / density}px`);
	});
	observer.observe(box);
	signal.addEventListener("abort", () => observer.disconnect());
}

namespace GameDialog {
	export interface Props {
		id: string;
		/** The id of the text that names it, inside it. */
		labelledby: string;
		describedby?: string;
		/** Whether it is a screen of its own: it hides the page behind, and only its choices leave it. */
		covers?: boolean;
		children: RemixNode;
	}
}

/** Shows the dialog in the middle of the page, on a whole pixel so no letter is blurred. */
export function GameDialog(handle: Handle<GameDialog.Props>) {
	return () => {
		let { children, covers = false, describedby, id, labelledby } = handle.props;
		return (
			<dialog
				id={id}
				aria-labelledby={labelledby}
				aria-describedby={describedby}
				style={{ "--behind": covers ? "#0b0a26" : "rgba(8, 6, 18, 0.72)" }}
				mix={[
					css({
						position: "fixed",
						inset: "auto",
						insetBlockStart: "round(50dvh, 1px)",
						insetInlineStart: "round(50vw, 1px)",
						translate: "round(-50%, 1px) round(-50%, 1px)",
						inlineSize: "max-content",
						maxInlineSize: "none",
						maxBlockSize: "none",
						margin: "0",
						padding: "0",
						border: "0",
						overflow: "visible",
						background: "none",
						color: INK.text,
						"&::backdrop": { background: "var(--behind)" },
					}),
					on("cancel", (event) => {
						if (handle.props.covers === true) event.preventDefault();
					}),
				]}
			>
				{children}
			</dialog>
		);
	};
}

namespace Question {
	export interface Props {
		id: string;
		title: string;
		/** What happens with each answer. */
		note: string;
		/** The answer that changes nothing, which only closes the window. */
		cancel: string;
		/** The answer that goes ahead, with the `intent` the page reads. */
		confirm: string;
		intent: string;
	}
}

/** Asks before something that cannot be undone, with the pointer on the answer that changes nothing. */
export function Question(handle: Handle<Question.Props>) {
	return () => {
		let { cancel, confirm, id, intent, note, title } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-note`}>
				<Panel>
					<div mix={css({ inlineSize: px(212) })}>
						<Heading id={`${id}-title`}>{title}</Heading>
						<p id={`${id}-note`} mix={css({ margin: `${px(5)} 0 ${px(7)}` })}>
							{note}
						</p>
						<Menu>
							<Choice closes={id} autofocus>
								{cancel}
							</Choice>
							<Choice intent={intent}>{confirm}</Choice>
						</Menu>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
