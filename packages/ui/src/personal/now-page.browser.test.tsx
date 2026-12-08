/**
 * Renders `NowPage` in a real browser: rows are description-list pairs, a wide list moves the
 * label and aside into columns, a note hangs askew from a pin, and the updated line writes its
 * day in UTC with the date in `datetime`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { NowPage } from "./now-page.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts a page of two rows in a host `width` pixels wide and returns the `<dl>`. */
function mount(width: number, variant: NowPage.Variant = "list"): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	host.style.padding = "1rem";
	host.style.setProperty("--ui-neutral-border", "gray");
	document.body.appendChild(host);
	mounted = render(
		<NowPage variant={variant}>
			<NowPage.Updated date="2026-11-24">Rewritten</NowPage.Updated>
			<NowPage.Row>
				<NowPage.Label>Writing</NowPage.Label>
				<NowPage.Text>Chapter Seven, due on 11 December.</NowPage.Text>
				<NowPage.Aside>
					<a href="/library/weir">The Weir</a>
				</NowPage.Aside>
			</NowPage.Row>
			<NowPage.Row>
				<NowPage.Label>Learning</NowPage.Label>
				<NowPage.Text>Plain Bob Major.</NowPage.Text>
			</NowPage.Row>
		</NowPage>,
		{ container: host },
	);
	return host.querySelector("dl")!;
}

describe("NowPage", () => {
	test("pairs each label with its text in a description list", () => {
		let list = mount(400);
		let row = list.querySelectorAll("[data-slot=now-page-row]")[0]!;
		expect([...row.children].map((child) => child.tagName)).toEqual(["DT", "DD", "DD"]);
	});

	test("writes the updated day in UTC and carries it in datetime", () => {
		let time = mount(400).querySelector("[data-slot=now-page-updated] time")!;
		expect(time.getAttribute("datetime")).toBe("2026-11-24");
		expect(time.textContent).toBe("November 24, 2026");
		expect(mount(400).querySelector("[data-slot=now-page-updated] dt")?.textContent).toBe(
			"Rewritten",
		);
	});

	test("sets the label over the text on a narrow list", () => {
		let row = mount(400).querySelectorAll<HTMLElement>("[data-slot=now-page-row]")[1]!;
		let [label, text] = [...row.children] as HTMLElement[];
		expect(text!.offsetTop).toBeGreaterThan(label!.offsetTop);
	});

	test("moves the label and the aside into columns on a wide list", () => {
		let row = mount(960).querySelectorAll<HTMLElement>("[data-slot=now-page-row]")[0]!;
		let [label, text, aside] = [...row.children] as HTMLElement[];
		expect(text!.offsetLeft).toBeGreaterThan(label!.offsetLeft);
		expect(aside!.offsetLeft).toBeGreaterThan(text!.offsetLeft);
		expect(getComputedStyle(row).borderBlockEndWidth).toBe("1px");
	});

	test("hangs a note askew from a pin, without rules between rows", () => {
		let list = mount(960, "note");
		let row = list.querySelector("[data-slot=now-page-row]")!;
		expect(getComputedStyle(list).rotate).not.toBe("none");
		expect(getComputedStyle(list, "::before").content).toBe('""');
		expect(getComputedStyle(row).borderBlockEndWidth).toBe("0px");
		let [label, text] = [...row.children] as HTMLElement[];
		expect(text!.offsetTop).toBeGreaterThan(label!.offsetTop);
	});
});
