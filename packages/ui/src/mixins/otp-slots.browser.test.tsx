/**
 * Types, deletes, pastes and autofills a code across a slot group in a real browser, where
 * focus, selection and the clipboard behave as they do for a person.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import { OtpField } from "../components/otp-field.js";
import { rightToLeft } from "../test/direction.js";

import type { OtpCompleteEvent } from "./otp-slots.js";

import { otpSlots } from "./otp-slots.js";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts six slots and returns them with the codes the group reported. */
function mount() {
	let host = document.createElement("div");
	document.body.appendChild(host);
	let codes: string[] = [];
	host.addEventListener("ui:otp-complete", (event: Event) => {
		codes.push((event as OtpCompleteEvent).code);
	});
	mounted = render(
		<div role="group" aria-label="Code" mix={[otpSlots()]}>
			{[1, 2, 3, 4, 5, 6].map((position) => (
				<OtpField
					key={position}
					length={position === 1 ? 6 : 1}
					pattern="[0-9]"
					data-otp-slot
					aria-label={`Digit ${position}`}
				/>
			))}
		</div>,
		{ container: host },
	);
	let slots = [...host.querySelectorAll("input")];
	return { slots, codes };
}

/** What every slot holds, with `_` for an empty one. */
function read(slots: HTMLInputElement[]): string {
	return slots.map((slot) => slot.value || "_").join("");
}

/** Pastes `text` into the focused slot. */
function paste(slot: HTMLInputElement, text: string) {
	let clipboardData = new DataTransfer();
	clipboardData.setData("text", text);
	slot.dispatchEvent(
		new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }),
	);
}

describe("otpSlots", () => {
	test("moves forward as digits are typed and reports the complete code once", async () => {
		let { slots, codes } = mount();
		slots[0]!.focus();
		await userEvent.keyboard("123456");

		expect(read(slots)).toBe("123456");
		expect(document.activeElement).toBe(slots[5]);
		expect(codes).toEqual(["123456"]);
	});

	test("moves back as digits are deleted, one per press", async () => {
		let { slots } = mount();
		slots[0]!.focus();
		await userEvent.keyboard("123{Backspace}{Backspace}");

		expect(read(slots)).toBe("1_____");
		expect(document.activeElement).toBe(slots[1]);
	});

	test("keeps the place when a slot refuses what was typed", async () => {
		let { slots } = mount();
		slots[0]!.focus();
		await userEvent.keyboard("1a");

		expect(read(slots)).toBe("1_____");
		expect(document.activeElement).toBe(slots[1]);
	});

	test("replaces the digit of a filled slot", async () => {
		let { slots } = mount();
		slots[0]!.focus();
		await userEvent.keyboard("123456");
		slots[2]!.focus();
		await userEvent.keyboard("9");

		expect(read(slots)).toBe("129456");
		expect(document.activeElement).toBe(slots[3]);
	});

	test("moves with the arrow keys", async () => {
		let { slots } = mount();
		slots[0]!.focus();
		await userEvent.keyboard("12{ArrowLeft}{ArrowLeft}");
		expect(document.activeElement).toBe(slots[0]);
		await userEvent.keyboard("{ArrowRight}");
		expect(document.activeElement).toBe(slots[1]);
	});

	test("splits a pasted code, dropping what is not a digit", () => {
		let { slots, codes } = mount();
		slots[0]!.focus();
		paste(slots[0]!, " 123-456 ");

		expect(read(slots)).toBe("123456");
		expect(codes).toEqual(["123456"]);
	});

	test("splits a code autofilled into the first slot", () => {
		let { slots, codes } = mount();
		slots[0]!.value = "654321";
		slots[0]!.dispatchEvent(new InputEvent("input", { bubbles: true }));

		expect(read(slots)).toBe("654321");
		expect(codes).toEqual(["654321"]);
	});
});

describe("otpSlots right to left", () => {
	test("moves to the next slot with ← and the previous one with →", async () => {
		rightToLeft();
		let { slots } = mount();
		slots[0]!.focus();

		await userEvent.keyboard("{ArrowLeft}");
		expect(document.activeElement).toBe(slots[1]);
		await userEvent.keyboard("{ArrowRight}");
		expect(document.activeElement).toBe(slots[0]);
	});
});
