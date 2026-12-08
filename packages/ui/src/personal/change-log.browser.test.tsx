/**
 * Renders `ChangeLog` in a real browser: rows are drawn from their items, `group` splits them
 * into headed runs in order, a wide `row` log sets date, tag and text on one line, `stack`
 * keeps the date in a margin, and dates are written in the log's locale.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { ChangeLog } from "./change-log.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Three changes across two months, newest first. */
const CHANGES = [
	{ date: "2026-11-21", room: "Garden", title: "Hedge laying" },
	{ date: "2026-11-02", room: "Gallery", title: "Twelve fogs" },
	{ date: "2026-10-30", room: "Kitchen", title: "Leek soup" },
];

/** Mounts a log in a host `width` pixels wide and returns the log. */
function mount(width: number, props: Partial<ChangeLog.Props<(typeof CHANGES)[number]>> = {}) {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(
		<ChangeLog items={CHANGES} {...props}>
			{(change) => (
				<ChangeLog.Row>
					<ChangeLog.Date date={change.date} />
					<ChangeLog.Tag>{change.room}</ChangeLog.Tag>
					<ChangeLog.Text>
						Added <a href={`/changes/${change.date}`}>{change.title}</a>
					</ChangeLog.Text>
				</ChangeLog.Row>
			)}
		</ChangeLog>,
		{ container: host },
	);
	return host.querySelector<HTMLElement>("[data-slot=change-log]")!;
}

/** The date, tag and text of the log's first row. */
function firstRow(log: HTMLElement): HTMLElement[] {
	return [...log.querySelector("[data-slot=change-log-row]")!.children] as HTMLElement[];
}

describe("ChangeLog", () => {
	test("draws one row per change in a single list", () => {
		let log = mount(400);
		expect(log.querySelectorAll("ol")).toHaveLength(1);
		expect(log.querySelectorAll("[data-slot=change-log-row]")).toHaveLength(3);
	});

	test("writes each date in the log's locale and UTC", () => {
		let log = mount(400, { locale: "en-GB" });
		let date = log.querySelector("time")!;
		expect(date.getAttribute("datetime")).toBe("2026-11-21");
		expect(date.textContent).toBe("21 Nov");
	});

	test("splits the changes into runs headed by their group's name", () => {
		let log = mount(400, { group: (change) => change.date.slice(0, 7) });
		let groups = [...log.querySelectorAll("[data-slot=change-log-group]")];
		expect(
			groups.map((group) => group.querySelector("[data-slot=change-log-heading]")?.textContent),
		).toEqual(["2026-11", "2026-10"]);
		expect(groups[0]!.querySelectorAll("li")).toHaveLength(2);
		let heading = groups[0]!.querySelector("[data-slot=change-log-heading]")!;
		expect(groups[0]!.getAttribute("aria-labelledby")).toBe(heading.id);
	});

	test("sets the text under the date and tag on a narrow log", () => {
		let [date, tag, text] = firstRow(mount(400));
		expect(Math.abs(tag!.offsetTop - date!.offsetTop)).toBeLessThan(6);
		expect(text!.offsetTop).toBeGreaterThanOrEqual(date!.offsetTop + date!.offsetHeight);
	});

	test("sets date, tag and text on one line on a wide log", () => {
		let [date, tag, text] = firstRow(mount(800));
		expect(Math.abs(text!.offsetTop - date!.offsetTop)).toBeLessThan(6);
		expect(text!.offsetLeft).toBeGreaterThan(tag!.offsetLeft);
		expect(tag!.offsetLeft).toBeGreaterThan(date!.offsetLeft);
	});

	test("draws a rule over the first row unless --ui-change-log-top-rule drops it", () => {
		let log = mount(400);
		log.style.setProperty("--ui-change-log-rule-color", "black");
		let rows = log.querySelector<HTMLElement>("[data-slot=change-log-rows]")!;
		expect(getComputedStyle(rows).borderBlockStartStyle).toBe("solid");
		log.style.setProperty("--ui-change-log-top-rule", "none");
		expect(getComputedStyle(rows).borderBlockStartStyle).toBe("none");
	});

	test("keeps the date in a margin with the tag over the text in a stack", () => {
		let [date, tag, text] = firstRow(mount(800, { layout: "stack" }));
		expect(tag!.offsetLeft).toBe(text!.offsetLeft);
		expect(text!.offsetTop).toBeGreaterThan(tag!.offsetTop);
		expect(tag!.offsetLeft).toBeGreaterThan(date!.offsetLeft);
	});
});
