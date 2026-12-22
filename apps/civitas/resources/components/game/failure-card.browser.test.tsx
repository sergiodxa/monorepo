/**
 * The stopped engine's window in a real browser: it keeps a long error inside its width on a
 * phone, offers the last save, and when that save stops again on the same error offers the
 * player's own save or only a new city, always with a button that copies the details.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";

import type { EngineFailure } from "~/app/services/simulation/protocol";

import { FailureCard } from "./failure-card";
import { localeFor } from "./language";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

const SPANISH = localeFor("es");

const CRASH: EngineFailure = {
	code: "crashed",
	time: 1_000,
	detail: `TypeError: Cannot read properties of undefined (reading 'tonnes')\n    at ${"http://localhost:3014/app/services/simulation/waste.ts?import&t=1797981255971".repeat(3)}:812:33\n${"    at tick (engine.ts:1:1)\n".repeat(30)}`,
};

/** Renders the card in a phone-sized box, as it sits over the map. */
function show(props: { repeated?: boolean; save?: number | null; copied?: boolean } = {}) {
	result = render(
		<div style={{ position: "relative", inlineSize: "320px", blockSize: "640px" }}>
			<FailureCard
				locale={SPANISH}
				failure={CRASH}
				repeated={props.repeated ?? false}
				save={props.save ?? null}
				copied={props.copied ?? false}
				newCity="new-city"
			/>
		</div>,
	);
	return result.container.querySelector<HTMLElement>("[data-failure-card]")!;
}

test("keeps the text and a long trace inside the card on a phone", async () => {
	await page.viewport(375, 700);
	let card = show();
	card.querySelector("details")!.open = true;
	let edge = card.getBoundingClientRect().right;
	let text = card.querySelector("p")!;
	let trace = card.querySelector<HTMLElement>("[data-failure-detail]")!;

	expect(card.getBoundingClientRect().width).toBeLessThanOrEqual(320);
	expect(text.getBoundingClientRect().right).toBeLessThanOrEqual(edge);
	expect(trace.getBoundingClientRect().right).toBeLessThanOrEqual(edge);
	expect(trace.scrollWidth).toBeLessThanOrEqual(trace.clientWidth);
	expect(trace.scrollHeight).toBeGreaterThan(trace.clientHeight);
});

test("offers the last save and a button that copies the details", () => {
	let card = show();
	expect(card.querySelector("[data-failure='reload']")?.textContent).toBe(
		"Volver a cargar la última partida",
	);
	expect(card.querySelector("[data-failure='copy']")?.textContent).toBe("Copiar detalles");
	result!.cleanup();
	card = show({ copied: true });
	expect(card.querySelector("[data-failure='copy']")?.textContent).toBe("Copiados");
});

test("offers the player's own save when the last one stops again on the same error", () => {
	let card = show({ repeated: true, save: 500 });
	expect(card.querySelector("p")!.textContent).toContain(
		"La última partida guardada se vuelve a detener por el mismo error",
	);
	expect(card.querySelector("[data-failure='reload']")).toBeNull();
	expect(card.querySelector("[data-failure='load-save']")?.textContent).toBe(
		"Cargar la partida guardada",
	);
});

test("offers only a new city when no other save is kept", () => {
	let card = show({ repeated: true, save: null });
	expect(card.querySelector("[data-failure='reload']")).toBeNull();
	expect(card.querySelector("[data-failure='load-save']")).toBeNull();
	expect(card.querySelector('[commandfor="new-city"]')?.textContent).toBe("Ciudad nueva");
});
