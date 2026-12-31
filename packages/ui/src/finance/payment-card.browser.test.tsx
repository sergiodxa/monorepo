/**
 * Draws payment cards in a real browser: the ID-1 ratio at any width, the masked number that
 * names only its last four digits, the chip or a "Virtual" tag, the printed parts in their
 * places whatever order they come in, and the frosted frozen state.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { PaymentCard } from "./payment-card.js";

import "../reset.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` in a host `width` pixels wide and returns the card. */
function mount(node: JSX.Element, width = 360): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host.querySelector<HTMLElement>('[data-slot="payment-card"]')!;
}

/** A physical debit card with every printed field, frosted when `frozen`. */
function Everyday(handle: Handle<{ frozen?: boolean }>) {
	return () => (
		<PaymentCard
			label={
				handle.props.frozen ? "Everyday card ending 4821, frozen" : "Everyday card ending 4821"
			}
		>
			<PaymentCard.Brand>Tuppence</PaymentCard.Brand>
			<PaymentCard.Number>4821</PaymentCard.Number>
			<PaymentCard.Holder>Noor Halvorsen</PaymentCard.Holder>
			<PaymentCard.Expiry>
				<PaymentCard.ExpiryLabel>Exp</PaymentCard.ExpiryLabel>09/29
			</PaymentCard.Expiry>
			<PaymentCard.Network>debit</PaymentCard.Network>
			{handle.props.frozen ? <PaymentCard.Frozen>Frozen</PaymentCard.Frozen> : null}
		</PaymentCard>
	);
}

describe("PaymentCard", () => {
	for (let width of [240, 360]) {
		test(`keeps the card ratio and one-line number at ${width}px`, () => {
			let card = mount(<Everyday />, width);
			let box = card.getBoundingClientRect();
			expect(box.width).toBe(width);
			expect(box.width / box.height).toBeCloseTo(85.6 / 53.98, 1);
			let number = card.querySelector<HTMLElement>('[data-slot="payment-card-number"]')!;
			expect(number.getBoundingClientRect().height).toBeLessThan(box.height / 4);
			expect(number.getBoundingClientRect().right).toBeLessThanOrEqual(box.right);
		});
	}

	test("names the card and reads the number as its last four digits", () => {
		let card = mount(<Everyday />);
		expect(card.getAttribute("role")).toBe("group");
		expect(card.getAttribute("aria-label")).toBe("Everyday card ending 4821");
		let number = card.querySelector<HTMLElement>('[data-slot="payment-card-number"]')!;
		expect(number.textContent).toContain("4821");
		expect(number.querySelector('[aria-hidden="true"]')?.textContent).toContain("••••");
		expect(card.querySelector('[data-slot="payment-card-chip"]')).not.toBeNull();
	});

	test("shows a Virtual tag in place of the chip on a virtual card", () => {
		let card = mount(
			<PaymentCard label="Online card ending 0937" kind="virtual" tone="ink">
				<PaymentCard.Brand>Tuppence</PaymentCard.Brand>
				<PaymentCard.Tag>Virtual</PaymentCard.Tag>
				<PaymentCard.Number>0937</PaymentCard.Number>
			</PaymentCard>,
		);
		expect(card.querySelector('[data-slot="payment-card-chip"]')).toBeNull();
		let tag = card.querySelector<HTMLElement>('[data-slot="payment-card-tag"]')!;
		expect(tag.textContent).toBe("Virtual");
		let brand = card.querySelector<HTMLElement>('[data-slot="payment-card-brand"]')!;
		expect(tag.getBoundingClientRect().right).toBeGreaterThan(
			card.getBoundingClientRect().right - 40,
		);
		expect(
			Math.abs(tag.getBoundingClientRect().top - brand.getBoundingClientRect().top),
		).toBeLessThan(10);
	});

	test("frosts a frozen card and says so in its name", () => {
		let card = mount(<Everyday frozen />);
		expect(card.getAttribute("aria-label")).toBe("Everyday card ending 4821, frozen");
		let frozen = card.querySelector<HTMLElement>('[data-slot="payment-card-frozen"]')!;
		expect(frozen.textContent).toBe("Frozen");
		expect(getComputedStyle(frozen).filter).toBe("none");
		let number = card.querySelector<HTMLElement>('[data-slot="payment-card-number"]')!;
		expect(getComputedStyle(number).filter).toContain("grayscale");
	});

	test("puts the holder, expiry and network along the bottom in any order", () => {
		let card = mount(
			<PaymentCard label="Card ending 4821">
				<PaymentCard.Network>debit</PaymentCard.Network>
				<PaymentCard.Holder>Noor Halvorsen</PaymentCard.Holder>
				<PaymentCard.Number>4821</PaymentCard.Number>
			</PaymentCard>,
		);
		let box = card.getBoundingClientRect();
		let holder = card.querySelector<HTMLElement>('[data-slot="payment-card-holder"]')!;
		let network = card.querySelector<HTMLElement>('[data-slot="payment-card-network"]')!;
		let number = card.querySelector<HTMLElement>('[data-slot="payment-card-number"]')!;
		expect(holder.getBoundingClientRect().top).toBeGreaterThan(
			number.getBoundingClientRect().bottom,
		);
		expect(holder.getBoundingClientRect().left - box.left).toBeLessThan(box.width * 0.1);
		expect(box.right - network.getBoundingClientRect().right).toBeLessThan(box.width * 0.1);
		expect(getComputedStyle(number).filter).toBe("none");
	});

	test("pads the face by the card's own width, whatever column it sits in", () => {
		let inset = (width: number) => {
			let card = mount(<Everyday />, width);
			card.parentElement!.style.containerType = "inline-size";
			card.style.inlineSize = "240px";
			let brand = card.querySelector('[data-slot="payment-card-brand"]')!;
			let gap = brand.getBoundingClientRect().left - card.getBoundingClientRect().left;
			mounted?.cleanup();
			document.body.replaceChildren();
			return gap;
		};

		expect(inset(240)).toBeCloseTo(240 * 0.07, 0);
		expect(inset(900)).toBeCloseTo(240 * 0.07, 0);
	});
});
