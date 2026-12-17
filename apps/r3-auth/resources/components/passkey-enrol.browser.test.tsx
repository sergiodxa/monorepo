/**
 * Browser tests for where the enrol button says why there is no passkey: under itself on a page
 * with other content, and through the page's notice where it fills the step.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test, vi } from "vitest";

import { PasskeyEnrol } from "~/resources/components/passkey-enrol";
import { PasskeyNotice } from "~/resources/components/passkey-notice";

let result: RenderResult | undefined;

afterEach(() => {
	result?.cleanup();
	vi.unstubAllGlobals();
});

/** Mounts the button under a notice, in a browser that cannot create passkeys, and presses it. */
function press(fill: boolean) {
	vi.stubGlobal("PublicKeyCredential", undefined);
	result = render(
		<>
			<PasskeyNotice error={null} />
			<PasskeyEnrol
				action="/enrol"
				options="{}"
				label="Add a passkey"
				unsupported="Not here."
				failed="Failed."
				fill={fill}
			/>
		</>,
	);
	result.container.querySelector("button")?.click();
	return result.container;
}

test.each([
	["through the notice when it fills the step", true],
	["under itself elsewhere", false],
])("says why once, %s", async (_, fill) => {
	let container = press(fill);

	await vi.waitFor(() => expect(container.querySelectorAll("[role=alert]")).toHaveLength(1));
	let alert = container.querySelector("[role=alert]");
	expect(alert?.textContent).toBe("Not here.");
	expect(alert?.closest("form") === null).toBe(fill);
});
