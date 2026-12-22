/**
 * The new-city window in a real browser: its starts and modes are picture cards around native
 * radios, picking a mode resets the advanced fields, and the found button stays on screen while
 * the advanced settings make the body scroll on a short window. Those settings fold by group,
 * each saying how many of its settings differ from the mode.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { hudTheme } from "./hud";
import { localeFor } from "./language";
import { NewCityDialog } from "./new-city-dialog";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

/** Opens the window at `width`×`height`, as the game does when there is no city yet. */
async function open(width: number, height: number, replacing = false) {
	await page.viewport(width, height);
	result = render(
		<div mix={hudTheme()}>
			<NewCityDialog id="new-city" locale={localeFor("es")} replacing={replacing} />
		</div>,
	);
	let dialog = document.querySelector<HTMLDialogElement>("#new-city");
	if (dialog === null) throw new Error("The new-city dialog did not render");
	dialog.showModal();
	return dialog;
}

/** The one element `selector` names, failing the test when it is missing. */
function one<T extends Element = HTMLElement>(selector: string) {
	let element = document.querySelector<T>(selector);
	if (element === null) throw new Error(`Nothing matches ${selector}`);
	return element;
}

describe("NewCityDialog", () => {
	test("draws each start and mode as a card with its pitch", async () => {
		await open(1280, 900);
		expect(document.querySelectorAll("[data-start]")).toHaveLength(2);
		expect(document.querySelectorAll("[data-preset]")).toHaveLength(3);
		let built = one("[data-start=buenos-aires]");
		expect(built.textContent).toContain("Una ciudad chica que ya funciona, tras dos años.");
		expect(built.querySelectorAll("svg").length).toBeGreaterThan(1);
		expect(one<HTMLInputElement>("[data-start=empty] input").checked).toBe(true);
		expect(one<HTMLInputElement>("[data-preset=realistic] input").checked).toBe(true);
	});

	test("picks a card from a click anywhere on it", async () => {
		await open(1280, 900);
		await userEvent.click(one("[data-preset=sandbox]"));
		expect(one<HTMLInputElement>("[data-preset=sandbox] input").checked).toBe(true);
		await expect.poll(() => one("[role=status]").textContent).toContain("Libre");
	});

	test("keeps the found button on screen while the advanced settings scroll", async () => {
		let dialog = await open(1024, 560, true);
		await userEvent.click(one("[data-new-city-body] summary"));
		let body = one("[data-new-city-body]");
		await expect.poll(() => body.scrollHeight > body.clientHeight).toBe(true);
		let found = one<HTMLButtonElement>("[data-new-city-footer] button[type=submit]");
		let box = found.getBoundingClientRect();
		expect(box.bottom).toBeLessThanOrEqual(dialog.getBoundingClientRect().bottom);
		expect(box.bottom).toBeLessThanOrEqual(window.innerHeight);
		expect(found.textContent).toContain("Reemplazar la ciudad");
	});

	test("folds the advanced settings by group, every recent setting in Spanish", async () => {
		await open(1280, 900);
		await userEvent.click(one("[data-new-city-body] summary"));
		let groups = [...document.querySelectorAll<HTMLDetailsElement>("[data-setting-group]")];
		expect(groups.length).toBeGreaterThan(5);
		expect(groups.every((group) => !group.open)).toBe(true);
		for (let [key, label] of [
			["missingServices", "Un pueblo sin escuelas ni salud"],
			["exposureCare", "El aire sucio y el ruido enferman"],
			["wages", "Salarios"],
			["vacancyRents", "Alquileres con viviendas vacías"],
			["streetsOpinion", "Los vecinos juzgan las calles"],
			["generationFuel", "Generadores diésel"],
			["wear", "Desgaste de calles y edificios"],
		]) {
			let field = one(`[name=${key}]`);
			expect(field.closest("[data-setting-group]")?.textContent, key).toContain(label);
		}
	});

	test("counts on a group how many of its settings differ from the mode", async () => {
		await open(1280, 900);
		await userEvent.click(one("[data-new-city-body] summary"));
		let economy = one<HTMLDetailsElement>("[data-setting-group=economy]");
		await userEvent.click(economy.querySelector("summary")!);
		await userEvent.selectOptions(one("select[name=wages]"), "flat");
		await expect
			.poll(() => one("[data-setting-group=economy] summary").textContent)
			.toContain("1 cambio");
		expect(one("[data-setting-group=land] summary").textContent).not.toContain("cambio");
		expect(one<HTMLDetailsElement>("[data-setting-group=economy]").open).toBe(true);
	});
});
