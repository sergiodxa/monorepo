/**
 * The city's bus lines under the bus panel in a real browser: in number order by their label,
 * with riders and fleet, an edit button per line, and a removal behind a confirmation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import type { BusLine } from "~/app/services/simulation/types";

import { BusLinesList } from "./bus-lines-list";
import { localeFor } from "./language";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

/** A line with the given id, number, name and figures. */
function line(id: string, number: number, extra: Partial<BusLine> = {}): BusLine {
	return {
		id,
		number,
		operator: "g-city",
		depot: "b-depot",
		waypoints: ["rn-1", "rn-2"],
		route: ["rs-1"],
		stops: ["rn-1", "rn-2"],
		frequency: 6,
		fleet: 3,
		ridersPerDay: 1200,
		lastMonth: { crew: 0, fuel: 0, maintenance: 0, renewal: 0, fares: 0 },
		load: "fine",
		...extra,
	};
}

test("lists the lines in number order, each with its figures and an edit button", () => {
	result = render(
		<BusLinesList
			locale={localeFor("es")}
			lines={{
				"tl-10": line("tl-10", 10, { fleet: 1, ridersPerDay: 0 }),
				"tl-2": line("tl-2", 2, { name: "Centro" }),
			}}
		/>,
	);
	let rows = [...result.container.querySelectorAll("[data-bus-line]")];
	expect(rows.map((row) => row.getAttribute("data-bus-line"))).toEqual(["tl-2", "tl-10"]);
	expect(rows[0]!.querySelector("strong")?.textContent).toBe("2 - Centro");
	expect(rows[0]!.textContent).toContain("1.200 pasajeros por día · 3 colectivos");
	expect(rows[1]!.textContent).toContain("0 pasajeros por día · 1 colectivo");
	expect(rows[0]!.querySelector("[data-edit-line]")?.getAttribute("data-edit-line")).toBe("tl-2");
});

test("asks before removing a line, saying its buses are sold", async () => {
	result = render(<BusLinesList locale={localeFor("es")} lines={{ "tl-2": line("tl-2", 2) }} />);
	let remove = result.container.querySelector<HTMLButtonElement>("[data-remove-line]")!;
	expect(remove.checkVisibility()).toBe(false);
	await userEvent.click(result.container.querySelector("summary")!);
	expect(remove.checkVisibility()).toBe(true);
	expect(remove.textContent).toBe("Quitar la línea 2");
	expect(result.container.querySelector("details")!.textContent).toContain(
		"Sus colectivos se venden a un cuarto de su precio",
	);
});

test("shows nothing while the city has no lines", () => {
	result = render(<BusLinesList locale={localeFor("es")} lines={{}} />);
	expect(result.container.querySelector("[data-bus-lines]")).toBeNull();
});

test("names what removing a line gets back once the engine has priced it", () => {
	result = render(
		<BusLinesList
			locale={localeFor("es")}
			lines={{ "tl-2": line("tl-2", 2), "tl-3": line("tl-3", 3) }}
			refunds={{ "tl-2": 13_500_000 }}
		/>,
	);
	let [priced, unpriced] = [...result.container.querySelectorAll("[data-remove-warning]")];
	expect(priced?.textContent?.replace(/\s/g, " ")).toBe(
		"Sus colectivos se venden por $ 135.000 y los pasajeros vuelven al auto.",
	);
	expect(unpriced?.textContent).toContain("a un cuarto de su precio");
	expect(
		result.container.querySelector("[data-remove-summary]")?.getAttribute("data-remove-summary"),
	).toBe("tl-2");
});
