/**
 * Lays {@link LandingHero} out in a real browser at phone width: wide media below the copy
 * stays inside the band's gutter instead of widening the copy and media columns, and the
 * note under the actions wraps without a one-word last line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";

import { render } from "@remix-run/component/test";
import { describe, expect, test } from "vitest";

import { LandingHeader } from "./landing-header.js";
import { LandingHero } from "./landing-hero.js";

import "../reset.css";

/**
 * Mounts `node` in a 390px column attached to the document, the width of a phone screen.
 *
 * @param node The hero to render.
 * @returns The host element.
 */
function mountPhone(node: RemixNode): HTMLElement {
	let host = document.createElement("div");
	host.style.width = "390px";
	document.body.appendChild(host);
	render(node, { container: host });
	return host;
}

/**
 * A media sample whose min-content is 480px, wider than a phone's content box.
 *
 * @returns The media node.
 */
function wideMedia(): RemixNode {
	return (
		<div style={{ overflow: "hidden" }}>
			<div style={{ display: "flex", gap: "16px" }}>
				<span style={{ flex: "0 0 240px" }}>Revenue</span>
				<span style={{ flex: "0 0 224px" }}>Events</span>
			</div>
		</div>
	);
}

describe("LandingHero on a phone", () => {
	test.each(["center", "start"] as const)(
		"keeps %s-aligned copy and wide media inside the band's content box",
		(align) => {
			let host = mountPhone(
				<LandingHero>
					<LandingHero.Header layout={align === "center" ? "center" : "stack"}>
						<LandingHeader.Title>Billing for API-first companies</LandingHeader.Title>
						<LandingHeader.Description>
							Meter usage, price it on any plan and send the invoice, from one API.
						</LandingHeader.Description>
					</LandingHero.Header>
					<LandingHero.Media>{wideMedia()}</LandingHero.Media>
				</LandingHero>,
			);
			let section = host.querySelector<HTMLElement>("section")!;
			let style = getComputedStyle(section);
			let contentBox =
				section.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);

			for (let name of ["landing-header", "landing-hero-media"]) {
				let column = host.querySelector<HTMLElement>(`[data-slot="${name}"]`)!;
				expect(column.getBoundingClientRect().width).toBeLessThanOrEqual(contentBox);
			}
			expect(section.scrollWidth).toBeLessThanOrEqual(section.clientWidth);
		},
	);

	test("balances the note's lines so it never ends on one word", () => {
		let host = mountPhone(
			<LandingHero>
				<LandingHero.Header>
					<LandingHeader.Title>Plan the week</LandingHeader.Title>
					<LandingHeader.Note>
						Free for up to four people. Also on Mac, Windows and the web.
					</LandingHeader.Note>
				</LandingHero.Header>
			</LandingHero>,
		);
		let note = host.querySelector<HTMLElement>('[data-slot="landing-hero-note"]')!;

		expect(getComputedStyle(note).textWrap).toContain("pretty");
	});
});

describe("LandingHero.Media", () => {
	/** Mounts `node` in a 1000px column and returns the host. */
	function mountWide(node: RemixNode): HTMLElement {
		let host = document.createElement("div");
		host.style.width = "1000px";
		document.body.appendChild(host);
		render(node, { container: host });
		return host;
	}

	test("starts its text at the inline start under a centered header", () => {
		let host = mountWide(
			<LandingHero>
				<LandingHero.Header layout="center">
					<LandingHeader.Title>Plan the week</LandingHeader.Title>
				</LandingHero.Header>
				<LandingHero.Media>
					<p>Monday</p>
				</LandingHero.Media>
			</LandingHero>,
		);

		expect(getComputedStyle(host.querySelector("p")!).textAlign).toBe("start");
		expect(getComputedStyle(host.querySelector("h1")!).textAlign).toBe("center");
	});

	test.each(["stack", "split"] as const)(
		"covers a %s hero's whole band as a background, under its copy",
		(layout) => {
			let host = mountWide(
				<LandingHero layout={layout}>
					<LandingHero.Header>
						<LandingHeader.Title>Watch every region</LandingHeader.Title>
					</LandingHero.Header>
					<LandingHero.Media variant="background">
						<img alt="" />
					</LandingHero.Media>
				</LandingHero>,
			);
			let band = host.querySelector("section")!.getBoundingClientRect();
			let media = host.querySelector('[data-slot="landing-hero-media"]')!.getBoundingClientRect();
			let title = host.querySelector("h1")!;
			let box = title.getBoundingClientRect();

			expect([media.top, media.left, media.width, media.height]).toEqual([
				band.top,
				band.left,
				band.width,
				band.height,
			]);
			title.scrollIntoView({ block: "center" });
			box = title.getBoundingClientRect();
			expect(
				title.contains(document.elementFromPoint(box.left + 8, box.top + box.height / 2)),
			).toBe(true);
		},
	);
});
