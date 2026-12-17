/**
 * Browser tests for the sign-in card's passkey notice: nothing shows until there is a reason, the
 * server's shows at once, and a prompt that fails in the browser takes its place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test, vi } from "vitest";

import {
	PASSKEY_FAILED_EVENT,
	PasskeyFailedEvent,
	PasskeyNotice,
} from "~/resources/components/passkey-notice";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

/** What the notice says, or `null` while there is none. */
function notice() {
	return result?.container.querySelector("[role=alert]")?.textContent ?? null;
}

test("shows the server's refusal, and nothing without one", () => {
	result = render(<PasskeyNotice error={null} />);
	expect(notice()).toBeNull();
	result.cleanup();

	result = render(<PasskeyNotice error="Refused." />);
	expect(notice()).toBe("Refused.");
});

test("replaces it with the reason a prompt failed in the browser", async () => {
	result = render(<PasskeyNotice error="Refused." />);

	result.container.dispatchEvent(new PasskeyFailedEvent("The prompt closed."));

	await vi.waitFor(() => expect(notice()).toBe("The prompt closed."));
});

test("hears a failure reported by another copy of the module", async () => {
	result = render(<PasskeyNotice error={null} />);

	let event = new Event(PASSKEY_FAILED_EVENT, { bubbles: true });
	result.container.dispatchEvent(Object.assign(event, { reason: "The prompt closed." }));

	await vi.waitFor(() => expect(notice()).toBe("The prompt closed."));
});
