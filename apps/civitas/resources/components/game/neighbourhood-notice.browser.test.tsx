/**
 * The neighbourhood notice in a real browser: it names up to three neighbourhoods founded together, its
 * rename disclosure submits the engine's rename command, and it stays up until a month turns,
 * the player renames or dismisses it, or newer neighbourhoods replace it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { css, on } from "remix/component";
import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import type { WorldChange } from "~/app/services/simulation/changes";
import type { Command } from "~/app/services/simulation/commands";
import type { Neighbourhood } from "~/app/services/simulation/neighbourhoods";

import { hudTheme } from "./hud";
import { localeFor } from "./language";
import { NeighbourhoodNotice, announced, readRename } from "./neighbourhood-notice";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

/** A city-named neighbourhood. */
function named(id: string, name: string): Neighbourhood {
	return { id, name, anchor: { x: 1, y: 1 }, feature: null, namedBy: "city", founded: 0 };
}

/** A neighbourhood change of `event`. */
function change(event: "founded" | "renamed", id: string): WorldChange {
	return { type: "neighbourhood", event, neighbourhood: named(id, id) };
}

/** Renders the notice and returns the commands its form sends, as the game would read them. */
function show(founded: Neighbourhood[]) {
	let sent: Command[] = [];
	result = render(
		<div
			mix={[
				hudTheme(),
				css({ padding: "1rem" }),
				on("submit", (event) => {
					event.preventDefault();
					let command = readRename(new FormData(event.target as HTMLFormElement), "a-city");
					if (command !== null) sent.push(command);
				}),
			]}
		>
			<NeighbourhoodNotice founded={founded} locale={localeFor("es")} />
		</div>,
	);
	return sent;
}

/** The one element `selector` names, failing the test when it is missing. */
function one<T extends Element = HTMLElement>(selector: string) {
	let element = document.querySelector<T>(selector);
	if (element === null) throw new Error(`Nothing matches ${selector}`);
	return element;
}

describe("NeighbourhoodNotice", () => {
	test("names one neighbourhood and renames it from the form", async () => {
		let sent = show([named("nb-1", "Los Tilos")]);
		expect(one("[data-neighbourhood-notice]").textContent).toContain("Nuevo barrio: Los Tilos");
		await userEvent.click(one("[data-neighbourhood-notice] summary"));
		let field = one<HTMLInputElement>("input[name=name]");
		expect(field.value).toBe("Los Tilos");
		await userEvent.clear(field);
		await userEvent.type(field, "Barrio Norte");
		await userEvent.click(one("[data-neighbourhood-notice] button[type=submit]"));
		expect(sent).toEqual([
			{
				type: "rename-neighbourhood",
				actor: "a-city",
				neighbourhood: "nb-1",
				name: "Barrio Norte",
			},
		]);
	});

	test("lists several founded together and picks which to rename", async () => {
		let sent = show([named("nb-1", "Los Tilos"), named("nb-2", "Villa Arrieta")]);
		expect(one("[data-neighbourhood-notice]").textContent).toContain(
			"Nuevos barrios: Los Tilos y Villa Arrieta",
		);
		await userEvent.click(one("[data-neighbourhood-notice] summary"));
		await userEvent.selectOptions(one("select[name=neighbourhood]"), "nb-2");
		await userEvent.type(one<HTMLInputElement>("input[name=name]"), "La Loma");
		await userEvent.click(one("[data-neighbourhood-notice] button[type=submit]"));
		expect(sent).toEqual([
			{ type: "rename-neighbourhood", actor: "a-city", neighbourhood: "nb-2", name: "La Loma" },
		]);
	});

	test("a city that names dozens at once names three, counts the rest, and renames any", async () => {
		let founded = Array.from({ length: 86 }, (_, index) => named(`nb-${index}`, `Barrio ${index}`));
		let sent = show(founded);
		let line = one("[data-neighbourhood-notice] > span").textContent;
		expect(line).toBe("Nuevos barrios: Barrio 0, Barrio 1, Barrio 2 y 83 más");
		await userEvent.click(one("[data-neighbourhood-notice] summary"));
		expect(document.querySelectorAll("select[name=neighbourhood] option")).toHaveLength(86);
		await userEvent.selectOptions(one("select[name=neighbourhood]"), "nb-85");
		await userEvent.type(one<HTMLInputElement>("input[name=name]"), "La Loma");
		await userEvent.click(one("[data-neighbourhood-notice] button[type=submit]"));
		expect(sent).toEqual([
			{ type: "rename-neighbourhood", actor: "a-city", neighbourhood: "nb-85", name: "La Loma" },
		]);
	});
});

describe("announced", () => {
	test("replaces the notice with newer foundings and drops renamed ones", () => {
		expect(announced(["nb-1"], [change("founded", "nb-2")], false, false)).toEqual(["nb-2"]);
		expect(announced(["nb-1", "nb-2"], [change("renamed", "nb-1")], false, false)).toEqual([
			"nb-2",
		]);
	});

	test("goes when a month turns, unless the player is renaming", () => {
		expect(announced(["nb-1"], [], true, false)).toEqual([]);
		expect(announced(["nb-1"], [], true, true)).toEqual(["nb-1"]);
		expect(announced(["nb-1"], [], false, false)).toEqual(["nb-1"]);
	});
});
