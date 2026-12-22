/**
 * Browser tests for where the enrol button says why there is no passkey: in the page's notice, so
 * the button keeps its size and place.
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

test.each([true, false])("says why in the page's notice, with fill %s", async (fill) => {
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
	let { container } = result;
	let form = container.querySelector("form")!;
	let height = form.offsetHeight;
	container.querySelector("button")?.click();

	await vi.waitFor(() => expect(container.querySelectorAll("[role=alert]")).toHaveLength(1));
	let alert = container.querySelector("[role=alert]");
	expect(alert?.textContent).toBe("Not here.");
	expect(form.contains(alert)).toBe(false);
	expect(form.offsetHeight).toBe(height);
});
