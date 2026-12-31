/**
 * Lays a typeset article out in a real browser: a `data-not-typeset` subtree draws with none
 * of the prose styles, a figure or callout keeps a wide gap from the prose around it, and a
 * `size` sets the body over the preset's.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "@remix-run/component/test";
import { raw } from "@sdxc/u/general";
import { describe, expect, test } from "vitest";
import { cdp } from "vitest/browser";

import { Callout } from "./callout.js";
import { Typeset } from "./typeset.js";

import "../reset.css";

/** The color the layer paints a prose link, set on the host so it can be told apart. */
const BRAND = "rgb(1, 2, 3)";

/** Mounts an article holding a prose link and list beside an opted-out widget. */
function mountArticle() {
	let host = document.createElement("div");
	host.style.setProperty("--ui-brand-fg", BRAND);
	document.body.appendChild(host);
	let { container } = render(
		<Typeset>
			<p>
				<a href="#prose">Prose link</a>
			</p>
			<ul data-prose>
				<li>Prose item</li>
			</ul>
			<div data-not-typeset>
				<ul>
					<li>
						<a href="#widget">Widget link</a>
					</li>
				</ul>
			</div>
		</Typeset>,
		{ container: host },
	);
	return {
		prose: container.querySelector<HTMLAnchorElement>('a[href="#prose"]')!,
		widget: container.querySelector<HTMLAnchorElement>('a[href="#widget"]')!,
		list: container.querySelector<HTMLUListElement>("[data-not-typeset] ul")!,
		proseList: container.querySelector<HTMLUListElement>("ul[data-prose]")!,
	};
}

describe("Typeset opt-out", () => {
	test("styles a prose link and leaves a link inside data-not-typeset alone", () => {
		let { prose, widget } = mountArticle();

		expect(getComputedStyle(prose).color).toBe(BRAND);
		expect(getComputedStyle(widget).color).not.toBe(BRAND);
	});

	test("indents a prose list and leaves a list inside data-not-typeset alone", () => {
		let { list, proseList } = mountArticle();

		expect(getComputedStyle(proseList).paddingInlineStart).not.toBe(
			getComputedStyle(list).paddingInlineStart,
		);
	});
});

/** The vertical space between the bottom of `above` and the top of `below`, in pixels. */
function gapBetween(above: Element, below: Element): number {
	return below.getBoundingClientRect().top - above.getBoundingClientRect().bottom;
}

describe("Typeset inline code", () => {
	test("breaks an identifier wider than the column and keeps a code block on its lines", () => {
		let host = document.createElement("div");
		host.style.inlineSize = "280px";
		document.body.appendChild(host);
		let { container } = render(
			<Typeset>
				<p>
					Read <code>id_token_signing_alg_values_supported_by_the_server</code> first.
				</p>
				<pre>
					<code>let supported = metadata.id_token_signing_alg_values_supported;</code>
				</pre>
			</Typeset>,
			{ container: host },
		);

		let block = container.querySelector("pre")!;
		expect(container.scrollWidth).toBeLessThanOrEqual(280);
		expect(block.scrollWidth).toBeGreaterThan(block.clientWidth);
	});
});

describe("Typeset tables", () => {
	test("leaves a table that fits unfaded while motion is reduced", async () => {
		let features = [{ name: "prefers-reduced-motion", value: "reduce" }];
		await cdp().send("Emulation.setEmulatedMedia", { features });
		let { container } = render(
			<Typeset>
				<table>
					<tbody>
						<tr>
							<td>Fits</td>
						</tr>
					</tbody>
				</table>
			</Typeset>,
		);
		let mask = getComputedStyle(container.querySelector("table")!).maskImage;
		await cdp().send("Emulation.setEmulatedMedia", { features: [] });

		expect(mask).toBe("none");
	});
});

describe("Typeset blocks", () => {
	test("sets a figure and a callout 1.75 body sizes away from the prose around them", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		let { container } = render(
			<Typeset size="16px">
				<p data-probe="first">Before the code.</p>
				<figure>
					<pre>
						<code>let x = 1;</code>
					</pre>
				</figure>
				<p data-probe="middle">Between the blocks.</p>
				<Callout kind="note">
					<Callout.Title>Note</Callout.Title>
					<p>Aside.</p>
				</Callout>
				<p data-probe="last">After the aside.</p>
			</Typeset>,
			{ container: host },
		);
		let first = container.querySelector("[data-probe=first]")!;
		let figure = container.querySelector("figure")!;
		let middle = container.querySelector("[data-probe=middle]")!;
		let callout = container.querySelector('[data-slot="callout"]')!;
		let last = container.querySelector("[data-probe=last]")!;

		expect(gapBetween(first, figure)).toBeCloseTo(28, 0);
		expect(gapBetween(figure, middle)).toBeCloseTo(28, 0);
		expect(gapBetween(middle, callout)).toBeCloseTo(28, 0);
		expect(gapBetween(callout, last)).toBeCloseTo(28, 0);
	});

	test("sets an opted-out block a paragraph's space below, unless it has a margin of its own", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		let { container } = render(
			<Typeset size="16px">
				<p data-probe="intro">Add your first check below.</p>
				<div data-not-typeset="" data-probe="widget">
					<p>First.</p>
					<p data-probe="inner">Second.</p>
				</div>
				<div data-not-typeset="" data-probe="flush" mix={raw({ marginBlockStart: "0" })}>
					Flush
				</div>
			</Typeset>,
			{ container: host },
		);
		let probe = (name: string) => container.querySelector(`[data-probe=${name}]`)!;

		expect(gapBetween(probe("intro"), probe("widget"))).toBeCloseTo(20, 0);
		expect(gapBetween(probe("widget"), probe("flush"))).toBe(0);
		expect(getComputedStyle(probe("inner")).marginBlockStart).toBe("0px");
	});

	test("starts flush when a figure opens the article", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		let { container } = render(
			<Typeset>
				<figure>
					<pre>
						<code>let x = 1;</code>
					</pre>
				</figure>
			</Typeset>,
			{ container: host },
		);

		expect(getComputedStyle(container.querySelector("figure")!).marginBlockStart).toBe("0px");
	});
});

describe("Typeset size", () => {
	test("sets the body and the headings from size over the preset's", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		let { container } = render(
			<Typeset preset="reading" size="22px" style={{ color: "red" }}>
				<h2>Heading</h2>
				<p>Body.</p>
			</Typeset>,
			{ container: host },
		);
		let typeset = container.querySelector<HTMLElement>('[data-slot="typeset"]')!;

		expect(getComputedStyle(typeset).fontSize).toBe("22px");
		expect(getComputedStyle(container.querySelector("h2")!).fontSize).toBe("33px");
		expect(typeset.style.color).toBe("red");
	});

	test("keeps the preset's body size without size", () => {
		let host = document.createElement("div");
		document.body.appendChild(host);
		let { container } = render(<Typeset preset="reading" />, { container: host });

		expect(getComputedStyle(container.querySelector('[data-slot="typeset"]')!).fontSize).toBe(
			"20px",
		);
	});
});
