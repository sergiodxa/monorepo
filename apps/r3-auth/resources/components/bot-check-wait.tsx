/**
 * Client island: holds a form that is sent before its Turnstile widget answered, and sends it once
 * it does. A browser that fills the address in lets a person press the button within a second,
 * and the widget often needs longer than that.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { m } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Text } from "@sdxc/ui";
import { clientEntry } from "remix/component";

/** The field the widget writes its answer into. */
const TOKEN_FIELD = "cf-turnstile-response";

/** Milliseconds between two looks at the widget's field. */
const POLL_MS = 100;

/** Milliseconds a form is held at most, long enough for somebody to solve a challenge. */
const HOLD_MS = 30_000;

declare global {
	interface Window {
		/** What Cloudflare's script exposes once it runs. */
		turnstile?: { reset(): void };
	}
}

/** Declared as a `type` to satisfy the constraint a client entry's props are checked against. */
type BotCheckWaitProps = {
	/** Said while the form is held. */
	message: string;
};

/** Whether the widget answered, so the form carries a token. */
function hasToken(form: HTMLFormElement): boolean {
	return Boolean(new FormData(form).get(TOKEN_FIELD));
}

/** Whether Cloudflare's script was blocked or failed: the page is done loading and it never ran. */
function isWidgetGone(): boolean {
	return document.readyState === "complete" && window.turnstile === undefined;
}

/**
 * Renders the sentence said while the form waits. A form is let go without a token when the widget
 * cannot come or takes too long, and the server then says what to do about it.
 */
export const BotCheckWait = clientEntry(
	import.meta.url,
	function BotCheckWait(handle: Handle<BotCheckWaitProps>) {
		let id = `${handle.id}-wait`;
		let held: number | undefined;
		let released = false;

		/** Sends the form again once the widget answers, through the button that sent it. */
		function hold(form: HTMLFormElement, submitter: HTMLElement | null) {
			let since = Date.now();
			held = window.setInterval(() => {
				if (!hasToken(form) && !isWidgetGone() && Date.now() - since < HOLD_MS) return;
				window.clearInterval(held);
				held = undefined;
				released = true;
				form.requestSubmit(submitter);
				void handle.update();
			}, POLL_MS);
			void handle.update();
		}

		handle.queueTask(() => {
			let form = document.getElementById(id)?.closest("form");
			if (!form) return;
			let { signal } = handle;

			form.addEventListener(
				"submit",
				(event) => {
					if (released || hasToken(form) || isWidgetGone()) return;
					event.preventDefault();
					if (held === undefined) hold(form, event.submitter);
				},
				{ capture: true, signal },
			);
			/** A page the back button brings back holds an answer already spent. */
			window.addEventListener(
				"pageshow",
				(event) => {
					if (!event.persisted) return;
					released = false;
					window.turnstile?.reset();
				},
				{ signal },
			);
			signal.addEventListener("abort", () => window.clearInterval(held));
		});

		return () => (
			<Text
				id={id}
				role="status"
				hidden={held === undefined}
				mix={[m(0), text("sm"), fg("neutral.muted")]}
			>
				{held === undefined ? "" : handle.props.message}
			</Text>
		);
	},
);

export default BotCheckWait;
