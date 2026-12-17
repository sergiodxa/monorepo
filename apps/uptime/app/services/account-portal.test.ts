/**
 * Tests for the link to a person's account at the identity provider: which address it is, and
 * that it names this app, the page to open and the way back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, describe, expect, test, vi } from "vitest";

let env: Record<string, unknown> = { CLIENT_ID: "client-1" };

vi.doMock("cloudflare:workers", () => ({ env, waitUntil: () => {} }));

let { accountPortalUrl } = await import("./account-portal");

const PAGE = new URL("https://uptime.example.com/app/acme/account?tab=me&x=1");

beforeEach(() => void delete env.LOCAL_AUTH_ORIGIN);

describe("accountPortalUrl", () => {
	test("opens the profile at the provider, naming the app and the way back", () => {
		let url = new URL(accountPortalUrl(PAGE));

		expect(url.origin + url.pathname).toBe("https://auth.sergiodxa.com/portal");
		expect(Object.fromEntries(url.searchParams)).toEqual({
			client_id: "client-1",
			page: "profile",
			return_to: PAGE.href,
		});
	});

	test("opens the page it is asked for", () => {
		expect(new URL(accountPortalUrl(PAGE, "password")).searchParams.get("page")).toBe("password");
	});

	test("follows a provider running on this machine", () => {
		env.LOCAL_AUTH_ORIGIN = "http://localhost:3002";
		expect(new URL(accountPortalUrl(PAGE)).origin).toBe("http://localhost:3002");
	});
});
