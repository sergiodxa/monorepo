/**
 * The advisors' window in a real browser: one card per advisor holding each of their lines, a
 * suggestion behind its own button, and a team row whose faces name each advisor and bring
 * forward the one picked, or their word that all is calm.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { css } from "remix/component";
import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import type { AdvisorId } from "~/app/services/advisors/matters";

import type { Talk } from "./advisors-panel";

import { AdvisorsPanel } from "./advisors-panel";
import { HudWindow, hudTheme } from "./hud";
import { localeFor } from "./language";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let result: RenderResult | undefined;

afterEach(() => result?.cleanup());

const SERVICES: Talk = {
	advisor: "services",
	speeches: [
		{
			matter: "services.school-too-far",
			advisor: "services",
			tone: "problem",
			level: "severe",
			line: "Hay chicos sin escuela cerca.",
			advice: "Poné una escuela del otro lado.",
		},
		{
			matter: "services.fewer-school",
			advisor: "services",
			tone: "warning",
			level: "first",
			line: "Vienen menos familias.",
			advice: null,
		},
	],
};

/** Renders the panel; quiet advisors say "Tranquilo." unless `quiet` says otherwise. */
function show(talks: Talk[], quiet: (advisor: AdvisorId) => string | null = () => "Tranquilo.") {
	result = render(
		<div mix={[hudTheme(), css({ padding: "1rem", inlineSize: "24rem" })]}>
			<AdvisorsPanel talks={talks} locale={localeFor("es")} quiet={quiet} />
		</div>,
	);
	return result.container;
}

describe("AdvisorsPanel", () => {
	test("an advisor with two matters speaks in one card, with a suggestion only where there is one", async () => {
		let container = show([SERVICES]);
		let cards = container.querySelectorAll("[data-advisors] article");
		expect(cards).toHaveLength(1);
		let lines = [...cards[0]!.querySelectorAll("[data-matter]")].map((line) =>
			line.getAttribute("data-matter"),
		);
		expect(lines).toEqual(["services.school-too-far", "services.fewer-school"]);
		let summaries = cards[0]!.querySelectorAll("summary");
		expect(summaries).toHaveLength(1);
		expect(cards[0]!.querySelector("details")?.open).toBe(false);
		await userEvent.click(summaries[0]!);
		expect(cards[0]!.querySelector("details")?.open).toBe(true);
		expect(cards[0]!.querySelector("details > p")?.textContent).toBe(
			"Poné una escuela del otro lado.",
		);
	});

	test("a proposed bus line offers to show it on the map or decline it", () => {
		let container = show([
			{
				advisor: "streets",
				speeches: [
					{
						matter: "streets.bus-suggested",
						advisor: "streets",
						tone: "good",
						level: "first",
						line: "Los vecinos piden un colectivo.",
						advice: null,
					},
				],
			},
		]);
		let buttons = [...container.querySelectorAll("[data-bus-advice]")].map((button) => [
			button.getAttribute("data-bus-advice"),
			button.textContent,
		]);
		expect(buttons).toEqual([
			["show", "Ver la línea"],
			["decline", "No, gracias"],
		]);
		result!.cleanup();
		expect(show([SERVICES]).querySelector("[data-bus-advice]")).toBeNull();
	});

	test("every advisor in the team row is named with their area, and the quiet ones are dimmed", () => {
		let container = show([SERVICES]);
		let faces = [...container.querySelectorAll<HTMLButtonElement>("[data-team]")];
		expect(faces).toHaveLength(7);
		let services = faces.find((face) => face.dataset.team === "services")!;
		expect(services.getAttribute("aria-label")).toBe("Julián Ibarra · Escuelas, salud");
		let opacity = (face: HTMLElement) => getComputedStyle(face.firstElementChild!).opacity;
		expect(opacity(services)).toBe("1");
		expect(opacity(faces.find((face) => face.dataset.team === "treasury")!)).toBe("0.55");
	});

	test("picking a quiet advisor shows their calm line, and picking them again lets go", async () => {
		let container = show([SERVICES]);
		let treasury = container.querySelector<HTMLElement>('[data-team="treasury"]')!;
		await userEvent.click(treasury);
		let calm = container.querySelector("[data-calm]");
		expect(calm?.getAttribute("data-advisor")).toBe("treasury");
		expect(calm?.textContent).toContain("Tranquilo.");
		expect(treasury.getAttribute("aria-pressed")).toBe("true");
		await userEvent.click(treasury);
		expect(container.querySelector("[data-calm]")).toBeNull();
	});

	test("picking an advisor who is speaking marks their card", async () => {
		let container = show([SERVICES]);
		await userEvent.click(container.querySelector<HTMLElement>('[data-team="services"]')!);
		expect(
			container.querySelector('article[data-advisor="services"]')?.hasAttribute("data-picked"),
		).toBe(true);
		expect(container.querySelector("[data-calm]")).toBeNull();
	});

	test("with nobody speaking it says all is quiet", () => {
		let container = show([]);
		expect(container.querySelector("[data-advisors] > p")?.textContent).toBe(
			"Todo tranquilo. Nadie te necesita ahora.",
		);
	});

	test("keeps the team in view at the window's foot while many cards scroll", async () => {
		await page.viewport(900, 600);
		let talks: Talk[] = (["services", "planning", "streets"] as const).map((advisor) => ({
			advisor,
			speeches: SERVICES.speeches.map((speech) => ({ ...speech, advisor })),
		}));
		result = render(
			<div mix={[hudTheme(), css({ display: "grid", inlineSize: "22rem", blockSize: "24rem" })]}>
				<HudWindow id="why" art="why" title="Asesores" closeLabel="Cerrar">
					<AdvisorsPanel talks={talks} locale={localeFor("es")} quiet={() => null} />
				</HudWindow>
			</div>,
		);
		let dialog = result.container.querySelector("dialog")!.getBoundingClientRect();
		let row = result.container.querySelector("[data-team-row]")!.getBoundingClientRect();
		expect(row.bottom).toBeLessThanOrEqual(dialog.bottom + 0.5);
		expect(row.bottom).toBeGreaterThan(dialog.bottom - 8);
	});
});
