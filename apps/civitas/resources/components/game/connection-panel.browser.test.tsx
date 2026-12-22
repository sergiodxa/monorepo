/**
 * The connection panel says a placed source stands apart, what joining it lays and costs, and
 * offers to connect it, build it alone or step back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import { connectionLine, ConnectionPanel } from "./connection-panel";
import { localeFor } from "./language";

const SPANISH = localeFor("es");

let result: ReturnType<typeof render> | null = null;

afterEach(() => {
	result?.cleanup();
	result = null;
});

test("names every line it lays, its length and its cost", () => {
	let offer = { networks: ["electricity", "water"] as const, length: 3_250, cost: 14_700_000 };
	expect(connectionLine(SPANISH, { ...offer, networks: [...offer.networks] })).toMatch(
		/^Conectarla tiende una línea eléctrica y un caño de agua de 3,3 km por \$\s147\.000$/,
	);
});

test("offers to connect, to build alone, or to cancel", () => {
	result = render(
		<ConnectionPanel
			offer={{ networks: ["water"], length: 800, cost: 2_000_000 }}
			total={32_000}
			locale={SPANISH}
		/>,
	);
	let panel = result.container.querySelector("[data-connection-panel]")!;
	expect(panel.querySelector("strong")!.textContent).toBe(
		"Ningún caño ni línea de la ciudad llega acá",
	);
	expect(panel.querySelector("[data-connection-total]")!.textContent).toMatch(
		/^Con la conexión cuesta \$\s32\.000 en total$/,
	);
	expect(
		[...panel.querySelectorAll<HTMLButtonElement>("button")].map((button) => [
			button.value,
			button.textContent,
		]),
	).toEqual([
		["connect", "Conectar y construir"],
		["alone", "Construir sin conectar"],
		["cancel", "Cancelar"],
	]);
});
