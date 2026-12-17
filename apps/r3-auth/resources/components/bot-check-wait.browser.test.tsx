/**
 * Holds the wait for the check to what a person gets: a form sent too early goes once the widget
 * answers, through the button they pressed, and goes at once when no widget is coming.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, beforeEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import BotCheckWait from "~/resources/components/bot-check-wait";

const MESSAGE = "Checking";

let mounted: RenderResult | undefined;
/** The button each submission that got through was sent with. */
let sent: (string | undefined)[] = [];

/** Keeps the test page where it is, and records what would have been sent. */
function record(event: SubmitEvent): void {
	if (event.defaultPrevented) return;
	event.preventDefault();
	sent.push(event.submitter?.textContent ?? undefined);
}

beforeEach(() => {
	sent = [];
	document.addEventListener("submit", record);
	window.turnstile = { reset() {} };
});

afterEach(() => {
	document.removeEventListener("submit", record);
	delete window.turnstile;
	mounted?.cleanup();
	mounted = undefined;
});

/** Mounts a form with the field the widget writes into, blank until it answers. */
function mountForm() {
	mounted = render(
		<form method="post" action="/authorize/email">
			<input type="hidden" name="cf-turnstile-response" value="" />
			<BotCheckWait message={MESSAGE} />
			<button type="submit">Continue</button>
		</form>,
	);
	let { container } = mounted;
	return {
		button: container.querySelector("button")!,
		status: container.querySelector<HTMLElement>("[role=status]")!,
		answer: () => {
			container.querySelector<HTMLInputElement>("input")!.value = "token";
		},
	};
}

test("holds a form sent early and sends it once, with its button, when the widget answers", async () => {
	let { button, status, answer } = mountForm();
	expect(status.hidden).toBe(true);

	await userEvent.click(button);
	await userEvent.click(button);
	await expect.poll(() => status.innerText).toBe(MESSAGE);
	expect(sent).toEqual([]);

	answer();

	await expect.poll(() => sent).toEqual(["Continue"]);
	expect(status.hidden).toBe(true);
});

test("sends a form the widget already answered at once", async () => {
	let { button, answer } = mountForm();
	answer();

	await userEvent.click(button);

	expect(sent).toEqual(["Continue"]);
});

test("sends the form when Cloudflare's script never ran, for the server to explain", async () => {
	delete window.turnstile;
	let { button } = mountForm();

	await userEvent.click(button);

	expect(sent).toEqual(["Continue"]);
});
