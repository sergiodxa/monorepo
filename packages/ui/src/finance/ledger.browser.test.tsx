/**
 * Lays out a ledger in a real browser: day headings with their totals, rows that link as a
 * whole and centre whichever parts they hold, the open record marked, and a long merchant
 * name that truncates before the amount does at 320px.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { Amount } from "../components/amount.js";

import { Ledger } from "./ledger.js";

import "../reset.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts a two-day ledger in a host `width` pixels wide. */
function mount(width = 720): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(
		<Ledger>
			<Ledger.Day>
				<Ledger.DayHeader>
					<Ledger.DayTitle>Today</Ledger.DayTitle>
					<Ledger.DayTotal>
						<Amount value={-4740} currency="EUR" />
					</Ledger.DayTotal>
				</Ledger.DayHeader>
				<Ledger.Entries>
					<Ledger.Entry href="?tx=1" current>
						<Ledger.EntryMark>
							<span style="display:block;inline-size:40px;block-size:40px" />
						</Ledger.EntryMark>
						<Ledger.EntryTitle>
							Mercado da Ribeira Nova e Mercearia Fina de Alfama
						</Ledger.EntryTitle>
						<Ledger.EntryMeta>Groceries</Ledger.EntryMeta>
						<Ledger.EntryAmount>
							<Amount value={-2340} currency="EUR" sign="ledger" />
						</Ledger.EntryAmount>
						<Ledger.EntryAmountMeta>Split 1/3</Ledger.EntryAmountMeta>
					</Ledger.Entry>
					<Ledger.Entry href="?tx=2">
						<Ledger.EntryTitle>Café Lumen</Ledger.EntryTitle>
						<Ledger.EntryAmount>
							<Amount value={-2400} currency="EUR" sign="ledger" />
						</Ledger.EntryAmount>
					</Ledger.Entry>
				</Ledger.Entries>
			</Ledger.Day>
			<Ledger.Day>
				<Ledger.DayHeader>
					<Ledger.DayTitle>Mon 16 Nov</Ledger.DayTitle>
				</Ledger.DayHeader>
				<Ledger.Entries>
					<Ledger.Entry muted>
						<Ledger.EntryTitle>Atelier Norte</Ledger.EntryTitle>
						<Ledger.EntryMeta>Income</Ledger.EntryMeta>
						<Ledger.EntryAmount>
							<Amount value={210000} currency="EUR" sign="ledger" />
						</Ledger.EntryAmount>
					</Ledger.Entry>
				</Ledger.Entries>
			</Ledger.Day>
		</Ledger>,
		{ container: host },
	);
	return host;
}

describe("Ledger", () => {
	test("heads each day with its title and total, in a heading", () => {
		let host = mount();
		let days = host.querySelectorAll('[data-slot="ledger-day"]');
		expect(days).toHaveLength(2);
		let header = days[0]!.querySelector('[data-slot="ledger-day-header"]')!;
		expect(header.querySelector("h1, h2, h3, h4, h5, h6")?.textContent).toBe("Today");
		expect(header.querySelector('[data-slot="ledger-day-total"]')?.textContent).toBe("−€47.40");
		expect(days[1]!.querySelector('[data-slot="ledger-day-total"]')).toBeNull();
		expect(getComputedStyle(header).position).toBe("sticky");
	});

	test("makes a linked row one link and marks the open record", () => {
		let host = mount();
		let links = host.querySelectorAll("a");
		expect(links).toHaveLength(2);
		expect(links[0]!.getAttribute("href")).toBe("?tx=1");
		expect(links[0]!.getAttribute("aria-current")).toBe("true");
		expect(links[0]!.textContent).toContain("Groceries");
		expect(links[1]!.hasAttribute("aria-current")).toBe(false);
		let plain = host.querySelectorAll('[data-slot="ledger-entry"]')[2]!;
		expect(plain.querySelector("a")).toBeNull();
		expect(getComputedStyle(plain).opacity).toBe("0.6");
	});

	test("truncates a long name and keeps the whole amount on one line at 320px", () => {
		let host = mount(320);
		let entry = host.querySelector<HTMLElement>('[data-slot="ledger-entry"]')!;
		let title = entry.querySelector<HTMLElement>('[data-slot="ledger-title"]')!;
		let amount = entry.querySelector<HTMLElement>('[data-slot="ledger-amount"]')!;
		expect(title.scrollWidth).toBeGreaterThan(title.clientWidth);
		expect(amount.getBoundingClientRect().height).toBeLessThan(30);
		expect(amount.getBoundingClientRect().right).toBeLessThanOrEqual(
			host.getBoundingClientRect().right,
		);
		expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
	});

	test("centres a one-line name and amount beside a two-line mark column", () => {
		let host = mount();
		let entry = host.querySelectorAll<HTMLElement>('[data-slot="ledger-entry"]')[1]!;
		let row = entry.firstElementChild!.getBoundingClientRect();
		let title = entry.querySelector('[data-slot="ledger-title"]')!.getBoundingClientRect();
		let amount = entry.querySelector('[data-slot="ledger-amount"]')!.getBoundingClientRect();
		let middle = row.top + row.height / 2;
		expect(Math.abs(title.top + title.height / 2 - middle)).toBeLessThan(2);
		expect(Math.abs(amount.top + amount.height / 2 - middle)).toBeLessThan(2);
		expect(title.left - row.left).toBeLessThan(16);
	});

	test("draws a part alone outside a ledger", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		mounted = render(<Ledger.EntryMeta>Groceries</Ledger.EntryMeta>, { container: host });
		let meta = host.querySelector('[data-slot="ledger-meta"]')!;
		expect(meta.textContent).toBe("Groceries");
		expect(meta.getAttribute("data-ledger-part")).toBe("meta");
	});
});
