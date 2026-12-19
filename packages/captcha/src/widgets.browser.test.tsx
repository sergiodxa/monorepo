/**
 * Tests the CAPTCHA mounts in a real document: each draws its provider's widget into a
 * container left empty, including one a frame swapped in after the page loaded, leaves a
 * container the provider already drew alone, and loads the provider's script once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { Frame } from "@remix-run/component";
import { renderToString } from "@remix-run/component/server";
import { render } from "@remix-run/component/test";
import { http, HttpResponse } from "msw";
import { setupWorker } from "msw/browser";
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from "vitest";

import { HCaptchaMount } from "./hcaptcha-ui.js";
import { ReCaptchaMount } from "./recaptcha-ui.js";
import { TurnstileMount, TurnstileWidget } from "./turnstile-ui.js";

/** Answers the provider scripts, so no test reaches the network. */
const WORKER = setupWorker(
	http.get("https://challenges.cloudflare.com/turnstile/v0/api.js", () =>
		HttpResponse.text("", { headers: { "content-type": "text/javascript" } }),
	),
	http.get("https://js.hcaptcha.com/1/api.js", () => HttpResponse.error()),
);

/** The globals a provider script would define, cleared after every test. */
const GLOBALS = ["turnstile", "hcaptcha", "grecaptcha"];

let mounted: RenderResult | undefined;

/** A provider's API stand-in that records what each widget asked it to draw. */
function stubProvider(global: string) {
	let api = { render: vi.fn(() => `${global}-1`), remove: vi.fn() };
	Reflect.set(window, global, api);
	return api;
}

/** Resolves once every queued task and microtask has run, so a mount's `then` settled. */
async function settle(): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve, 0));
}

/** The provider script the mounts added to `<head>`, matched by its URL's start. */
function injected(prefix: string): HTMLScriptElement | undefined {
	return Array.from(document.head.querySelectorAll("script")).find((script) =>
		script.src.startsWith(prefix),
	);
}

beforeAll(async () => {
	await WORKER.start({ quiet: true, onUnhandledRequest: "bypass" });
});

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	for (let global of GLOBALS) Reflect.deleteProperty(window, global);
});

afterAll(() => {
	WORKER.stop();
});

describe("TurnstileMount", () => {
	test("draws an empty container with each option, leaving unset ones out", async () => {
		let turnstile = stubProvider("turnstile");

		mounted = render(
			<form>
				<TurnstileMount siteKey="key" action="sign-up" theme="dark" field="challenge" />
			</form>,
		);
		await settle();

		expect(turnstile.render).toHaveBeenCalledWith(mounted.$(".cf-turnstile"), {
			sitekey: "key",
			action: "sign-up",
			theme: "dark",
			"response-field-name": "challenge",
		});
	});

	test("leaves a container Cloudflare's script already drew, and removes it by element", async () => {
		let turnstile = stubProvider("turnstile");

		mounted = render(<TurnstileMount siteKey="key" />);
		let container = mounted.$(".cf-turnstile");
		container?.append(document.createElement("iframe"));
		await settle();
		mounted.cleanup();
		mounted = undefined;

		expect(turnstile.render).not.toHaveBeenCalled();
		expect(turnstile.remove).toHaveBeenCalledWith(container);
	});

	test("draws a widget that arrives in a frame after the page loaded", async () => {
		let turnstile = stubProvider("turnstile");
		let html = await renderToString(
			<form>
				<TurnstileWidget siteKey="framed" nonce="n" />
			</form>,
		);

		mounted = render(<Frame src="/sign-up" />, {
			frameInit: { resolveFrame: async () => html, loadModule: () => TurnstileMount },
		});
		await vi.waitFor(() => expect(turnstile.render).toHaveBeenCalledTimes(1));

		expect(turnstile.render).toHaveBeenCalledWith(mounted.$("form .cf-turnstile"), {
			sitekey: "framed",
		});
	});

	test("loads Cloudflare's script once, in explicit mode, under the page's nonce", async () => {
		let pageScript = document.createElement("script");
		pageScript.setAttribute("nonce", "page-nonce");
		document.head.append(pageScript);

		mounted = render(
			<>
				<TurnstileMount siteKey="one" />
				<TurnstileMount siteKey="two" />
			</>,
		);

		await vi.waitFor(() => expect(injected("https://challenges.cloudflare.com/")).toBeDefined());
		let script = injected("https://challenges.cloudflare.com/");
		let url = new URL(script?.src ?? "");
		expect(url.searchParams.get("render")).toBe("explicit");
		expect(url.searchParams.get("onload")).toBe("__sdxcTurnstileReady");
		expect(script?.nonce).toBe("page-nonce");
		expect(document.head.querySelectorAll('script[src^="https://challenges"]')).toHaveLength(1);

		let turnstile = stubProvider("turnstile");
		Reflect.get(window, "__sdxcTurnstileReady")();
		await settle();

		expect(turnstile.render).toHaveBeenCalledTimes(2);
		script?.remove();
		pageScript.remove();
	});
});

describe("HCaptchaMount", () => {
	test("draws the widget with its tab index, and removes it by id", async () => {
		let hcaptcha = stubProvider("hcaptcha");

		mounted = render(<HCaptchaMount siteKey="key" size="compact" tabIndex={0} />);
		await settle();
		let container = mounted.$(".h-captcha");
		mounted.cleanup();
		mounted = undefined;

		expect(hcaptcha.render).toHaveBeenCalledWith(container, {
			sitekey: "key",
			size: "compact",
			tabindex: 0,
		});
		expect(hcaptcha.remove).toHaveBeenCalledWith("hcaptcha-1");
	});

	test("draws nothing when the script fails, and a later widget tries again", async () => {
		let append = vi.spyOn(document.head, "append");
		/** The hCaptcha scripts the mounts added to `<head>`, in order. */
		function added(): HTMLScriptElement[] {
			return append.mock.calls
				.flat()
				.filter((node): node is HTMLScriptElement => node instanceof HTMLScriptElement)
				.filter((script) => script.src.startsWith("https://js.hcaptcha.com/"));
		}

		mounted = render(<HCaptchaMount siteKey="key" language="es" />);
		await vi.waitFor(() => expect(added()).toHaveLength(1));
		await vi.waitFor(() => expect(added()[0]?.isConnected).toBe(false));
		mounted.cleanup();

		mounted = render(<HCaptchaMount siteKey="key" language="es" />);
		await vi.waitFor(() => expect(added()).toHaveLength(2));

		expect(new URL(added()[1]?.src ?? "").searchParams.get("hl")).toBe("es");
		append.mockRestore();
	});
});

describe("ReCaptchaMount", () => {
	test("draws the checkbox into an empty container", async () => {
		let grecaptcha = { render: vi.fn(() => 0) };
		Reflect.set(window, "grecaptcha", grecaptcha);

		mounted = render(<ReCaptchaMount siteKey="key" theme="dark" />);
		await settle();

		expect(grecaptcha.render).toHaveBeenCalledWith(mounted.$(".g-recaptcha"), {
			sitekey: "key",
			theme: "dark",
		});
	});
});
