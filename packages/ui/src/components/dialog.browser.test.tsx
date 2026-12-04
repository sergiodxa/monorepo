/**
 * Tests for {@link Dialog} in a real browser, where its layout can be measured: a long title
 * wraps before the corner close button rather than running under it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { Dialog } from "./dialog.js";

import "../reset.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.innerHTML = "";
});

/** Opens a dialog of `width` holding a long title and, when `close` is set, a close button. */
function openDialog(width: string, close: boolean): HTMLDialogElement {
	mounted = render(
		<Dialog id="long-title" aria-labelledby="long-title-heading" style={{ maxWidth: width }}>
			<Dialog.Header>
				<Dialog.Title id="long-title-heading">
					Tensei shitara Dainana Ouji Datta node, Kimama ni Majutsu wo Kiwamemasu
				</Dialog.Title>
			</Dialog.Header>
			{close && <Dialog.Close commandfor="long-title" aria-label="Close" />}
		</Dialog>,
	);
	let dialog = document.querySelector<HTMLDialogElement>("#long-title")!;
	dialog.showModal();
	return dialog;
}

/** The title's right edge and the close button's left edge, in viewport pixels. */
function edges(dialog: HTMLDialogElement) {
	let title = dialog.querySelector('[data-slot="title"]')!.getBoundingClientRect();
	let close = dialog.querySelector('[data-slot="close"]')!.getBoundingClientRect();
	return { titleEnd: title.right, closeStart: close.left };
}

describe("Dialog", () => {
	test("wraps a long start-aligned title before the close button", () => {
		let { closeStart, titleEnd } = edges(openDialog("40rem", true));
		expect(titleEnd).toBeLessThanOrEqual(closeStart);
	});

	test("wraps a long centered title before the close button and keeps it centered", () => {
		let dialog = openDialog("20rem", true);
		let { closeStart, titleEnd } = edges(dialog);
		expect(titleEnd).toBeLessThanOrEqual(closeStart);
		let header = dialog.querySelector('[data-slot="header"]')!;
		let style = getComputedStyle(header);
		expect(style.paddingInlineStart).toBe(style.paddingInlineEnd);
	});

	test("leaves a header without a close button the panel's full width", () => {
		let dialog = openDialog("40rem", false);
		let header = dialog.querySelector('[data-slot="header"]')!;
		expect(getComputedStyle(header).paddingInlineEnd).toBe("0px");
	});
});
