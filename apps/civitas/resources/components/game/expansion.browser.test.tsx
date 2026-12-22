/**
 * The inspector's expansion line: a button to grow a first stage into its full works, the
 * date while it grows, and nothing for a building the player cannot expand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";

import type { Building } from "~/app/services/simulation/types";

import { Expansion } from "./expansion";
import { localeFor } from "./language";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

/** An operating first stage of the estuary works, owned by the player's treasury. */
const FIRST_STAGE: Building = {
	id: "b-1",
	type: "estuaryWorksFirstStage",
	x: 10,
	y: 10,
	width: 30,
	height: 30,
	owner: "treasury",
	status: "operating",
	network: 1,
	connected: true,
	service: { electricity: 1, water: 1 },
	residents: 0,
	workers: 40,
};

/** The text and form `building` renders under the inspector, in Spanish. */
function shown(building: Building, owned = true) {
	result = render(<Expansion building={building} owned={owned} locale={localeFor("es")} />);
	return result.container;
}

describe("expansion", () => {
	test("offers to grow an operating first stage into the full works, with how long it takes", () => {
		let container = shown(FIRST_STAGE);
		let form = container.querySelector("form[data-expansion]")!;
		expect(new FormData(form as HTMLFormElement).get("to")).toBe("estuaryWorks");
		expect(new FormData(form as HTMLFormElement).get("building")).toBe("b-1");
		expect(form.textContent).toContain("Ampliar:");
		expect(form.textContent).toContain("Tarda 2 años; sigue funcionando mientras tanto");
	});

	test("shows what it grows into and when while it expands, with no button", () => {
		let container = shown({ ...FIRST_STAGE, expanding: "estuaryWorks", completesAt: 800_000 });
		expect(container.querySelector("form")).toBeNull();
		expect(container.querySelector("[data-expanding]")!.textContent).toMatch(
			/^Ampliándose a .+, lista el /,
		);
	});

	test("offers nothing for another government's works, one being built, or a type with no expansion", () => {
		expect(shown(FIRST_STAGE, false).textContent).toBe("");
		result!.cleanup();
		expect(shown({ ...FIRST_STAGE, status: "construction" }).textContent).toBe("");
		result!.cleanup();
		expect(shown({ ...FIRST_STAGE, type: "estuaryPlantSmall" }).textContent).toBe("");
	});
});
