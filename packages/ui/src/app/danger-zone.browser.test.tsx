/**
 * Opens a danger zone in a real browser: each action lists its consequences, its button
 * opens the named confirm, and the button sits under the text unless placed at the end on a
 * wide card.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import { Confirm } from "../components/confirm.js";

import { DangerZone } from "./danger-zone.js";

/** Mounts a danger zone with one delete action, placed as `actionPlacement` says, in a host `width` pixels wide. */
function mount(width = 720, actionPlacement?: DangerZone.ActionPlacement): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	render(
		<DangerZone>
			<DangerZone.Title>Danger zone</DangerZone.Title>
			<DangerZone.Card>
				<DangerZone.Action actionPlacement={actionPlacement}>
					<DangerZone.ActionTitle>Delete team</DangerZone.ActionTitle>
					<DangerZone.ActionDescription>
						Permanently delete Acme Ops and everything in it.
					</DangerZone.ActionDescription>
					<DangerZone.Consequences>
						<li>14 monitors stop checking</li>
						<li>3 status pages go offline</li>
					</DangerZone.Consequences>
					<DangerZone.Trigger commandfor="delete-team">Delete team</DangerZone.Trigger>
					<Confirm id="delete-team">
						<Confirm.Form action="/teams/acme-ops/delete">
							<Confirm.Header>
								<Confirm.Title>Delete team?</Confirm.Title>
								<Confirm.Description>
									Acme Ops and its history are deleted for everyone.
								</Confirm.Description>
							</Confirm.Header>
							<Confirm.Phrase value="acme-ops">Type "acme-ops" to confirm</Confirm.Phrase>
							<Confirm.Footer>
								<Confirm.Cancel>Cancel</Confirm.Cancel>
								<Confirm.Action>Delete team</Confirm.Action>
							</Confirm.Footer>
						</Confirm.Form>
					</Confirm>
				</DangerZone.Action>
			</DangerZone.Card>
		</DangerZone>,
		{ container: host },
	);
	return host;
}

afterEach(() => {
	document.body.replaceChildren();
});

describe("DangerZone", () => {
	test("lists the consequences and names the section", () => {
		let host = mount();
		let items = [...host.querySelectorAll('[data-slot="danger-zone-consequences"] li')];

		expect(items.map((item) => item.textContent)).toEqual([
			"14 monitors stop checking",
			"3 status pages go offline",
		]);
		let section = host.querySelector("section")!;
		expect(document.getElementById(section.getAttribute("aria-labelledby")!)?.textContent).toBe(
			"Danger zone",
		);
	});

	test("opens the confirm, locked until the team's name is typed", async () => {
		let host = mount();
		await new Promise((resolve) => requestAnimationFrame(resolve));

		await userEvent.click(host.querySelector<HTMLButtonElement>('[commandfor="delete-team"]')!);
		let dialog = host.querySelector<HTMLDialogElement>("dialog#delete-team")!;

		expect(dialog.open).toBe(true);
		let action = dialog.querySelector<HTMLButtonElement>("[data-confirm-action]")!;
		expect(action.disabled).toBe(true);
		await userEvent.type(dialog.querySelector("input")!, "acme-ops");
		expect(action.disabled).toBe(false);
	});

	test("puts the button under the consequences, at the text's start, by default", () => {
		let host = mount(720);
		let button = host.querySelector("[commandfor]")!.getBoundingClientRect();
		let text = host
			.querySelector('[data-slot="danger-zone-action-title"]')!
			.getBoundingClientRect();
		let list = host.querySelector("ul")!.getBoundingClientRect();

		expect(button.top).toBeGreaterThanOrEqual(list.bottom);
		expect(Math.abs(button.left - text.left)).toBeLessThan(1);
	});

	test("puts an end-placed button at the row's end, centred on the row", () => {
		let host = mount(720, "end");
		let button = host.querySelector("[commandfor]")!.getBoundingClientRect();
		let title = host.querySelector('[data-slot="danger-zone-action"] p')!.getClientRects()[0]!;

		expect(button.left).toBeGreaterThan(title.right);
		let row = host.querySelector('[data-slot="danger-zone-row"]')!.getBoundingClientRect();
		expect(Math.abs(button.top + button.height / 2 - (row.top + row.height / 2))).toBeLessThan(1);
	});

	test("stacks an end-placed button under the text in a narrow card", () => {
		let host = mount(320, "end");
		let button = host.querySelector("[commandfor]")!.getBoundingClientRect();
		let list = host.querySelector("ul")!.getBoundingClientRect();

		expect(button.top).toBeGreaterThanOrEqual(list.bottom);
		expect(host.querySelector("section")!.scrollWidth).toBeLessThanOrEqual(320);
	});
});

describe("DangerZone parts", () => {
	test("lays out a card of one short row with no heading, description or consequences", () => {
		let host = document.createElement("div");
		host.style.width = "720px";
		document.body.appendChild(host);
		render(
			<DangerZone aria-label="Danger zone">
				<DangerZone.Card>
					<DangerZone.Action actionPlacement="end">
						<DangerZone.ActionTitle>Leave team</DangerZone.ActionTitle>
						<DangerZone.Trigger commandfor="leave">Leave</DangerZone.Trigger>
					</DangerZone.Action>
				</DangerZone.Card>
			</DangerZone>,
			{ container: host },
		);
		let section = host.querySelector("section")!;
		let card = host.querySelector('[data-slot="danger-zone-card"]')!;

		expect(section.hasAttribute("aria-labelledby")).toBe(false);
		expect(card.getBoundingClientRect().top).toBe(section.getBoundingClientRect().top);
		expect(host.querySelector("ul")).toBeNull();
	});

	test("draws a title alone with the defaults a section would give it", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		render(<DangerZone.Title>Alone</DangerZone.Title>, { container: host });

		expect(host.querySelector("h2")?.textContent).toBe("Alone");
	});
});
