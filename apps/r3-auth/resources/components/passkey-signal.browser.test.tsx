/**
 * Browser tests for the passkey signal: each message makes its own call, one a later page brings
 * is sent too, and a browser without the calls, or one that refuses them, carries on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";
import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { PasskeySignalMessage } from "~/resources/components/passkey-signal";

import { PasskeySignal } from "~/resources/components/passkey-signal";

/** The three calls, in the order the tests read them. */
const CALLS = [
	"signalAllAcceptedCredentials",
	"signalCurrentUserDetails",
	"signalUnknownCredential",
] as const;

/** The list for one person's two passkeys. */
const ACCEPTED: PasskeySignalMessage = {
	kind: "accepted",
	rpId: "localhost",
	userId: "dXNlcg",
	credentialIds: ["cGhvbmU", "bGFwdG9w"],
};

let result: RenderResult | undefined;
let sent: [string, unknown][];
let update: () => Promise<unknown>;
let message: PasskeySignalMessage;

/** A page that keeps the island mounted while its message changes. */
function Page(handle: Handle) {
	update = () => handle.update();
	return () => <PasskeySignal message={message} />;
}

/** Mounts the island with its first message. */
function mount(first: PasskeySignalMessage) {
	message = first;
	result = render(<Page />);
}

beforeEach(() => {
	sent = [];
	let calls = CALLS.map((call) => [
		call,
		async (options: unknown) => void sent.push([call, options]),
	]);
	vi.stubGlobal("PublicKeyCredential", Object.fromEntries(calls));
});

afterEach(() => {
	result?.cleanup();
	vi.unstubAllGlobals();
});

describe("PasskeySignal", () => {
	test("lists the passkeys that still work", async () => {
		mount(ACCEPTED);

		await vi.waitFor(() => expect(sent).toHaveLength(1));
		expect(sent[0]).toEqual([
			"signalAllAcceptedCredentials",
			{
				rpId: "localhost",
				userId: "dXNlcg",
				allAcceptedCredentialIds: ["cGhvbmU", "bGFwdG9w"],
			},
		]);
	});

	test("gives the current name", async () => {
		let details = {
			rpId: "localhost",
			userId: "dXNlcg",
			name: "jane@example.com",
			displayName: "Jane",
		};
		mount({ kind: "details", ...details });

		await vi.waitFor(() => expect(sent).toEqual([["signalCurrentUserDetails", details]]));
	});

	test("names a passkey to forget", async () => {
		mount({ kind: "unknown", rpId: "localhost", credentialId: "c3RyYW5nZXI" });

		await vi.waitFor(() =>
			expect(sent).toEqual([
				["signalUnknownCredential", { rpId: "localhost", credentialId: "c3RyYW5nZXI" }],
			]),
		);
	});

	test("sends a changed list while it stays on the page, and the same one only once", async () => {
		mount(ACCEPTED);
		await vi.waitFor(() => expect(sent).toHaveLength(1));

		await update();
		message = { ...ACCEPTED, credentialIds: ["bGFwdG9w"] };
		await update();

		await vi.waitFor(() => expect(sent).toHaveLength(2));
		expect(sent[1]?.[1]).toMatchObject({ allAcceptedCredentialIds: ["bGFwdG9w"] });
	});

	test("carries on when the browser refuses the call", async () => {
		let refuse = vi.fn(async () => {
			throw new DOMException("No", "SecurityError");
		});
		vi.stubGlobal("PublicKeyCredential", { signalAllAcceptedCredentials: refuse });
		mount(ACCEPTED);

		await vi.waitFor(() => expect(refuse).toHaveBeenCalledOnce());
	});

	test.each(["signal calls", "passkeys"])("carries on in a browser with no %s", async (missing) => {
		vi.stubGlobal("PublicKeyCredential", missing === "passkeys" ? undefined : {});
		mount(ACCEPTED);
		await update();

		expect(sent).toEqual([]);
	});
});
