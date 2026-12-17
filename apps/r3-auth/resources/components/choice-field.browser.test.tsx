/**
 * Browser tests for a field answered from a long list: it is searched by either name, only an
 * entry of the list is ever sent, and its flag and choice show while nobody is searching.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import { localeChoices } from "~/app/services/regional-preferences";
import { ChoiceField } from "~/resources/components/choice-field";

let result: RenderResult | undefined;

beforeEach(() => {
	result = render(
		<form>
			<ChoiceField
				name="locale"
				label="Language"
				description="Apps can use it for you."
				value="es-AR"
				none="Let each app decide"
				empty="Nothing matches"
				options={localeChoices("en")}
				error={null}
			/>
		</form>,
	);
});

afterEach(() => result?.cleanup());

/** The search field, once the island has taken the list's place. */
async function search(): Promise<HTMLInputElement> {
	await expect.poll(() => document.querySelector("#locale-choice-search")).not.toBeNull();
	return document.querySelector<HTMLInputElement>("#locale-choice-search")!;
}

/** The names the open list shows. */
function shown(): string[] {
	let rows = document.querySelectorAll<HTMLElement>("#locale-choice-search-listbox [role=option]");
	return [...rows].map((row) => row.dataset.label ?? "");
}

/** The choice the form would post. */
function posted(): FormDataEntryValue[] {
	return new FormData(document.querySelector("form")!).getAll("locale");
}

describe("ChoiceField", () => {
	test("shows the choice with its flag, under its caption", async () => {
		let field = await search();

		expect(field.value).toBe("🇦🇷 Español (Argentina)");
		expect(document.querySelector("label")?.htmlFor).toBe(field.id);
		expect(getComputedStyle(document.querySelector<HTMLElement>("select")!).display).toBe("none");
		expect(posted()).toEqual(["es-AR"]);
	});

	test.each(["日本", "japan"])("finds a language by typing %s", async (typed) => {
		let field = await search();
		await userEvent.click(field);
		await userEvent.fill(field, typed);
		expect(shown()).toEqual(["日本語"]);

		await userEvent.keyboard("{ArrowDown}{Enter}");
		expect(posted()).toEqual(["ja"]);
		expect(field.value).toBe("🇯🇵 日本語");
	});

	test("opens on the whole list, and goes back to the choice after a search left unfinished", async () => {
		let field = await search();
		await userEvent.click(field);
		expect(shown().length).toBe(document.querySelectorAll("select option").length);

		await userEvent.fill(field, "klingon");
		expect(shown()).toEqual([]);
		await userEvent.keyboard("{Tab}");

		expect(field.value).toBe("🇦🇷 Español (Argentina)");
		expect(posted()).toEqual(["es-AR"]);
	});

	test("can be cleared by choosing to let each app decide", async () => {
		let field = await search();
		await userEvent.click(field);
		await userEvent.fill(field, "let each");
		await userEvent.keyboard("{ArrowDown}{Enter}");

		expect(posted()).toEqual([""]);
	});
});
