/**
 * Browser tests for the username field: the answer follows the name being typed, one check
 * runs per pause, and a check with no answer leaves the field as it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { http, HttpResponse } from "msw";
import { setupWorker } from "msw/browser";
import { render } from "remix/component/test";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import { UsernameField } from "~/resources/components/username-field";

const CHECK_HREF = "/usernames/availability";

let asked: Array<string | null> = [];
let result: RenderResult | undefined;

let worker = setupWorker(
	http.get(CHECK_HREF, ({ request }) => {
		let username = new URL(request.url).searchParams.get("username");
		asked.push(username);
		if (username === "broken") return new HttpResponse(null, { status: 500 });
		return HttpResponse.json({ available: username !== "taken" });
	}),
);

beforeAll(() => worker.start({ quiet: true, onUnhandledRequest: "bypass" }));
beforeEach(() => void (asked = []));
afterEach(() => result?.cleanup());
afterAll(() => worker.stop());

/** Mounts the field for someone whose username is `jane`. */
function mount(error: string | null = null, description?: string) {
	result = render(
		<UsernameField
			label="Username"
			description={description}
			placeholder="jane"
			value=""
			current="jane"
			checkHref={CHECK_HREF}
			required={false}
			autoComplete="off"
			labels={{
				available: "That username is available.",
				taken: "Already taken.",
				invalid: "Letters only.",
			}}
			error={error}
			focusOnLoad={false}
		/>,
	);
	let container = result.container;
	return { container, input: container.querySelector("input")! };
}

/** What a screen reader is told. */
function announced(container: HTMLElement) {
	return container.querySelector("[role=status]")?.textContent;
}

describe("UsernameField", () => {
	test("says a free name is available", async () => {
		let { container, input } = mount();

		await userEvent.fill(input, " ada ");

		await expect.poll(() => announced(container)).toBe("That username is available.");
		expect(asked).toEqual(["ada"]);
		expect(input.getAttribute("aria-invalid")).not.toBe("true");
	});

	test("marks a taken name, and clears the mark as soon as it changes", async () => {
		let { container, input } = mount();

		await userEvent.fill(input, "taken");
		await expect.poll(() => announced(container)).toBe("Already taken.");
		expect(input.getAttribute("aria-invalid")).toBe("true");

		await userEvent.type(input, "2");
		await expect.poll(() => announced(container)).toBe("");
		await expect.poll(() => announced(container)).toBe("That username is available.");
		expect(input.value).toBe("taken2");
	});

	test("keeps its description linked to the input while a name is available", async () => {
		let { container, input } = mount(null, "A name only you have.");

		await userEvent.fill(input, "ada");
		await expect.poll(() => announced(container)).toBe("That username is available.");

		let described = document.getElementById(input.getAttribute("aria-describedby")!);
		expect(described?.textContent).toBe("A name only you have.");
		let ids = [...container.querySelectorAll("[id]")].map((element) => element.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	test("checks once after a burst of typing", async () => {
		let { container, input } = mount();

		await userEvent.type(input, "lovelace");

		await expect.poll(() => announced(container)).toBe("That username is available.");
		expect(asked).toEqual(["lovelace"]);
	});

	test("asks nothing about a blank name or the person's own", async () => {
		let { container, input } = mount("Enter a username.");
		await userEvent.fill(input, "jane");
		await userEvent.fill(input, "");
		await new Promise((resolve) => setTimeout(resolve, 600));

		expect(asked).toEqual([]);
		expect(announced(container)).toBe("");
		expect(container.textContent).not.toContain("Enter a username.");
	});

	test("stays quiet when the check fails", async () => {
		let { container, input } = mount();

		await userEvent.fill(input, "broken");
		await expect.poll(() => asked).toEqual(["broken"]);

		expect(announced(container)).toBe("");
		expect(input.getAttribute("aria-invalid")).not.toBe("true");
	});

	test("says a name cannot be used without asking the server, and checks it in lowercase", async () => {
		let { container, input } = mount();

		await userEvent.fill(input, "ada/lovelace");
		await expect.poll(() => announced(container)).toBe("Letters only.");
		expect(input.getAttribute("aria-invalid")).toBe("true");
		expect(asked).toEqual([]);

		await userEvent.fill(input, "Ada");
		await expect.poll(() => announced(container)).toBe("That username is available.");
		expect(asked).toEqual(["ada"]);
	});
});
