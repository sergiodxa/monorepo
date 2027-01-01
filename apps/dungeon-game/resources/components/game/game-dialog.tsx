/**
 * The dialog every menu of the game opens in: native and modal, so it holds the focus and Escape
 * closes it. It draws nothing itself; the windows inside it do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { css, on } from "remix/component";

import { atMost, SAFE } from "~/app/services/play/page";

import { Choice, Menu } from "./menu";
import { More } from "./more";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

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

/**
 * Shows the dialog in the middle of the page, on a whole pixel so no letter is blurred. One taller than
 * the page scrolls, with a sign over its edge while there is more below. A screen of its own goes in the middle of
 * what the phone leaves free, so as tall as it gets it stays clear of the notch and of the home bar.
 */
export function GameDialog(handle: Handle<GameDialog.Props>) {
	return () => {
		let { children, covers = false, describedby, id, labelledby } = handle.props;
		return (
			<dialog
				id={id}
				aria-labelledby={labelledby}
				aria-describedby={describedby}
				style={{
					"--behind": covers ? "#0b0a26" : "rgba(8, 6, 18, 0.72)",
					"--middle": covers ? `50dvh + (${SAFE.top} - ${SAFE.bottom}) / 2` : "50dvh",
				}}
				mix={[
					css({
						position: "fixed",
						inset: "auto",
						insetBlockStart: "round(var(--middle), 1px)",
						insetInlineStart: "round(50vw, 1px)",
						translate: "round(-50%, 1px) round(-50%, 1px)",
						inlineSize: "max-content",
						maxInlineSize: "none",
						maxBlockSize: `calc(100dvh - ${SAFE.top} - ${SAFE.bottom})`,
						margin: "0",
						padding: "0",
						border: "0",
						overflow: "auto",
						overscrollBehavior: "contain",
						touchAction: "pan-y",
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
				<More />
			</dialog>
		);
	};
}

namespace Question {
	export interface Props {
		id: string;
		title: string;
		/** What happens with each answer, when the title leaves it to be told. */
		note?: string;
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
			<GameDialog
				id={id}
				labelledby={`${id}-title`}
				describedby={note === undefined ? undefined : `${id}-note`}
			>
				<Panel>
					<div mix={css({ inlineSize: atMost(212) })}>
						<Heading id={`${id}-title`}>{title}</Heading>
						{note === undefined ? null : (
							<p id={`${id}-note`} mix={css({ margin: `${px(5)} 0 0` })}>
								{note}
							</p>
						)}
						<div mix={css({ blockSize: px(7) })} />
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
