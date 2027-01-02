/**
 * Shows a stored docs page's thank-you after a vote. The HTML file is rendered idle, so
 * `?feedback=sent` is applied in the browser the same way the filter query is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ElementProps, MixinFactory } from "remix/component";

import { createMixin } from "remix/component";

import {
	FEEDBACK_SENT_PARAM,
	FEEDBACK_SENT_VALUE,
} from "~/resources/components/docs-feedback-block";

/**
 * When the address carries `?feedback=sent`, removes the vote form and puts a visible
 * thank-you in its place. Without script the stored page keeps the form.
 */
export const docsFeedbackSent: MixinFactory<HTMLElement, [], ElementProps> = createMixin<
	HTMLElement,
	[],
	ElementProps
>((handle) => {
	handle.addEventListener("insert", (event) => {
		if (new URL(location.href).searchParams.get(FEEDBACK_SENT_PARAM) !== FEEDBACK_SENT_VALUE) {
			return;
		}
		let block = event.node.querySelector<HTMLElement>("[data-slot=docs-feedback]");
		if (!block) return;
		block.dataset.state = "sent";
		block.querySelector("[data-slot=docs-feedback-form]")?.remove();
		let thanks = document.createElement("p");
		thanks.setAttribute("role", "status");
		thanks.dataset.slot = "docs-feedback-thanks";
		thanks.textContent = "Thanks for the feedback.";
		block.querySelector("[data-slot=docs-feedback-thanks]")?.replaceWith(thanks);
	});
});
