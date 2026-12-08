/**
 * Renders `Guestbook` in a real browser: the form posts by default, the pages stack on a
 * narrow book and lie open from 52rem, the thank-you is a status, and the signatures are drawn
 * from their items with the name signed first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { Guestbook } from "./guestbook.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Two signatures, newest first. */
const ENTRIES = [
	{ name: "Wren", from: "Bristol", message: "The garden made me want to plant beans." },
	{ name: "Oskar", from: "a narrowboat", message: "Left a biscuit on the step." },
];

/** Mounts an open book in a host `width` pixels wide and returns the book. */
function mount(width: number, signed = false): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	host.style.setProperty("--ui-neutral-border", "gray");
	document.body.appendChild(host);
	mounted = render(
		<Guestbook aria-label="Guestbook">
			<Guestbook.Page>
				<h2>Sign the book</h2>
				{signed ? <Guestbook.Thanks>Thank you for signing.</Guestbook.Thanks> : null}
				<Guestbook.Form action="/guestbook">
					<label>
						Your name <input name="name" required />
					</label>
					<button type="submit">Sign</button>
				</Guestbook.Form>
			</Guestbook.Page>
			<Guestbook.Page>
				<h2>Who came by</h2>
				<Guestbook.Entries items={ENTRIES}>
					{(entry) => (
						<Guestbook.Entry>
							<Guestbook.Message>{entry.message}</Guestbook.Message>
							<Guestbook.Signature>
								<span>{entry.name}</span>
								<span>from {entry.from}</span>
							</Guestbook.Signature>
						</Guestbook.Entry>
					)}
				</Guestbook.Entries>
			</Guestbook.Page>
		</Guestbook>,
		{ container: host },
	);
	return host.querySelector("[data-slot=guestbook]")!;
}

describe("Guestbook", () => {
	test("posts the signing form to its action unless told otherwise", () => {
		let form = mount(400).querySelector("form")!;
		expect(form.method).toBe("post");
		expect(form.getAttribute("action")).toBe("/guestbook");
	});

	test("stacks the pages on a narrow book, ruling the second", () => {
		let [sign, entries] = [
			...mount(400).querySelectorAll<HTMLElement>("[data-slot=guestbook-page]"),
		];
		expect(entries!.offsetTop).toBeGreaterThan(sign!.offsetTop);
		expect(getComputedStyle(entries!).borderBlockStartWidth).toBe("1px");
	});

	test("lays the pages open side by side from 52rem", () => {
		let [sign, entries] = [
			...mount(960).querySelectorAll<HTMLElement>("[data-slot=guestbook-page]"),
		];
		expect(entries!.offsetTop).toBe(sign!.offsetTop);
		expect(entries!.offsetLeft).toBeGreaterThan(sign!.offsetLeft);
		expect(getComputedStyle(entries!).borderBlockStartWidth).toBe("0px");
	});

	test("announces the thank-you as a status", () => {
		let thanks = mount(400, true).querySelector("[data-slot=guestbook-thanks]")!;
		expect(thanks.getAttribute("role")).toBe("status");
		expect(thanks.textContent).toBe("Thank you for signing.");
	});

	test("draws one entry per signature with the name signed larger", () => {
		let book = mount(400);
		let entries = [...book.querySelectorAll("[data-slot=guestbook-entry]")];
		expect(entries).toHaveLength(2);
		let signature = entries[0]!.querySelector("[data-slot=guestbook-signature]")!;
		let [name, from] = [...signature.children];
		expect(name!.textContent).toBe("Wren");
		expect(Number.parseFloat(getComputedStyle(name!).fontSize)).toBeGreaterThan(
			Number.parseFloat(getComputedStyle(from!).fontSize),
		);
	});
});
